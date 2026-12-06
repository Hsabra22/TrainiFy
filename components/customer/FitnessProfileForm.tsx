"use client";

import { useState } from "react";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, ArrowRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { FormField } from "@/components/shared/FormField";
import { ChipToggleGroup, Segmented } from "@/components/shared/Segmented";
import { useSaveFitnessProfile } from "@/hooks/mutations/customer/useSaveFitnessProfile";
import {
  DIETARY_PREFERENCES,
  EXPERIENCE_LEVELS,
  GENDERS,
  GOALS,
  TRAINING_LOCATIONS,
  TRAINING_TIMES,
  WEEK_DAYS,
} from "@/lib/constants";
import { cn } from "@/lib/utils";
import {
  fitnessProfileSchema,
  type CustomerProfile,
  type FitnessProfileInput,
  type FitnessProfileValues,
} from "@/types/customer.types";

const selectClass =
  "border-input bg-card h-10 w-full rounded-xl border px-3 text-sm shadow-xs outline-none focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-ring/25";

const options = <T extends Record<string, string>>(map: T) => Object.entries(map).map(([value, label]) => ({ value, label }));

function toDefaults(profile: CustomerProfile | null): FitnessProfileInput {
  return {
    goal: (profile?.goal as FitnessProfileValues["goal"]) ?? "build_muscle",
    experience_level: (profile?.experience_level as FitnessProfileValues["experience_level"]) ?? "beginner",
    age: profile?.age ?? "",
    weight_kg: profile?.weight_kg ?? "",
    height_cm: profile?.height_cm ?? "",
    gender: (profile?.gender as FitnessProfileValues["gender"]) ?? "prefer_not_to_say",
    available_days: (profile?.available_days as FitnessProfileValues["available_days"]) ?? ["Monday", "Wednesday", "Friday"],
    session_minutes: profile?.session_minutes ?? 60,
    preferred_training_time: (profile?.preferred_training_time as FitnessProfileValues["preferred_training_time"]) ?? "flexible",
    training_location: (profile?.training_location as FitnessProfileValues["training_location"]) ?? "gym",
    equipment: profile?.equipment ?? "",
    training_preferences: profile?.training_preferences ?? "",
    dietary_preference: (profile?.dietary_preference as FitnessProfileValues["dietary_preference"]) ?? "none",
    dietary_restrictions: profile?.dietary_restrictions ?? "",
    meals_per_day: profile?.meals_per_day ?? 4,
    health_conditions: profile?.health_conditions ?? "",
  };
}

const STEPS: { title: string; description: string; fields: FieldPath<FitnessProfileInput>[] }[] = [
  { title: "Your goal", description: "What you want from the next month.", fields: ["goal", "experience_level", "age", "weight_kg", "height_cm", "gender"] },
  {
    title: "Your schedule",
    description: "When and where you can train.",
    fields: ["available_days", "session_minutes", "preferred_training_time", "training_location", "equipment", "training_preferences"],
  },
  {
    title: "Nutrition & health",
    description: "So meals and exercises are safe and realistic.",
    fields: ["dietary_preference", "dietary_restrictions", "meals_per_day", "health_conditions"],
  },
];

