import { supabase, type Db } from "@/lib/supabase/client";
import { check, PROFILE_SUMMARY, unwrap } from "@/lib/supabase/helpers";
import type { ProfileSummary } from "@/types/profile.types";
import type { CoachingRelationship } from "@/types/order.types";
import type { CustomerProfile } from "@/types/customer.types";
import type { Trainer, TrainerProfileValues, TrainerWithProfile } from "@/types/trainer.types";

// Public columns only: these queries also run for anonymous visitors.
const TRAINER_PUBLIC =
  "profile_id, bio, headline, certifications, years_experience, approval_status, specialty_ids, created_at";

function toTrainer(row: Record<string, unknown>): TrainerWithProfile {
  const { profile, ...rest } = row as Trainer & { profile: TrainerWithProfile["profile"] | TrainerWithProfile["profile"][] };
  return { ...(rest as Trainer), profile: Array.isArray(profile) ? profile[0] : profile };
}

/** Approved trainers, visible to everyone. */
export async function listApprovedTrainers(db: Db = supabase): Promise<TrainerWithProfile[]> {
  const result = await db
    .from("trainers")
    .select(`${TRAINER_PUBLIC}, profile:profiles!trainers_profile_id_fkey!inner(user_id, full_name, username, avatar_path, role)`)
    .eq("approval_status", "approved")
    .order("years_experience", { ascending: false, nullsFirst: false });
  return unwrap(result).map((row) => toTrainer(row as Record<string, unknown>));
}

export async function getTrainer(trainerId: string, db: Db = supabase): Promise<TrainerWithProfile> {
  const result = await db
    .from("trainers")
    .select(`${TRAINER_PUBLIC}, profile:profiles!trainers_profile_id_fkey!inner(user_id, full_name, username, avatar_path, role)`)
    .eq("profile_id", trainerId)
    .maybeSingle();
  return toTrainer(unwrap(result, "Trainer not found.") as Record<string, unknown>);
}

/** Every trainer including pending/rejected (admin). */
export async function listAllTrainers(db: Db = supabase): Promise<TrainerWithProfile[]> {
  const result = await db
    .from("trainers")
    .select(`*, profile:profiles!trainers_profile_id_fkey!inner(${PROFILE_SUMMARY}, phone, is_active)`)
    .order("created_at", { ascending: false });
  return unwrap(result).map((row) => toTrainer(row as Record<string, unknown>));
}

export async function getMyTrainerProfile(userId: string, db: Db = supabase): Promise<Trainer | null> {
  const result = await db.from("trainers").select("*").eq("profile_id", userId).maybeSingle();
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

export async function updateTrainerProfile(
  trainerId: string,
  input: TrainerProfileValues,
  db: Db = supabase,
): Promise<void> {
  check(
    await db
      .from("trainers")
      .update({
        headline: input.headline,
        bio: input.bio,
        certifications: input.certifications,
        years_experience: input.years_experience,
      })
      .eq("profile_id", trainerId),
  );
  check(await db.rpc("set_trainer_specialties", { p_trainer: trainerId, p_specialty_ids: input.specialty_ids }));
}

export async function setTrainerApproval(
  trainerId: string,
  status: "pending" | "approved" | "rejected",
  db: Db = supabase,
): Promise<void> {
  check(await db.rpc("admin_set_trainer_approval", { p_trainer: trainerId, p_status: status }));
}

export interface ClientItem extends CoachingRelationship {
  customer: ProfileSummary & { fitness: CustomerProfile | null };
}

/** The coaching relationships of a trainer (active first). */
export async function listTrainerClients(trainerId: string, db: Db = supabase): Promise<ClientItem[]> {
  const result = await db
    .from("coaching_relationships")
    .select(`*, customer:profiles!coaching_relationships_customer_id_fkey!inner(${PROFILE_SUMMARY}, fitness:customer_profiles(*))`)
    .eq("trainer_id", trainerId)
    .order("status", { ascending: true })
    .order("started_at", { ascending: false });
  return unwrap(result).map((row) => {
    const customer = row.customer as unknown as ProfileSummary & { fitness: CustomerProfile | CustomerProfile[] | null };
    const fitness = Array.isArray(customer.fitness) ? (customer.fitness[0] ?? null) : customer.fitness;
    return { ...(row as unknown as CoachingRelationship), customer: { ...customer, fitness } };
  });
}

/** The customer's current coach, if any. */
export async function getMyCoach(customerId: string, db: Db = supabase): Promise<(CoachingRelationship & { trainer: ProfileSummary }) | null> {
  const result = await db
    .from("coaching_relationships")
    .select(`*, trainer:profiles!coaching_relationships_trainer_id_fkey!inner(${PROFILE_SUMMARY})`)
    .eq("customer_id", customerId)
    .eq("status", "active")
    .maybeSingle();
  if (result.error) throw new Error(result.error.message);
  return (result.data as unknown as (CoachingRelationship & { trainer: ProfileSummary }) | null) ?? null;
}

export async function endCoaching(relationshipId: string, db: Db = supabase): Promise<void> {
  check(await db.rpc("end_coaching", { p_relationship: relationshipId }));
}
