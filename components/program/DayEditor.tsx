"use client";

import { useEffect } from "react";
import { useFieldArray, useForm, type Control, type UseFormRegister, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dumbbell, Plus, Trash2, Utensils, Clock, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { FormField } from "@/components/shared/FormField";
import { useSaveProgramDay } from "@/hooks/mutations/program/useSaveProgramDay";
import { DAY_TYPES, WORKOUT_TYPES } from "@/lib/constants";
import { formatDate, toTimeInput } from "@/lib/format";
import { dayPayloadSchema, type DayPayload, type DayPayloadValues, type ProgramDay } from "@/types/program.types";

type Form = DayPayload;

const selectClass =
  "border-input bg-card h-10 w-full rounded-xl border px-3 text-sm shadow-xs outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/25";

function toFormValues(day: ProgramDay): Form {
  return {
    title: day.title ?? "",
    day_type: day.day_type as DayPayloadValues["day_type"],
    workout_focus: day.workout_focus ?? "",
    target_calories: day.target_calories ?? "",
    notes: day.notes ?? "",
    activities: day.activities.map((a) => ({ activity: a.activity, start_time: toTimeInput(a.start_time), end_time: toTimeInput(a.end_time) })),
    workouts: day.workouts.map((w) => ({
      id: w.id,
      name: w.name,
      workout_type: w.workout_type as DayPayloadValues["workouts"][number]["workout_type"],
      start_time: toTimeInput(w.start_time),
      end_time: toTimeInput(w.end_time),
      notes: w.notes ?? "",
      exercises: w.exercises.map((e) => ({
        id: e.id,
        name: e.name,
        sets: e.sets ?? "",
        reps: e.reps ?? "",
        duration: e.duration ?? "",
        rest_seconds: e.rest_seconds ?? "",
        instructions: e.instructions ?? "",
      })),
    })),
    meals: day.meals.map((m) => ({
      id: m.id,
      name: m.name,
      meal_time: toTimeInput(m.meal_time),
      items: m.items.map((item) => ({ name: item.name, portion: item.portion ?? "" })),
      calories: m.calories ?? "",
      protein_g: m.protein_g ?? "",
      carbs_g: m.carbs_g ?? "",
      fats_g: m.fats_g ?? "",
      notes: m.notes ?? "",
    })),
  };
}

function ExerciseRows({ control, register, workoutIndex }: { control: Control<Form>; register: UseFormRegister<Form>; workoutIndex: number }) {
  const { fields, append, remove } = useFieldArray({ control, name: `workouts.${workoutIndex}.exercises` });
  return (
    <div className="space-y-2">
      {fields.map((field, index) => (
        <div key={field.id} className="bg-muted/50 space-y-2 rounded-xl p-3">
          <div className="flex gap-2">
            <Input placeholder="Exercise name" aria-label="Exercise name" {...register(`workouts.${workoutIndex}.exercises.${index}.name`)} />
            <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label="Remove exercise">
              <Trash2 className="text-destructive" />
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Input type="number" min={0} placeholder="Sets" aria-label="Sets" {...register(`workouts.${workoutIndex}.exercises.${index}.sets`)} />
            <Input placeholder="Reps e.g. 8-10" aria-label="Reps" {...register(`workouts.${workoutIndex}.exercises.${index}.reps`)} />
            <Input placeholder="Duration e.g. 20 min" aria-label="Duration" {...register(`workouts.${workoutIndex}.exercises.${index}.duration`)} />
            <Input type="number" min={0} placeholder="Rest (s)" aria-label="Rest seconds" {...register(`workouts.${workoutIndex}.exercises.${index}.rest_seconds`)} />
          </div>
          <Input placeholder="Technique cues (optional)" aria-label="Instructions" {...register(`workouts.${workoutIndex}.exercises.${index}.instructions`)} />
        </div>
      ))}
      <Button
        type="button"
        variant="soft"
        size="sm"
        onClick={() => append({ name: "", sets: 3, reps: "10", duration: "", rest_seconds: 60, instructions: "" })}
      >
        <Plus /> Add exercise
      </Button>
    </div>
  );
}

function MealItemRows({ control, register, mealIndex }: { control: Control<Form>; register: UseFormRegister<Form>; mealIndex: number }) {
  const { fields, append, remove } = useFieldArray({ control, name: `meals.${mealIndex}.items` });
  return (
    <div className="space-y-2">
      {fields.map((field, index) => (
        <div key={field.id} className="flex gap-2">
          <Input placeholder="Food" aria-label="Food" {...register(`meals.${mealIndex}.items.${index}.name`)} />
          <Input placeholder="Portion" aria-label="Portion" className="w-36" {...register(`meals.${mealIndex}.items.${index}.portion`)} />
          <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} aria-label="Remove food">
            <Trash2 className="text-destructive" />
          </Button>
        </div>
      ))}
      <Button type="button" variant="soft" size="sm" onClick={() => append({ name: "", portion: "" })}>
        <Plus /> Add food
      </Button>
    </div>
  );
}

