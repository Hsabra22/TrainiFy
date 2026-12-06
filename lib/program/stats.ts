import { todayKey } from "@/lib/format";
import type { ProgramDay } from "@/types/program.types";
import type { AdherenceStats, CompletionLog } from "@/types/progress.types";

/** Adherence for all days up to and including today. */
export function computeAdherence(days: ProgramDay[], logs: CompletionLog[], untilKey = todayKey()): AdherenceStats {
  const done = new Set(logs.map((log) => log.workout_id ?? log.meal_id));
  let plannedWorkouts = 0;
  let completedWorkouts = 0;
  let plannedMeals = 0;
  let completedMeals = 0;
  for (const day of days) {
    if (day.date > untilKey) continue;
    for (const workout of day.workouts) {
      plannedWorkouts += 1;
      if (done.has(workout.id)) completedWorkouts += 1;
    }
    for (const meal of day.meals) {
      plannedMeals += 1;
      if (done.has(meal.id)) completedMeals += 1;
    }
  }
  return {
    plannedWorkouts,
    completedWorkouts,
    plannedMeals,
    completedMeals,
    workoutRate: plannedWorkouts ? Math.round((completedWorkouts / plannedWorkouts) * 100) : 0,
    mealRate: plannedMeals ? Math.round((completedMeals / plannedMeals) * 100) : 0,
  };
}

/** Completion ratio of one day (0..1), or null when nothing is planned. */
export function dayCompletion(day: ProgramDay, done: Set<string | null>): number | null {
  const items = [...day.workouts.map((w) => w.id), ...day.meals.map((m) => m.id)];
  if (!items.length) return null;
  return items.filter((id) => done.has(id)).length / items.length;
}

/** Compact, token-friendly program summary for AI analysis. */
export function summarizeForAi(program: { title: string; summary: string | null; weeks_count: number; start_date: string }, days: ProgramDay[]) {
  return {
    title: program.title,
    summary: program.summary,
    weeks: program.weeks_count,
    start_date: program.start_date,
    days: days.map((day) => ({
      week: day.week_number,
      day: day.day_number,
      date: day.date,
      type: day.day_type,
      title: day.title,
      kcal_target: day.target_calories,
      workouts: day.workouts.map((workout) => ({
        name: workout.name,
        type: workout.workout_type,
        time: [workout.start_time?.slice(0, 5), workout.end_time?.slice(0, 5)].filter(Boolean).join("-") || null,
        exercises: workout.exercises.map((exercise) =>
          [exercise.name, exercise.sets ? `${exercise.sets}x${exercise.reps ?? ""}` : exercise.duration].filter(Boolean).join(" "),
        ),
      })),
      meals: day.meals.map((meal) => ({
        name: meal.name,
        kcal: meal.calories,
        p: meal.protein_g,
        c: meal.carbs_g,
        f: meal.fats_g,
      })),
    })),
  };
}
