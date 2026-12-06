import "server-only";
import Groq from "groq-sdk";
import type { ZodType } from "zod";
import { ApiError } from "@/lib/errors";

const PRIMARY_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
const FALLBACK_MODEL = "llama-3.1-8b-instant";
const MAX_ATTEMPTS = 3;

let client: Groq | null = null;
function getClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new ApiError("AI is not configured on this server (missing GROQ_API_KEY).", 503);
  client ??= new Groq({ apiKey, timeout: 90_000, maxRetries: 1 });
  return client;
}

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) return JSON.parse(trimmed.slice(start, end + 1));
    throw new Error("Response was not JSON");
  }
}

/**
 * Asks the model for JSON, validates it with a Zod schema and retries with the
 * validation errors when the output is malformed. Never returns unvalidated data.
 */
export async function generateStructured<T>(options: {
  system: string;
  user: string;
  schema: ZodType<T>;
  temperature?: number;
  maxTokens?: number;
}): Promise<{ data: T; model: string }> {
  const groq = getClient();
  const messages: ChatMessage[] = [
    { role: "system", content: options.system },
    { role: "user", content: options.user },
  ];
  let model = PRIMARY_MODEL;
  let lastProblem = "unknown error";

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let content: string;
    try {
      const completion = await groq.chat.completions.create({
        model,
        messages,
        temperature: options.temperature ?? 0.4,
        max_tokens: options.maxTokens ?? 8000,
        response_format: { type: "json_object" },
      });
      content = completion.choices[0]?.message?.content ?? "";
    } catch (error) {
      const status = (error as { status?: number }).status;
      if (status === 401 || status === 403) throw new ApiError("The AI provider rejected the API key.", 503);
      if (status === 429) throw new ApiError("The AI service is busy. Please try again in a minute.", 429);
      // model not found / decommissioned / too large: fall back once to the smaller model
      if (model !== FALLBACK_MODEL && (status === 400 || status === 404 || status === 413)) {
        model = FALLBACK_MODEL;
        continue;
      }
      lastProblem = (error as Error).message;
      continue;
    }

    try {
      const parsed = options.schema.safeParse(extractJson(content));
      if (parsed.success) return { data: parsed.data, model };
      lastProblem = parsed.error.issues
        .slice(0, 6)
        .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`)
        .join("; ");
    } catch (error) {
      lastProblem = (error as Error).message;
    }

    messages.push({ role: "assistant", content: content.slice(0, 12000) });
    messages.push({
      role: "user",
      content: `Your previous JSON was invalid: ${lastProblem}. Return the complete corrected JSON object only, following the exact structure.`,
    });
  }

  console.error("[ai] structured generation failed:", lastProblem);
  throw new ApiError("The AI could not produce a valid result. Please try again.", 502);
}