function firstError(errors: FieldErrors<Form>): string | null {
  const walk = (node: unknown): string | null => {
    if (!node || typeof node !== "object") return null;
    if ("message" in node && typeof (node as { message: unknown }).message === "string") return (node as { message: string }).message;
    for (const value of Object.values(node)) {
      const found = walk(value);
      if (found) return found;
    }
    return null;
  };
  return walk(errors);
}

/** Full editor for one program day (workouts, exercises, meals, schedule). */
export function DayEditor({
  programId,
  day,
  open,
  onOpenChange,
}: {
  programId: string;
  day: ProgramDay | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const save = useSaveProgramDay();
  const form = useForm<Form, unknown, DayPayloadValues>({ resolver: zodResolver(dayPayloadSchema) });
  const { control, register, handleSubmit, reset, formState } = form;
  const workouts = useFieldArray({ control, name: "workouts" });
  const meals = useFieldArray({ control, name: "meals" });
  const activities = useFieldArray({ control, name: "activities" });

  useEffect(() => {
    if (day && open) reset(toFormValues(day));
  }, [day, open, reset]);

  if (!day) return null;
  const error = firstError(formState.errors);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto p-0 sm:max-w-2xl">
        <SheetHeader className="bg-card sticky top-0 z-10 border-b p-5">
          <SheetTitle>
            Week {day.week_number} · Day {day.day_number}
          </SheetTitle>
          <SheetDescription>{formatDate(day.date, { weekday: "long", day: "numeric", month: "long" })}</SheetDescription>
        </SheetHeader>
        <form
          className="space-y-7 p-5"
          noValidate
          onSubmit={handleSubmit((values) =>
            save.mutate({ programId, dayId: day.id, payload: values }, { onSuccess: () => onOpenChange(false) }),
          )}
        >
          <section className="grid gap-4 sm:grid-cols-2">
            <FormField id="title" label="Day title" className="sm:col-span-2">
              <Input id="title" placeholder="e.g. Lower body strength" {...register("title")} />
            </FormField>
            <FormField id="day_type" label="Day type">
              <select id="day_type" className={selectClass} {...register("day_type")}>
                {Object.entries(DAY_TYPES).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="target_calories" label="Target calories">
              <Input id="target_calories" type="number" min={0} {...register("target_calories")} />
            </FormField>
            <FormField id="workout_focus" label="Focus" className="sm:col-span-2">
              <Input id="workout_focus" placeholder="e.g. Hypertrophy, posterior chain" {...register("workout_focus")} />
            </FormField>
            <FormField id="notes" label="Notes for the client" className="sm:col-span-2">
              <Textarea id="notes" rows={2} {...register("notes")} />
            </FormField>
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-semibold">
                <Dumbbell className="text-primary size-4" /> Workouts
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  workouts.append({ name: "", workout_type: "strength", start_time: "", end_time: "", notes: "", exercises: [] })
                }
              >
                <Plus /> Add workout
              </Button>
            </div>
            {workouts.fields.length === 0 && <p className="text-muted-foreground text-sm">No workouts — this is a rest day.</p>}
            {workouts.fields.map((field, index) => (
              <details key={field.id} open className="surface group p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold">
                  <span>Workout {index + 1}</span>
                  <span className="flex items-center gap-1">
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => workouts.remove(index)} aria-label="Remove workout">
                      <Trash2 className="text-destructive" />
                    </Button>
                    <ChevronDown className="text-muted-foreground size-4 transition-transform group-open:rotate-180" />
                  </span>
                </summary>
                <div className="mt-3 space-y-3">
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input placeholder="Workout name" aria-label="Workout name" {...register(`workouts.${index}.name`)} />
                    <select aria-label="Workout type" className={selectClass} {...register(`workouts.${index}.workout_type`)}>
                      {Object.entries(WORKOUT_TYPES).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <label className="flex items-center gap-2 text-sm">
                      <Clock className="text-muted-foreground size-4" /> Start
                      <Input type="time" aria-label="Start time" {...register(`workouts.${index}.start_time`)} />
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      End
                      <Input type="time" aria-label="End time" {...register(`workouts.${index}.end_time`)} />
                    </label>
                  </div>
                  <Input placeholder="Notes (optional)" aria-label="Workout notes" {...register(`workouts.${index}.notes`)} />
                  <ExerciseRows control={control} register={register} workoutIndex={index} />
                </div>
              </details>
            ))}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-semibold">
                <Utensils className="text-primary size-4" /> Meals
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  meals.append({ name: "", meal_time: "", items: [], calories: "", protein_g: "", carbs_g: "", fats_g: "", notes: "" })
                }
              >
                <Plus /> Add meal
              </Button>
            </div>
            {meals.fields.map((field, index) => (
              <details key={field.id} open className="surface group p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-semibold">
                  <span>Meal {index + 1}</span>
                  <span className="flex items-center gap-1">
                    <Button type="button" variant="ghost" size="icon-sm" onClick={() => meals.remove(index)} aria-label="Remove meal">
                      <Trash2 className="text-destructive" />
                    </Button>
                    <ChevronDown className="text-muted-foreground size-4 transition-transform group-open:rotate-180" />
                  </span>
                </summary>
                <div className="mt-3 space-y-3">
                  <div className="grid gap-2 sm:grid-cols-[1fr_9rem]">
                    <Input placeholder="Meal name" aria-label="Meal name" {...register(`meals.${index}.name`)} />
                    <Input type="time" aria-label="Meal time" {...register(`meals.${index}.meal_time`)} />
                  </div>
                  <MealItemRows control={control} register={register} mealIndex={index} />
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <Input type="number" min={0} placeholder="kcal" aria-label="Calories" {...register(`meals.${index}.calories`)} />
                    <Input type="number" min={0} placeholder="Protein g" aria-label="Protein grams" {...register(`meals.${index}.protein_g`)} />
                    <Input type="number" min={0} placeholder="Carbs g" aria-label="Carb grams" {...register(`meals.${index}.carbs_g`)} />
                    <Input type="number" min={0} placeholder="Fats g" aria-label="Fat grams" {...register(`meals.${index}.fats_g`)} />
                  </div>
                  <Input placeholder="Notes (optional)" aria-label="Meal notes" {...register(`meals.${index}.notes`)} />
                </div>
              </details>
            ))}
          </section>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-semibold">
                <Clock className="text-primary size-4" /> Daily schedule (optional)
              </h3>
              <Button type="button" variant="outline" size="sm" onClick={() => activities.append({ activity: "", start_time: "", end_time: "" })}>
                <Plus /> Add activity
              </Button>
            </div>
            {activities.fields.map((field, index) => (
              <div key={field.id} className="flex flex-wrap gap-2 sm:flex-nowrap">
                <Input placeholder="e.g. Morning walk" aria-label="Activity" {...register(`activities.${index}.activity`)} />
                <Input type="time" className="w-32" aria-label="Start" {...register(`activities.${index}.start_time`)} />
                <Input type="time" className="w-32" aria-label="End" {...register(`activities.${index}.end_time`)} />
                <Button type="button" variant="ghost" size="icon" onClick={() => activities.remove(index)} aria-label="Remove activity">
                  <Trash2 className="text-destructive" />
                </Button>
              </div>
            ))}
          </section>

          <div className="bg-card sticky bottom-0 -mx-5 flex items-center justify-between gap-3 border-t px-5 py-4">
            <p className="text-destructive text-sm font-medium">{error}</p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={save.isPending}>
                Save day
              </Button>
            </div>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}
