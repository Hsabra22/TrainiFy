import { supabase, type Db } from "@/lib/supabase/client";
import { check, PROFILE_SUMMARY, unwrap } from "@/lib/supabase/helpers";
import type { CustomerProfile, FitnessProfileValues } from "@/types/customer.types";
import type { ProfileSummary } from "@/types/profile.types";

export async function getFitnessProfile(userId: string, db: Db = supabase): Promise<CustomerProfile | null> {
  const result = await db.from("customer_profiles").select("*").eq("profile_id", userId).maybeSingle();
  if (result.error) throw new Error(result.error.message);
  return result.data;
}

/** Creates or updates the signed-in customer's fitness profile. */
export async function saveFitnessProfile(userId: string, values: FitnessProfileValues, db: Db = supabase): Promise<void> {
  const fields = {
    goal: values.goal,
    experience_level: values.experience_level,
    age: values.age,
    weight_kg: values.weight_kg,
    height_cm: values.height_cm,
    gender: values.gender,
    available_days: values.available_days,
    session_minutes: values.session_minutes,
    preferred_training_time: values.preferred_training_time,
    training_location: values.training_location,
    equipment: values.equipment,
    training_preferences: values.training_preferences,
    dietary_preference: values.dietary_preference,
    dietary_restrictions: values.dietary_restrictions,
    meals_per_day: values.meals_per_day,
    health_conditions: values.health_conditions,
  };
  const existing = await getFitnessProfile(userId, db);
  if (existing) {
    check(await db.from("customer_profiles").update(fields).eq("profile_id", userId));
  } else {
    check(await db.from("customer_profiles").insert({ ...fields, profile_id: userId }));
  }
}

export interface CustomerListItem {
  user_id: string;
  full_name: string | null;
  username: string | null;
  email: string | null;
  phone: string | null;
  avatar_path: string | null;
  is_active: boolean;
  created_at: string;
  fitness: CustomerProfile | null;
  coach: ProfileSummary | null;
}

/** All customers (admin) with their fitness profile and current coach. */
export async function listCustomers(db: Db = supabase): Promise<CustomerListItem[]> {
  const [profiles, coaching] = await Promise.all([
    db
      .from("profiles")
      .select("user_id, full_name, username, email, phone, avatar_path, is_active, created_at, fitness:customer_profiles(*)")
      .eq("role", "customer")
      .order("created_at", { ascending: false }),
    db
      .from("coaching_relationships")
      .select(`customer_id, trainer:profiles!coaching_relationships_trainer_id_fkey(${PROFILE_SUMMARY})`)
      .eq("status", "active"),
  ]);
  const rows = unwrap(profiles);
  const coaches = new Map(unwrap(coaching).map((row) => [row.customer_id, row.trainer as ProfileSummary | null]));
  return rows.map((row) => ({
    ...row,
    fitness: (Array.isArray(row.fitness) ? row.fitness[0] : row.fitness) ?? null,
    coach: coaches.get(row.user_id) ?? null,
  }));
}

export interface CustomerOverview {
  profile: ProfileSummary & { phone: string | null; created_at: string; is_active: boolean };
  fitness: CustomerProfile | null;
}

/** One customer as seen by their coach or an admin (RLS limits who can read it). */
export async function getCustomerOverview(customerId: string, db: Db = supabase): Promise<CustomerOverview> {
  const [profile, fitness] = await Promise.all([
    db
      .from("profiles")
      .select(`${PROFILE_SUMMARY}, phone, created_at, is_active`)
      .eq("user_id", customerId)
      .maybeSingle(),
    getFitnessProfile(customerId, db),
  ]);
  return { profile: unwrap(profile, "Customer not found or not visible to you."), fitness };
}

export async function setAccountActive(userId: string, active: boolean, db: Db = supabase): Promise<void> {
  check(await db.rpc("admin_set_profile_active", { p_user: userId, p_active: active }));
}
