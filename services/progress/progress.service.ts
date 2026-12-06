import { supabase, type Db } from "@/lib/supabase/client";
import { check, unwrap } from "@/lib/supabase/helpers";
import type { CheckIn, CheckInValues, CompletionLog } from "@/types/progress.types";

export async function listCompletions(programId: string, db: Db = supabase): Promise<CompletionLog[]> {
  return unwrap(await db.from("completion_logs").select("*").eq("program_id", programId));
}

/** Marks a workout or meal as done. Program, day and customer are derived in the database. */
export async function completeItem(
  item: { kind: "workout" | "meal"; itemId: string; programId: string; dayId: string; customerId: string },
  db: Db = supabase,
): Promise<void> {
  check(
    await db.from("completion_logs").insert({
      kind: item.kind,
      workout_id: item.kind === "workout" ? item.itemId : null,
      meal_id: item.kind === "meal" ? item.itemId : null,
      program_id: item.programId,
      day_id: item.dayId,
      customer_id: item.customerId,
    }),
  );
}

export async function uncompleteItem(logId: string, db: Db = supabase): Promise<void> {
  check(await db.from("completion_logs").delete().eq("id", logId));
}

export async function listCheckIns(customerId: string, db: Db = supabase): Promise<CheckIn[]> {
  return unwrap(
    await db.from("check_ins").select("*").eq("customer_id", customerId).order("created_at", { ascending: false }),
  );
}

export async function createCheckIn(
  customerId: string,
  programId: string | null,
  values: CheckInValues,
  db: Db = supabase,
): Promise<void> {
  check(
    await db.from("check_ins").insert({
      customer_id: customerId,
      program_id: programId,
      week_number: values.week_number,
      weight_kg: values.weight_kg,
      body_fat_pct: values.body_fat_pct,
      waist_cm: values.waist_cm,
      energy_level: values.energy_level,
      sleep_quality: values.sleep_quality,
      adherence_rating: values.adherence_rating,
      wins: values.wins,
      challenges: values.challenges,
    }),
  );
}

export async function giveCheckInFeedback(checkInId: string, feedback: string, db: Db = supabase): Promise<void> {
  check(await db.rpc("give_check_in_feedback", { p_check_in: checkInId, p_feedback: feedback }));
}