/** Fitness profile. `stepped` renders the onboarding wizard; otherwise one long form. */
export function FitnessProfileForm({
  userId,
  profile,
  stepped = false,
  onSaved,
}: {
  userId: string;
  profile: CustomerProfile | null;
  stepped?: boolean;
  onSaved?: () => void;
}) {
  const save = useSaveFitnessProfile();
  const [step, setStep] = useState(0);
  const form = useForm<FitnessProfileInput, unknown, FitnessProfileValues>({
    resolver: zodResolver(fitnessProfileSchema),
    defaultValues: toDefaults(profile),
  });
  const { register, control, formState, handleSubmit, trigger } = form;
  const { errors } = formState;
  const visible = (index: number) => !stepped || step === index;

  const submit = handleSubmit((values) => save.mutate({ userId, values }, { onSuccess: () => onSaved?.() }));

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      {stepped && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">
              Step {step + 1} of {STEPS.length} · {STEPS[step].title}
            </span>
            <span className="text-muted-foreground">{STEPS[step].description}</span>
          </div>
          <Progress value={((step + 1) / STEPS.length) * 100} />
        </div>
      )}

      {visible(0) && (
        <section className="space-y-5">
          {!stepped && <h2 className="text-lg font-semibold">Goal & body</h2>}
          <FormField label="Main goal" error={errors.goal?.message}>
            <Controller
              control={control}
              name="goal"
              render={({ field }) => (
                <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Main goal">
                  {options(GOALS).map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={field.value === option.value}
                      onClick={() => field.onChange(option.value)}
                      className={cn(
                        "rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-all",
                        field.value === option.value ? "border-primary bg-accent text-accent-foreground ring-primary/20 ring-[3px]" : "bg-card hover:border-primary/40",
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            />
          </FormField>
          <FormField label="Experience">
            <Controller
              control={control}
              name="experience_level"
              render={({ field }) => (
                <Segmented ariaLabel="Experience" value={field.value} onChange={field.onChange} options={options(EXPERIENCE_LEVELS) as { value: FitnessProfileValues["experience_level"]; label: string }[]} />
              )}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-4">
            <FormField id="age" label="Age" error={errors.age?.message} required>
              <Input id="age" type="number" inputMode="numeric" {...register("age")} />
            </FormField>
            <FormField id="weight_kg" label="Weight (kg)" error={errors.weight_kg?.message} required>
              <Input id="weight_kg" type="number" step="0.1" inputMode="decimal" {...register("weight_kg")} />
            </FormField>
            <FormField id="height_cm" label="Height (cm)" error={errors.height_cm?.message} required>
              <Input id="height_cm" type="number" inputMode="numeric" {...register("height_cm")} />
            </FormField>
            <FormField id="gender" label="Gender">
              <select id="gender" className={selectClass} {...register("gender")}>
                {options(GENDERS).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
        </section>
      )}

      {visible(1) && (
        <section className="space-y-5">
          {!stepped && <h2 className="text-lg font-semibold">Schedule & training</h2>}
          <FormField label="Days you can train" error={errors.available_days?.message}>
            <Controller
              control={control}
              name="available_days"
              render={({ field }) => (
                <ChipToggleGroup
                  ariaLabel="Training days"
                  value={field.value as string[]}
                  onChange={(days) => field.onChange(WEEK_DAYS.filter((d) => days.includes(d)))}
                  options={WEEK_DAYS.map((d) => ({ value: d, label: d.slice(0, 3) }))}
                />
              )}
            />
          </FormField>
          <div className="grid gap-4 sm:grid-cols-3">
            <FormField id="session_minutes" label="Session length (min)" error={errors.session_minutes?.message}>
              <Input id="session_minutes" type="number" min={15} max={240} step={5} {...register("session_minutes")} />
            </FormField>
            <FormField id="preferred_training_time" label="Preferred time">
              <select id="preferred_training_time" className={selectClass} {...register("preferred_training_time")}>
                {options(TRAINING_TIMES).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="training_location" label="Where you train">
              <select id="training_location" className={selectClass} {...register("training_location")}>
                {options(TRAINING_LOCATIONS).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField id="equipment" label="Equipment available" error={errors.equipment?.message} hint="e.g. dumbbells up to 20 kg, pull-up bar, full gym">
            <Input id="equipment" {...register("equipment")} />
          </FormField>
          <FormField id="training_preferences" label="Training preferences" error={errors.training_preferences?.message} hint="Sports you enjoy, exercises you like or dislike.">
            <Textarea id="training_preferences" rows={2} {...register("training_preferences")} />
          </FormField>
        </section>
      )}

      {visible(2) && (
        <section className="space-y-5">
          {!stepped && <h2 className="text-lg font-semibold">Nutrition & health</h2>}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="dietary_preference" label="Diet">
              <select id="dietary_preference" className={selectClass} {...register("dietary_preference")}>
                {options(DIETARY_PREFERENCES).map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="meals_per_day" label="Meals per day" error={errors.meals_per_day?.message}>
              <Input id="meals_per_day" type="number" min={2} max={6} {...register("meals_per_day")} />
            </FormField>
          </div>
          <FormField id="dietary_restrictions" label="Allergies & foods to avoid" error={errors.dietary_restrictions?.message}>
            <Textarea id="dietary_restrictions" rows={2} placeholder="e.g. peanuts, lactose intolerant" {...register("dietary_restrictions")} />
          </FormField>
          <FormField
            id="health_conditions"
            label="Health conditions or injuries"
            error={errors.health_conditions?.message}
            hint={
              <span className="inline-flex items-center gap-1.5">
                <Lock className="size-3" /> Private: only you, your coach and TrainiFy admins can see this. Anything listed here means a trainer must
                review AI programs before you follow them.
              </span>
            }
          >
            <Textarea id="health_conditions" rows={3} placeholder="Leave empty if none" {...register("health_conditions")} />
          </FormField>
        </section>
      )}

      <div className="flex items-center justify-between gap-3 border-t pt-5">
        {stepped && step > 0 ? (
          <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>
            <ArrowLeft /> Back
          </Button>
        ) : (
          <span />
        )}
        {stepped && step < STEPS.length - 1 ? (
          <Button
            type="button"
            onClick={async () => {
              if (await trigger(STEPS[step].fields)) setStep(step + 1);
            }}
          >
            Continue <ArrowRight />
          </Button>
        ) : (
          <Button type="submit" loading={save.isPending}>
            {stepped ? "Finish" : "Save fitness profile"}
          </Button>
        )}
      </div>
    </form>
  );
}
