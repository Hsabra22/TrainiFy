import type { AiMealPlan, AiProgram, AiTrainingPlan } from "@/types/ai.types";
import type { DayPayloadValues } from "@/types/program.types";

/**
 * Merges the two AI parts into one 7-day template: training days get the
 * training-day menu, rest/active-recovery days get the rest-day menu, and each
 * timed workout becomes a calendar activity.
 */
export function mergeAiPlans(training: AiTrainingPlan, nutrition: AiMealPlan): AiProgram {
  return {
    title: training.title,
    summary: `${training.summary} ${nutrition.nutrition_notes}`.trim().slice(0, 1200),
    weeks: training.weeks,
    days: training.days.map((day) => {
      const menu = day.day_type === "training" ? nutrition.training_day : nutrition.rest_day;
      const workouts = day.day_type === "rest" ? [] : day.workouts;
      return {
        ...day,
        workouts,
        target_calories: menu.target_calories,
        activities: workouts
          .filter((workout) => workout.start_time)
          .map((workout) => ({ activity: workout.name.slice(0, 80), start_time: workout.start_time, end_time: workout.end_time })),
        meals: menu.meals,
      };
    }),
  };
}

const MIN_CALORIES = 1200;
const MAX_CALORIES = 4500;
const MAX_SETS = 8;

type TemplateDay = AiProgram["days"][number];

/** Deterministic guard rails applied to every AI day before it is stored. */
function applySafetyRails(day: TemplateDay): TemplateDay {
  const target = day.target_calories;
  return {
    ...day,
    target_calories: target === null ? null : Math.min(MAX_CALORIES, Math.max(MIN_CALORIES, target)),
    workouts: day.day_type === "rest" ? [] : day.workouts,
  };
}

function adjustSets(day: TemplateDay, delta: number): DayPayloadValues {
  const { day_number: _dayNumber, ...rest } = day;
  void _dayNumber;
  if (delta === 0) return rest;
  return {
    ...rest,
    workouts: rest.workouts.map((workout) =>
      workout.workout_type !== "strength"
        ? workout
        : {
            ...workout,
            exercises: workout.exercises.map((exercise) =>
              exercise.sets === null ? exercise : { ...exercise, sets: Math.min(MAX_SETS, Math.max(1, exercise.sets + delta)) },
            ),
          },
    ),
  };
}

/**
 * Expands the AI's validated 7-day template + weekly progression into the 4-week
 * payload accepted by public.import_program. Each week is an independent copy.
 */
export function expandAiProgram(ai: AiProgram, startDate: string) {
  const days = [...ai.days].sort((a, b) => a.day_number - b.day_number).map(applySafetyRails);

  // every week needs at least one rest day
  if (!days.some((day) => day.day_type !== "training")) {
    days[6] = { ...days[6], day_type: "rest", title: "Rest & recovery", workouts: [] };
  }

  // The AI template is Monday(1)..Sunday(7); program day N is start_date + N - 1.
  // Rotate so each program day gets the template of its real weekday.
  const [year, month, dayOfMonth] = startDate.split("-").map(Number);
  const startWeekday = ((new Date(Date.UTC(year, month - 1, dayOfMonth)).getUTCDay() + 6) % 7) + 1; // Mon=1..Sun=7
  const byWeekday = new Map(days.map((day) => [day.day_number, day]));
  const ordered = Array.from({ length: 7 }, (_, index) => {
    const weekday = ((startWeekday - 1 + index) % 7) + 1;
    return { programDay: index + 1, template: byWeekday.get(weekday) ?? days[index] };
  });

  const weeks = [...ai.weeks]
    .sort((a, b) => a.week_number - b.week_number)
    .map((week) => ({
      week_number: week.week_number,
      title: `Week ${week.week_number}`,
      notes: week.focus,
      days: ordered.map(({ programDay, template }) => ({
        ...adjustSets(template, week.set_adjustment),
        day_number: programDay,
      })),
    }));

  return { title: ai.title, summary: ai.summary, start_date: startDate, weeks };
}
