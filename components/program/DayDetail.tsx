"use client";

import { CheckCircle2, Circle, Clock, Dumbbell, Flame, Moon, Utensils, Activity } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { MacroBar } from "@/components/shared/Macros";
import { useToggleCompletion } from "@/hooks/mutations/progress/useToggleCompletion";
import { DAY_TYPES, WORKOUT_TYPES } from "@/lib/constants";
import { formatDate, formatTime, todayKey, addDays, toDateKey } from "@/lib/format";
import { dayTotals } from "@/lib/program/calendar";
import { cn } from "@/lib/utils";
import type { ProgramDay } from "@/types/program.types";
import type { CompletionLog } from "@/types/progress.types";

export interface CompletionContext {
  logs: CompletionLog[];
  customerId: string;
  programId: string;
  /** Only the program owner can tick items; trainers see read-only status. */
  editable: boolean;
}

function timeRange(start: string | null, end: string | null) {
  if (!start && !end) return null;
  return [formatTime(start), formatTime(end)].filter(Boolean).join(" – ");
}

export function DayTypeBadge({ type }: { type: string }) {
  const variant = type === "training" ? "soft" : type === "active_recovery" ? "info" : "muted";
  return <Badge variant={variant}>{DAY_TYPES[type as keyof typeof DAY_TYPES] ?? type}</Badge>;
}

function CompletionToggle({
  done,
  disabled,
  onToggle,
  label,
}: {
  done: boolean;
  disabled: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={done}
      aria-label={done ? `Mark ${label} as not done` : `Mark ${label} as done`}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        done ? "bg-success-soft text-success" : "bg-muted text-muted-foreground hover:bg-accent hover:text-accent-foreground",
      )}
    >
      {done ? <CheckCircle2 className="size-4" /> : <Circle className="size-4" />}
      {done ? "Done" : "Mark done"}
    </button>
  );
}

