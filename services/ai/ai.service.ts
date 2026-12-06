import { supabase, type Db } from "@/lib/supabase/client";
import { unwrap } from "@/lib/supabase/helpers";
import { apiFetch } from "@/lib/http/api-client";
import type { AiFeedback } from "@/types/ai.types";

/** AI feedback reports for a program that the caller may read. */
export async function listAiFeedback(programId: string, db: Db = supabase): Promise<AiFeedback[]> {
  const rows = unwrap(
    await db.from("ai_feedback").select("*").eq("program_id", programId).order("created_at", { ascending: false }),
  );
  return rows as unknown as AiFeedback[];
}

/** Asks the server to analyse a program. Suggestions are stored, never applied automatically. */
export async function analyzeProgram(programId: string, audience: "customer" | "trainer"): Promise<AiFeedback> {
  const { feedback } = await apiFetch<{ feedback: AiFeedback }>("/api/ai/analyze-program", {
    method: "POST",
    body: { programId, audience },
  });
  return feedback;
}

export type AiKind = "generate_program" | "analyze_program";

/** When the signed-in user may next use this AI action (ISO string), or null if available now. Enforced server-side. */
export async function getAiCooldown(kind: AiKind, db: Db = supabase): Promise<string | null> {
  const { data, error } = await db.rpc("ai_quota_status", { p_kind: kind });
  if (error) throw error;
  return data ?? null;
}

/** Client sends one of their AI reviews to their current coach (also posts it in Messages). */
export async function shareAiFeedback(feedbackId: string, note?: string, db: Db = supabase): Promise<void> {
  const { error } = await db.rpc("share_ai_feedback", { p_feedback: feedbackId, p_note: note?.trim() || undefined });
  if (error) throw new Error(error.message);
}

/** Coach marks a shared review as reviewed, with an optional reply (also posted in Messages). */
export async function reviewAiFeedback(feedbackId: string, response?: string, db: Db = supabase): Promise<void> {
  const { error } = await db.rpc("review_ai_feedback", { p_feedback: feedbackId, p_response: response?.trim() || undefined });
  if (error) throw new Error(error.message);
}
