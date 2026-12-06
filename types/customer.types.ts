import { z } from "zod";
import type { Tables } from "./database.types";
import type { ProfileSummary } from "./profile.types";
import { nullableNumber, optionalText } from "./common.types";
import { WEEK_DAYS } from "@/lib/constants";

export type CustomerProfile = Tables<"customer_profiles">;

export interface CustomerWithProfile extends CustomerProfile {
  profile: ProfileSummary & { phone: string | null; is_active: boolean; created_at: string };
}

export const fitnessProfileSchema = z.object({
  goal: z.enum(["lose_fat", "build_muscle", "stay_fit", "improve_endurance", "general_health"]),
  experience_level: z.enum(["beginner", "intermediate", "advanced"]),
  age: nullableNumber(13, 100).refine((v) => v !== null, "Enter your age"),
  weight_kg: nullableNumber(25, 350).refine((v) => v !== null, "Enter your weight"),
  height_cm: nullableNumber(100, 250).refine((v) => v !== null, "Enter your height"),
  gender: z.enum(["male", "female", "other", "prefer_not_to_say"]),
  available_days: z.array(z.enum(WEEK_DAYS)).min(1, "Pick at least one training day"),
  session_minutes: z.coerce.number().int().min(15).max(240),
  preferred_training_time: z.enum(["morning", "afternoon", "evening", "flexible"]),
  training_location: z.enum(["gym", "home", "outdoor", "mixed"]),
  equipment: optionalText(500),
  training_preferences: optionalText(1000),
  dietary_preference: z.enum(["none", "vegetarian", "vegan", "pescatarian", "keto", "halal", "other"]),
  dietary_restrictions: optionalText(1000),
  meals_per_day: z.coerce.number().int().min(2).max(6),
  health_conditions: optionalText(2000),
});
export type FitnessProfileInput = z.input<typeof fitnessProfileSchema>;
export type FitnessProfileValues = z.output<typeof fitnessProfileSchema>;
