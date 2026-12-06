import { z } from "zod";
import type { Tables } from "./database.types";
import type { ProfileSummary } from "./profile.types";
import { nullableInt, optionalText, timeOrNull } from "./common.types";

export type Program = Tables<"programs">;
export type ProgramWeek = Tables<"program_weeks">;
export type ProgramDayRow = Tables<"program_days">;
export type DayWorkoutRow = Tables<"day_workouts">;
export type WorkoutExerciseRow = Tables<"workout_exercises">;
export type DayMealRow = Tables<"day_meals">;

export interface MealItem {
  name: string;
  portion: string | null;
}

export interface DayActivity {
  activity: string;
  start_time: string | null;
  end_time: string | null;
}

export interface DayWorkout extends DayWorkoutRow {
  exercises: WorkoutExerciseRow[];
}

export interface DayMeal extends Omit<DayMealRow, "items"> {
  items: MealItem[];
}

export interface ProgramDay extends Omit<ProgramDayRow, "activities"> {
  activities: DayActivity[];
  week_number: number;
  workouts: DayWorkout[];
  meals: DayMeal[];
}

export interface ProgramWithPeople extends Program {
  customer: ProfileSummary | null;
  trainer: ProfileSummary | null;
}

export interface ProgramTree extends ProgramWithPeople {
  weeks: ProgramWeek[];
  days: ProgramDay[];
}

// ---------------------------------------------------------------------------
// Day payload: the shape written by the builder and by AI imports.
// Mirrors public._write_day in the database.
// ---------------------------------------------------------------------------
export const exercisePayloadSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Exercise name is required").max(120),
  sets: nullableInt(0, 50),
  reps: optionalText(40),
  duration: optionalText(40),
  rest_seconds: nullableInt(0, 1800),
  instructions: optionalText(1000),
});

export const workoutPayloadSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Workout name is required").max(120),
  workout_type: z.enum(["strength", "cardio", "hiit", "mobility", "sport", "other"]),
  start_time: timeOrNull,
  end_time: timeOrNull,
  notes: optionalText(1000),
  exercises: z.array(exercisePayloadSchema).max(30),
});

export const mealItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  portion: optionalText(60),
});

export const mealPayloadSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Meal name is required").max(80),
  meal_time: timeOrNull,
  items: z.array(mealItemSchema).max(20),
  calories: nullableInt(0, 5000),
  protein_g: nullableInt(0, 500),
  carbs_g: nullableInt(0, 1000),
  fats_g: nullableInt(0, 500),
  notes: optionalText(500),
});

export const activitySchema = z.object({
  activity: z.string().trim().min(1).max(80),
  start_time: timeOrNull,
  end_time: timeOrNull,
});

export const dayPayloadSchema = z.object({
  title: optionalText(120),
  day_type: z.enum(["training", "rest", "active_recovery"]),
  workout_focus: optionalText(120),
  target_calories: nullableInt(0, 10000),
  notes: optionalText(2000),
  activities: z.array(activitySchema).max(20),
  workouts: z.array(workoutPayloadSchema).max(6),
  meals: z.array(mealPayloadSchema).max(8),
});

export type ExercisePayload = z.input<typeof exercisePayloadSchema>;
export type WorkoutPayload = z.input<typeof workoutPayloadSchema>;
export type MealPayload = z.input<typeof mealPayloadSchema>;
export type DayPayload = z.input<typeof dayPayloadSchema>;
export type DayPayloadValues = z.output<typeof dayPayloadSchema>;

export const programDetailsSchema = z.object({
  title: z.string().trim().min(2, "Give the program a title").max(160),
  summary: optionalText(2000),
  start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a start date"),
});
export type ProgramDetailsInput = z.input<typeof programDetailsSchema>;

export const createProgramSchema = programDetailsSchema.extend({
  weeks: z.coerce.number().int().min(1).max(12),
});
export type CreateProgramInput = z.input<typeof createProgramSchema>;

export type RenewMode = "same" | "duplicate" | "blank";
