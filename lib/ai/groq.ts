import "server-only";
import Groq from "groq-sdk";
import type { ZodType } from "zod";
import { ApiError } from "@/lib/errors";
import { toStrictJsonSchema } from "./json-schema";

/**
 * Groq free-tier models. Each one has its own rate limits (about 1,000
 * requests/day and 8,000 tokens/min each on the free plan), so when one is
 * rate-limited or fails we move on to the next instead of failing the request.
 *
 *  - quality: short outputs (analysis) — the large model gives better reasoning.
 *  - long:    long structured outputs (4-week programs) — gpt-oss-20b reliably
 *             finishes the full document inside the token budget; 120b tends to
 *             spend the budget thinking and truncate.
 */
export const MODEL_CHAINS = {
  quality: ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"],
  long: ["openai/gpt-oss-20b", "openai/gpt-oss-120b", "qwen/qwen3.8-27b"],
} as const;
type ModelChain = keyof typeof MODEL_CHAINS;

/** Extra tries with validation feedback when the JSON is valid but breaks our Zod rules. */
const MAX_REPAIRS = 2;

let client: Groq | null = null;
function getClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new ApiError("AI is not configured on this server (missing GROQ_API_KEY).", 503);
  client ??= new Groq({ apiKey, timeout: 90_000, maxRetries: 0 });
  return client;
}

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/**
 * Asks the model for JSON constrained to the schema (Groq strict structured
 * outputs), validates it again with Zod and retries with the validation errors
 * when needed. Never returns unvalidated data.
 */
export async function generateStructured<T>(options: {
  system: string;
  user: string;
  schema: ZodType<T>;
  /** Short name for the schema sent to the provider. */
  name?: string;
  chain?: ModelChain;
  temperature?: number;
  maxTokens?: number;
}): Promise<{ data: T; model: string }> {
  const groq = getClient();
  const models = MODEL_CHAINS[options.chain ?? "quality"];
  const jsonSchema = toStrictJsonSchema(options.schema);
  const base: ChatMessage[] = [
    { role: "system", content: options.system },
    { role: "user", content: options.user },
  ];
  let messages = [...base];
  let modelIndex = 0;
  let repairs = 0;
  let rateLimited = 0;
  let lastProblem = "unknown error";

  while (modelIndex < models.length) {
    const model = models[modelIndex];
    let content: string;
    try {
      const completion = await groq.chat.completions.create({
        model,
        messages,
        temperature: options.temperature ?? 0.4,
        max_tokens: options.maxTokens ?? 4000,
        response_format: {
          type: "json_schema",
          json_schema: { name: options.name ?? "result", schema: jsonSchema, strict: true },
        },
        // reasoning models: keep thinking short (saves tokens) and out of the content
        reasoning_effort: model.startsWith("qwen/") ? "none" : "low",
        reasoning_format: "hidden",
      });
      content = completion.choices[0]?.message?.content ?? "";
    } catch (error) {
      const status = (error as { status?: number }).status;
      if (status === 401 || status === 403) throw new ApiError("The AI provider rejected the API key.", 503);
      // rate limit, truncated/invalid generation, missing model or outage: next model
      if (status === 429) rateLimited++;
      lastProblem = `${model}: ${(error as Error).message.slice(0, 300)}`;
      modelIndex++;
      repairs = 0;
      messages = [...base];
      continue;
    }

    try {
      const parsed = options.schema.safeParse(JSON.parse(content));
      if (parsed.success) return { data: parsed.data, model };
      lastProblem = parsed.error.issues
        .slice(0, 6)
        .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
        .join("; ");
    } catch (error) {
      lastProblem = (error as Error).message;
    }

    if (repairs >= MAX_REPAIRS) {
      modelIndex++;
      repairs = 0;
      messages = [...base];
      continue;
    }
    repairs++;
    messages.push({ role: "assistant", content: content.slice(0, 12000) });
    messages.push({
      role: "user",
      content: `Your previous JSON broke these rules: ${lastProblem}. Return the complete corrected JSON object.`,
    });
  }

  console.error("[ai] structured generation failed:", lastProblem);
  if (rateLimited === models.length) {
    throw new ApiError("The AI service is busy right now. Please try again in a few minutes.", 429);
  }
  throw new ApiError("The AI could not produce a valid result. Please try again.", 502);
}
