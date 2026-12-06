import { z } from "zod";
import type { Tables } from "./database.types";
import { dayPayloadSchema, mealPayloadSchema, workoutPayloadSchema } from "./program.types";

/*
 * AI program generation is split into two small requests that run in parallel
 * (a long single JSON document is unreliable on free-tier models):
 *   1. training plan — 7-day workout template + week-by-week progression
 *   2. meal plan     — one training-day menu and one rest-day menu
 * The server merges them into a 7-day template and expands it into 4 weeks.
 */
export const aiTrainingDaySchema = z.object({
  day_number: z.coerce.number().int().min(1).max(7),
  title: z.string().trim().min(1).max(120),
  day_type: z.enum(["training", "rest", "active_recovery"]),
  workout_focus: z.string().trim().max(120).nullable(),
  notes: z.string().trim().max(500).nullable(),
  workouts: z.array(workoutPayloadSchema).max(3),
});

export const aiTrainingPlanSchema = z.object({
  title: z.string().trim().min(2).max(120),
  summary: z.string().trim().min(10).max(1200),
  weeks: z
    .array(
      z.object({
        week_number: z.coerce.number().int().min(1).max(4),
        focus: z.string().trim().min(2).max(200),
        set_adjustment: z.coerce.number().int().min(-1).max(2),
      }),
    )
    .length(4),
  days: z.array(aiTrainingDaySchema).length(7),
});
export type AiTrainingPlan = z.output<typeof aiTrainingPlanSchema>;

const aiDayMenuSchema = z.object({
  target_calories: z.coerce.number().int().min(0).max(10000),
  meals: z.array(mealPayloadSchema).min(1).max(8),
});

export const aiMealPlanSchema = z.object({
  nutrition_notes: z.string().trim().max(600),
  training_day: aiDayMenuSchema,
  rest_day: aiDayMenuSchema,
});
export type AiMealPlan = z.output<typeof aiMealPlanSchema>;

/** The merged 7-day template the server expands into 4 weeks. */
export const aiTemplateDaySchema = dayPayloadSchema.extend({
  day_number: z.coerce.number().int().min(1).max(7),
});
export interface AiProgram {
  title: string;
  summary: string;
  weeks: AiTrainingPlan["weeks"];
  days: z.output<typeof aiTemplateDaySchema>[];
}

export const generateProgramRequestSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  notes: z.string().trim().max(500).optional(),
});

// ---------------------------------------------------------------------------
// AI feedback on an existing program
// ---------------------------------------------------------------------------
export const aiFeedbackContentSchema = z.object({
  summary: z.string().trim().min(10).max(1500),
  score: z.coerce.number().int().min(1).max(10),
  strengths: z.array(z.string().trim().min(2).max(300)).max(6),
  issues: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(120),
        detail: z.string().trim().min(2).max(500),
        severity: z.enum(["low", "medium", "high"]),
      }),
    )
    .max(8),
  suggestions: z
    .array(z.object({ title: z.string().trim().min(2).max(120), detail: z.string().trim().min(2).max(500) }))
    .max(8),
  next_program: z.array(z.string().trim().min(2).max(300)).max(6),
  safety_notes: z.array(z.string().trim().min(2).max(300)).max(4),
});
export type AiFeedbackContent = z.output<typeof aiFeedbackContentSchema>;

export type AiFeedback = Omit<Tables<"ai_feedback">, "content"> & { content: AiFeedbackContent };

export const analyzeProgramRequestSchema = z.object({
  programId: z.uuid(),
  audience: z.enum(["customer", "trainer"]),
});
