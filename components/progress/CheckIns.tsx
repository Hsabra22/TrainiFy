"use client";

import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ClipboardCheck, MessageSquareQuote, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/FormField";
import { EmptyState } from "@/components/shared/States";
import { useCreateCheckIn } from "@/hooks/mutations/progress/useCreateCheckIn";
import { useGiveCheckInFeedback } from "@/hooks/mutations/progress/useGiveCheckInFeedback";
import { formatDate, formatDateTime, formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import { checkInSchema, type CheckIn, type CheckInInput, type CheckInValues } from "@/types/progress.types";

const RATINGS = [1, 2, 3, 4, 5];

function RatingInput({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-semibold">{label}</p>
      <div className="flex gap-1.5" role="radiogroup" aria-label={label}>
        {RATINGS.map((r) => (
          <button
            key={r}
            type="button"
            role="radio"
            aria-checked={value === r}
            onClick={() => onChange(r)}
            className={cn(
              "size-9 rounded-lg border text-sm font-semibold transition-colors",
              value === r ? "bg-primary border-primary text-primary-foreground" : "bg-card hover:border-primary/40",
            )}
          >
            {r}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CheckInDialog({ customerId, programId, weekNumber }: { customerId: string; programId: string | null; weekNumber: number | null }) {
  const [open, setOpen] = useState(false);
  const create = useCreateCheckIn();
  const form = useForm<CheckInInput, unknown, CheckInValues>({
    resolver: zodResolver(checkInSchema),
    defaultValues: {
      week_number: weekNumber,
      weight_kg: "",
      body_fat_pct: "",
      waist_cm: "",
      energy_level: 3,
      sleep_quality: 3,
      adherence_rating: 3,
      wins: "",
      challenges: "",
    },
  });
  const { errors } = form.formState;
  const [energy, sleep, adherence] = useWatch({ control: form.control, name: ["energy_level", "sleep_quality", "adherence_rating"] });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> New check-in
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Weekly check-in</DialogTitle>
          <DialogDescription>Measurements are optional. Your coach sees your check-ins and can reply with feedback.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          onSubmit={form.handleSubmit((values) =>
            create.mutate(
              { customerId, programId, values },
              {
                onSuccess: () => {
                  setOpen(false);
                  form.reset();
                },
              },
            ),
          )}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <FormField id="weight_kg" label="Weight (kg)" error={errors.weight_kg?.message}>
              <Input id="weight_kg" type="number" step="0.1" {...form.register("weight_kg")} />
            </FormField>
            <FormField id="body_fat_pct" label="Body fat (%)" error={errors.body_fat_pct?.message}>
              <Input id="body_fat_pct" type="number" step="0.1" {...form.register("body_fat_pct")} />
            </FormField>
            <FormField id="waist_cm" label="Waist (cm)" error={errors.waist_cm?.message}>
              <Input id="waist_cm" type="number" step="0.1" {...form.register("waist_cm")} />
            </FormField>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <RatingInput label="Energy" value={Number(energy)} onChange={(v) => form.setValue("energy_level", v)} />
            <RatingInput label="Sleep" value={Number(sleep)} onChange={(v) => form.setValue("sleep_quality", v)} />
            <RatingInput label="Stuck to plan" value={Number(adherence)} onChange={(v) => form.setValue("adherence_rating", v)} />
          </div>
          <FormField id="wins" label="Wins this week">
            <Textarea id="wins" rows={2} {...form.register("wins")} />
          </FormField>
          <FormField id="challenges" label="Challenges">
            <Textarea id="challenges" rows={2} {...form.register("challenges")} />
          </FormField>
          <DialogFooter>
            <Button type="submit" loading={create.isPending}>
              Save check-in
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function FeedbackForm({ checkIn }: { checkIn: CheckIn }) {
  const [text, setText] = useState(checkIn.trainer_feedback ?? "");
  const give = useGiveCheckInFeedback();
  return (
    <div className="mt-3 space-y-2">
      <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Reply with feedback for your client…" aria-label="Feedback" />
      <Button
        size="sm"
        disabled={text.trim().length < 2}
        loading={give.isPending}
        onClick={() => give.mutate({ checkInId: checkIn.id, customerId: checkIn.customer_id, feedback: text })}
      >
        {checkIn.trainer_feedback ? "Update feedback" : "Send feedback"}
      </Button>
    </div>
  );
}

export function CheckInList({ checkIns, canGiveFeedback }: { checkIns: CheckIn[]; canGiveFeedback: boolean }) {
  if (!checkIns.length)
    return <EmptyState icon={ClipboardCheck} title="No check-ins yet" description="Weekly check-ins track weight, energy, sleep and how the plan is going." />;
  return (
    <div className="space-y-3">
      {checkIns.map((c) => (
        <article key={c.id} className="surface p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold">
              {formatDate(c.created_at, { weekday: "short", day: "numeric", month: "short" })}
              {c.week_number ? <span className="text-muted-foreground font-normal"> · Week {c.week_number}</span> : null}
            </p>
            <div className="text-muted-foreground flex flex-wrap gap-x-4 text-sm">
              {c.weight_kg !== null && <span>{formatNumber(c.weight_kg, " kg")}</span>}
              {c.body_fat_pct !== null && <span>{formatNumber(c.body_fat_pct, "% fat")}</span>}
              {c.waist_cm !== null && <span>{formatNumber(c.waist_cm, " cm waist")}</span>}
            </div>
          </div>
          <div className="text-muted-foreground mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs">
            <span>Energy {c.energy_level ?? "—"}/5</span>
            <span>Sleep {c.sleep_quality ?? "—"}/5</span>
            <span>Adherence {c.adherence_rating ?? "—"}/5</span>
          </div>
          {(c.wins || c.challenges) && (
            <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
              {c.wins && (
                <p>
                  <span className="font-semibold">Wins: </span>
                  {c.wins}
                </p>
              )}
              {c.challenges && (
                <p>
                  <span className="font-semibold">Challenges: </span>
                  {c.challenges}
                </p>
              )}
            </div>
          )}
          {c.trainer_feedback && (
            <div className="bg-accent text-accent-foreground mt-3 flex gap-2 rounded-xl p-3 text-sm">
              <MessageSquareQuote className="mt-0.5 size-4 shrink-0" />
              <div>
                <p>{c.trainer_feedback}</p>
                <p className="mt-1 text-xs opacity-70">Coach feedback · {formatDateTime(c.feedback_at)}</p>
              </div>
            </div>
          )}
          {canGiveFeedback && <FeedbackForm checkIn={c} />}
        </article>
      ))}
    </div>
  );
}
