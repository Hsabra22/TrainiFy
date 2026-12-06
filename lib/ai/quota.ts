import "server-only";
import { ApiError } from "@/lib/errors";
import type { ServerDb } from "@/lib/supabase/server";

export type AiKind = "generate_program" | "analyze_program";

/** Rule enforced in the database (public._ai_quota_rule) — kept here for messages only. */
export const AI_COOLDOWN_MINUTES = 60;

const LABEL: Record<AiKind, string> = {
  generate_program: "generate a program",
  analyze_program: "run an AI analysis",
};

function minutesUntil(iso: string): number {
  return Math.max(1, Math.ceil((new Date(iso).getTime() - Date.now()) / 60_000));
}

/**
 * Reserves one AI call for the signed-in user (1 per kind per hour, enforced
 * atomically in Postgres), runs `fn`, and refunds the reservation if the AI call
 * fails so users aren't locked out by provider errors.
 */
export async function withAiQuota<T>(db: ServerDb, kind: AiKind, fn: () => Promise<T>): Promise<T> {
  const { data, error } = await db.rpc("take_ai_quota", { p_kind: kind });
  if (error) throw new ApiError(error.message, 400);
  const result = (data ?? {}) as { allowed?: boolean; usage_id?: number; retry_at?: string };
  if (!result.allowed) {
    const wait = result.retry_at ? minutesUntil(result.retry_at) : AI_COOLDOWN_MINUTES;
    throw new ApiError(`You can ${LABEL[kind]} once per hour. Please try again in ${wait} minute${wait === 1 ? "" : "s"}.`, 429);
  }
  try {
    return await fn();
  } catch (err) {
    if (result.usage_id != null) {
      await db.rpc("refund_ai_quota", { p_usage: result.usage_id }).then(
        () => undefined,
        () => undefined,
      );
    }
    throw err;
  }
}