export function DayDetail({ day, completion }: { day: ProgramDay; completion?: CompletionContext }) {
  const toggle = useToggleCompletion();
  const totals = dayTotals(day);
  const logByItem = new Map((completion?.logs ?? []).map((log) => [log.workout_id ?? log.meal_id, log]));
  const isFuture = day.date > toDateKey(addDays(new Date(), 1));
  const canTick = Boolean(completion?.editable) && !isFuture;

  const onToggle = (kind: "workout" | "meal", itemId: string) => {
    if (!completion) return;
    toggle.mutate({
      logId: logByItem.get(itemId)?.id,
      kind,
      itemId,
      programId: completion.programId,
      dayId: day.id,
      customerId: completion.customerId,
    });
  };

  return (
    <div className="space-y-5">
      <div className="surface flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <DayTypeBadge type={day.day_type} />
            {day.date === todayKey() && <Badge>Today</Badge>}
            <span className="text-muted-foreground text-sm">
              Week {day.week_number} · Day {day.day_number}
            </span>
          </div>
          <h2 className="mt-2 text-xl font-bold">{day.title || DAY_TYPES[day.day_type as keyof typeof DAY_TYPES]}</h2>
          <p className="text-muted-foreground text-sm">{formatDate(day.date, { weekday: "long", day: "numeric", month: "long" })}</p>
          {day.workout_focus && <p className="mt-1 text-sm font-medium">Focus: {day.workout_focus}</p>}
        </div>
        <div className="flex gap-6">
          <div>
            <p className="text-muted-foreground text-xs font-semibold uppercase">Target</p>
            <p className="flex items-center gap-1 text-lg font-bold">
              <Flame className="text-warning size-4" /> {day.target_calories ?? "—"} <span className="text-muted-foreground text-sm font-medium">kcal</span>
            </p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs font-semibold uppercase">Planned meals</p>
            <p className="text-lg font-bold">
              {totals.calories} <span className="text-muted-foreground text-sm font-medium">kcal</span>
            </p>
          </div>
        </div>
      </div>

      {completion?.editable && isFuture && (
        <p className="text-muted-foreground text-sm">You can mark items as done from the day before onwards.</p>
      )}
      {day.notes && <div className="bg-accent text-accent-foreground rounded-xl p-4 text-sm whitespace-pre-line">{day.notes}</div>}

      {day.activities.length > 0 && (
        <section className="surface p-5">
          <h3 className="mb-3 flex items-center gap-2 font-semibold">
            <Activity className="text-primary size-4" /> Daily schedule
          </h3>
          <ol className="space-y-2">
            {day.activities.map((activity, index) => (
              <li key={index} className="flex items-center gap-3 text-sm">
                <span className="text-muted-foreground w-32 shrink-0 tabular-nums">{timeRange(activity.start_time, activity.end_time) ?? "Any time"}</span>
                <span className="font-medium">{activity.activity}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="space-y-3">
        <h3 className="flex items-center gap-2 font-semibold">
          <Dumbbell className="text-primary size-4" /> Training
        </h3>
        {day.workouts.length === 0 ? (
          <div className="surface text-muted-foreground flex items-center gap-3 p-5 text-sm">
            <Moon className="size-5" /> No training scheduled — rest and recover.
          </div>
        ) : (
          day.workouts.map((workout) => {
            const done = logByItem.has(workout.id);
            return (
              <div key={workout.id} className={cn("surface overflow-hidden", done && "ring-success/30 ring-2")}>
                <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
                  <div>
                    <p className="font-semibold">{workout.name}</p>
                    <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 text-xs">
                      <span>{WORKOUT_TYPES[workout.workout_type as keyof typeof WORKOUT_TYPES] ?? workout.workout_type}</span>
                      {timeRange(workout.start_time, workout.end_time) && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3" /> {timeRange(workout.start_time, workout.end_time)}
                        </span>
                      )}
                    </p>
                  </div>
                  {completion && (
                    <CompletionToggle
                      done={done}
                      disabled={!canTick || toggle.isPending}
                      onToggle={() => onToggle("workout", workout.id)}
                      label={workout.name}
                    />
                  )}
                </div>
                {workout.notes && <p className="text-muted-foreground border-b px-4 py-3 text-sm">{workout.notes}</p>}
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="text-muted-foreground bg-muted/50 text-left text-xs">
                      <tr>
                        <th className="px-4 py-2 font-semibold">Exercise</th>
                        <th className="px-3 py-2 font-semibold">Sets</th>
                        <th className="px-3 py-2 font-semibold">Reps / time</th>
                        <th className="px-3 py-2 font-semibold">Rest</th>
                      </tr>
                    </thead>
                    <tbody>
                      {workout.exercises.map((exercise) => (
                        <tr key={exercise.id} className="border-t align-top">
                          <td className="px-4 py-2.5">
                            <p className="font-medium">{exercise.name}</p>
                            {exercise.instructions && <p className="text-muted-foreground mt-0.5 text-xs">{exercise.instructions}</p>}
                          </td>
                          <td className="px-3 py-2.5 tabular-nums">{exercise.sets ?? "—"}</td>
                          <td className="px-3 py-2.5">{exercise.reps || exercise.duration || "—"}</td>
                          <td className="text-muted-foreground px-3 py-2.5 tabular-nums">{exercise.rest_seconds ? `${exercise.rest_seconds}s` : "—"}</td>
                        </tr>
                      ))}
                      {workout.exercises.length === 0 && (
                        <tr>
                          <td colSpan={4} className="text-muted-foreground px-4 py-3">
                            No exercises listed.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h3 className="flex items-center gap-2 font-semibold">
            <Utensils className="text-primary size-4" /> Nutrition
          </h3>
          {day.meals.length > 0 && <MacroBar protein={totals.protein} carbs={totals.carbs} fats={totals.fats} className="w-full max-w-sm" />}
        </div>
        {day.meals.length === 0 ? (
          <div className="surface text-muted-foreground p-5 text-sm">No meals planned for this day.</div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {day.meals.map((meal) => {
              const done = logByItem.has(meal.id);
              return (
                <div key={meal.id} className={cn("surface flex flex-col p-4", done && "ring-success/30 ring-2")}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{meal.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {meal.meal_time ? formatTime(meal.meal_time) : "Any time"} · {meal.calories ?? "—"} kcal
                      </p>
                    </div>
                    {completion && (
                      <CompletionToggle
                        done={done}
                        disabled={!canTick || toggle.isPending}
                        onToggle={() => onToggle("meal", meal.id)}
                        label={meal.name}
                      />
                    )}
                  </div>
                  <ul className="mt-3 flex-1 space-y-1 text-sm">
                    {meal.items.map((item, index) => (
                      <li key={index} className="flex justify-between gap-3">
                        <span>{item.name}</span>
                        <span className="text-muted-foreground shrink-0">{item.portion}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-muted-foreground mt-3 text-xs">
                    P {meal.protein_g ?? 0}g · C {meal.carbs_g ?? 0}g · F {meal.fats_g ?? 0}g
                  </p>
                  {meal.notes && <p className="text-muted-foreground mt-1 text-xs italic">{meal.notes}</p>}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
