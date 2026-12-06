import { supabase, type Db } from "@/lib/supabase/client";
import { check, PROFILE_SUMMARY, unwrap } from "@/lib/supabase/helpers";
import { apiFetch } from "@/lib/http/api-client";
import type { Json } from "@/types/database.types";
import type {
  DayActivity,
  DayMeal,
  DayPayloadValues,
  DayWorkout,
  MealItem,
  ProgramDay,
  ProgramTree,
  ProgramWeek,
  ProgramWithPeople,
  RenewMode,
} from "@/types/program.types";
import type { ProfileSummary } from "@/types/profile.types";

const PROGRAM_WITH_PEOPLE = `*,
  customer:profiles!programs_customer_id_fkey(${PROFILE_SUMMARY}),
  trainer:profiles!programs_trainer_id_fkey(${PROFILE_SUMMARY})`;

const TREE_SELECT = `${PROGRAM_WITH_PEOPLE},
  weeks:program_weeks(*),
  days:program_days(*, workouts:day_workouts(*, exercises:workout_exercises(*)), meals:day_meals(*))`;

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;

type RawDay = Omit<ProgramDay, "week_number" | "activities" | "workouts" | "meals"> & {
  activities: Json;
  workouts: DayWorkout[];
  meals: (Omit<DayMeal, "items"> & { items: Json })[];
};

