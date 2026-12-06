import { z } from "zod";
import type { Tables } from "./database.types";
import { nullableNumber, optionalText } from "./common.types";

export type CompletionLog = Tables<"completion_logs">;
export type CheckIn = Tables<"check_ins">;

export const checkInSchema = z.object({
  week_number: z.coerce.number().int().min(1).max(12).nullable(),
  weight_kg: nullableNumber(25, 350),
  body_fat_pct: nullableNumber(2, 70),
  waist_cm: nullableNumber(30, 250),
  energy_level: z.coerce.number().int().min(1).max(5),
  sleep_quality: z.coerce.number().int().min(1).max(5),
  adherence_rating: z.coerce.number().int().min(1).max(5),
  wins: optionalText(1000),
  challenges: optionalText(1000),
});
export type CheckInInput = z.input<typeof checkInSchema>;
export type CheckInValues = z.output<typeof checkInSchema>;

export interface AdherenceStats {
  plannedWorkouts: number;
  completedWorkouts: number;
  plannedMeals: number;
  completedMeals: number;
  workoutRate: number;
  mealRate: number;
}
