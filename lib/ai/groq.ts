import "server-only";
import Groq from "groq-sdk";
import type { ZodType } from "zod";
import { ApiError } from "@/lib/errors";
import { buildSchemas, sanitizeToSchema } from "./json-schema";

/**
 * Groq free-tier models and their per-minute budgets. Each model has its own
 * limits, so when one is rate-limited or fails we move on to the next.
 *   - gpt-oss-20b / 120b: 8,000 tokens per minute (prompt + max_tokens).
 *   - qwen3.8-27b: only 1,000 OUTPUT tokens per minute → short outputs only.
 */
const MODELS = {
  "openai/gpt-oss-120b": { tpm: 8000, maxOutput: 8000 },
  "openai/gpt-oss-20b": { tpm: 8000, maxOutput: 8000 },
  "qwen/qwen3.8-27b": { tpm: 6000, maxOutput: 1000 },
} as const;
type ModelId = keyof typeof MODELS;

/**
 *  - quality: short/medium outputs (analysis, meal plans) — the large model reasons better.
 *  - long:    the training plan (~2-3k output tokens). gpt-oss-20b reliably finishes it;
 *             120b sometimes spends the budget thinking and truncates; qwen’s 1k
 *             output cap can’t fit it at all.
 */
export const MODEL_CHAINS: Record<"quality" | "long", ModelId[]> = {
  quality: ["openai/gpt-oss-120b", "openai/gpt-oss-20b", "qwen/qwen3.8-27b"],
  long: ["openai/gpt-oss-20b", "openai/gpt-oss-120b"],
};
type ModelChain = keyof typeof MODEL_CHAINS;

/** Extra tries with validation feedback when the JSON is valid but still breaks our rules. */
const MAX_REPAIRS = 1;

let client: Groq | null = null;
function getClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new ApiError("AI is not configured on this server (missing GROQ_API_KEY).", 503);
  client ??= new Groq({ apiKey, timeout: 90_000, maxRetries: 0 });
  return client;
}

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

/** Rough token estimate (≈3.5 chars/token) — only used to avoid requests Groq would reject as too large. */
const estimateTokens = (messages: ChatMessage[]) => Math.ceil(messages.reduce((n, m) => n + m.content.length, 0) / 3.5) + 50;

/**
 * Asks the model for JSON constrained to the schema (Groq strict structured
 * outputs), nudges cosmetic overflows back into limits, validates with Zod and
 * retries when needed. Never returns unvalidated data.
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
  const { full, strict } = buildSchemas(options.schema);
  const base: ChatMessage[] = [
    { role: "system", content: options.system },
    { role: "user", content: options.user },
  ];
  let messages = [...base];
  let modelIndex = 0;
  let repairs = 0;
  let rateLimited = 0;
  let lastProblem = "unknown error";

  const nextModel = () => {
    modelIndex++;
    repairs = 0;
    messages = [...base];
  };

  while (modelIndex < models.length) {
    const model = models[modelIndex];
    const limits = MODELS[model];
    const maxTokens = Math.min(options.maxTokens ?? 4000, limits.maxOutput);
    let content: string;
    try {
      const completion = await groq.chat.completions.create({
        model,
        messages,
        temperature: options.temperature ?? 0.4,
        max_tokens: maxTokens,
        response_format: {
          type: "json_schema",
          json_schema: { name: options.name ?? "result", schema: strict, strict: true },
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
      if (status === 429 || status === 413) rateLimited++;
      lastProblem = `${model}: ${(error as Error).message.slice(0, 300)}`;
      console.warn(`[ai] ${lastProblem}`);
      nextModel();
      continue;
    }

    try {
      const parsed = options.schema.safeParse(sanitizeToSchema(JSON.parse(content), full));
      if (parsed.success) return { data: parsed.data, model };
      lastProblem = parsed.error.issues
        .slice(0, 6)
        .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
        .join("; ");
    } catch (error) {
      lastProblem = (error as Error).message;
    }
    console.warn(`[ai] ${model} returned invalid data: ${lastProblem}`);

    const repair: ChatMessage[] = [
      ...messages,
      { role: "assistant", content },
      { role: "user", content: `Your previous JSON broke these rules: ${lastProblem}. Return the complete corrected JSON object.` },
    ];
    // Only repair when the follow-up fits the per-minute token budget; otherwise try the next model fresh.
    if (repairs < MAX_REPAIRS && estimateTokens(repair) + maxTokens < limits.tpm) {
      repairs++;
      messages = repair;
    } else {
      nextModel();
    }
  }

  console.error("[ai] structured generation failed:", lastProblem);
  if (rateLimited === models.length) {
    throw new ApiError("The AI service is busy right now. Please try again in a few minutes.", 429);
  }
  throw new ApiError("The AI could not produce a valid result. Please try again.", 502);
}