function normalizeTree(raw: Record<string, unknown>): ProgramTree {
  const weeks = ((raw.weeks as ProgramWeek[]) ?? []).sort((a, b) => a.week_number - b.week_number);
  const weekNumberById = new Map(weeks.map((week) => [week.id, week.week_number]));
  const days: ProgramDay[] = ((raw.days as RawDay[]) ?? [])
    .map((day) => ({
      ...day,
      week_number: weekNumberById.get(day.week_id) ?? 1,
      activities: (Array.isArray(day.activities) ? day.activities : []) as unknown as DayActivity[],
      workouts: [...(day.workouts ?? [])]
        .sort(byPosition)
        .map((workout) => ({ ...workout, exercises: [...(workout.exercises ?? [])].sort(byPosition) })),
      meals: [...(day.meals ?? [])]
        .sort(byPosition)
        .map((meal) => ({ ...meal, items: (Array.isArray(meal.items) ? meal.items : []) as unknown as MealItem[] })),
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return { ...(raw as unknown as ProgramWithPeople), weeks, days };
}

export async function getProgramTree(programId: string, db: Db = supabase): Promise<ProgramTree> {
  const result = await db.from("programs").select(TREE_SELECT).eq("id", programId).maybeSingle();
  return normalizeTree(unwrap(result, "Program not found or not visible to you.") as unknown as Record<string, unknown>);
}

/** The customer's live program (one published program per customer). */
/**
 * The customer’s live program: the published one running today, otherwise the
 * next upcoming one (next month can be published before this month ends),
 * otherwise the most recent published one.
 */
export async function getActiveProgram(customerId: string, db: Db = supabase): Promise<ProgramTree | null> {
  const published = unwrap(
    await db.from("programs").select("id, start_date, end_date").eq("customer_id", customerId).eq("status", "published").order("start_date"),
  );
  if (!published.length) return null;
  const today = new Date().toLocaleDateString("en-CA");
  const pick =
    published.find((p) => p.start_date <= today && p.end_date >= today) ??
    published.find((p) => p.start_date > today) ??
    published[published.length - 1];
  return getProgramTree(pick.id, db);
}

export interface ProgramConflict {
  id: string;
  title: string;
  status: string;
  start_date: string;
  end_date: string;
  next_free: string;
}

/** The live program a new one (start, weeks) would overlap, or null. Enforced again in the database. */
export async function getProgramConflict(customerId: string, startDate: string, weeks = 4, db: Db = supabase): Promise<ProgramConflict | null> {
  const { data, error } = await db.rpc("program_conflict", { p_customer: customerId, p_start: startDate, p_weeks: weeks });
  if (error) throw new Error(error.message);
  return (data as unknown as ProgramConflict | null) ?? null;
}

/** First free start date (today or the day after the customer’s last live/upcoming program). */
export async function getNextProgramStart(customerId: string, db: Db = supabase): Promise<string> {
  const { data, error } = await db.rpc("next_program_start", { p_customer: customerId, p_from: new Date().toLocaleDateString("en-CA") });
  if (error) throw new Error(error.message);
  return data as string;
}

export interface ProgramFilters {
  customerId?: string;
  trainerId?: string;
  status?: string[];
}

export async function listPrograms(filters: ProgramFilters = {}, db: Db = supabase): Promise<ProgramWithPeople[]> {
  let query = db.from("programs").select(PROGRAM_WITH_PEOPLE).order("created_at", { ascending: false });
  if (filters.customerId) query = query.eq("customer_id", filters.customerId);
  if (filters.trainerId) query = query.eq("trainer_id", filters.trainerId);
  if (filters.status?.length) query = query.in("status", filters.status);
  return unwrap(await query) as unknown as ProgramWithPeople[];
}

export async function getProgramDay(dayId: string, db: Db = supabase): Promise<{ day: ProgramDay; program: ProgramWithPeople }> {
  const dayResult = await db.from("program_days").select("program_id").eq("id", dayId).maybeSingle();
  const { program_id } = unwrap(dayResult, "Day not found.");
  const tree = await getProgramTree(program_id, db);
  const day = tree.days.find((item) => item.id === dayId);
  if (!day) throw new Error("Day not found.");
  const { weeks: _weeks, days: _days, ...program } = tree;
  void _weeks;
  void _days;
  return { day, program };
}

// --- trainer / admin writes (all validated and authorised in the database) ---
export async function createProgram(
  input: { customerId: string; title: string; startDate: string; weeks: number; orderId?: string | null },
  db: Db = supabase,
): Promise<string> {
  return unwrap(
    await db.rpc("create_program", {
      p_customer: input.customerId,
      p_title: input.title,
      p_start_date: input.startDate,
      p_weeks: input.weeks,
      p_order: input.orderId ?? undefined,
    }),
  );
}

export async function saveProgramDay(dayId: string, payload: DayPayloadValues, db: Db = supabase): Promise<void> {
  check(await db.rpc("save_program_day", { p_day: dayId, p_payload: payload as unknown as Json }));
}

export async function updateProgramDetails(
  programId: string,
  input: { title: string; summary: string | null; start_date: string },
  db: Db = supabase,
): Promise<void> {
  check(
    await db.rpc("update_program_details", {
      p_program: programId,
      p_title: input.title,
      p_summary: input.summary ?? "",
      p_start_date: input.start_date,
    }),
  );
}

export async function updateProgramWeek(
  programId: string,
  week: number,
  input: { title: string; notes: string },
  db: Db = supabase,
): Promise<void> {
  check(await db.rpc("update_program_week", { p_program: programId, p_week: week, p_title: input.title, p_notes: input.notes }));
}

/** "Same as last week": copies every day of one week into another as new, independent records. */
export async function copyProgramWeek(programId: string, fromWeek: number, toWeek: number, db: Db = supabase): Promise<void> {
  check(await db.rpc("copy_program_week", { p_program: programId, p_from_week: fromWeek, p_to_week: toWeek }));
}

export async function setProgramStatus(
  programId: string,
  status: "published" | "pending_review" | "completed" | "archived",
  note?: string,
  db: Db = supabase,
): Promise<void> {
  check(await db.rpc("set_program_status", { p_program: programId, p_status: status, p_note: note || undefined }));
}

/** Monthly renewal: always creates a new version; the previous month stays in history. */
export async function renewProgram(programId: string, mode: RenewMode, startDate?: string, db: Db = supabase): Promise<string> {
  return unwrap(await db.rpc("renew_program", { p_program: programId, p_mode: mode, p_start_date: startDate || undefined }));
}

// --- AI (server routes; the API key never reaches the browser) --------------
export async function generateAiProgram(input: { startDate: string; notes?: string; customerId?: string }) {
  return apiFetch<{ programId: string; status: string; reviewReason: string | null }>("/api/ai/generate-program", {
    method: "POST",
    body: input,
  });
}

export type { ProfileSummary };
