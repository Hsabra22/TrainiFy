"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { FormField } from "@/components/shared/FormField";
import { useRenewProgram } from "@/hooks/mutations/program/useRenewProgram";
import { useUpdateProgramDetails } from "@/hooks/mutations/program/useUpdateProgramDetails";
import { useCreateProgram } from "@/hooks/mutations/program/useCreateProgram";
import { useGenerateAiProgram } from "@/hooks/mutations/program/useGenerateAiProgram";
import { useAiCooldown } from "@/hooks/queries/ai/useGetAiCooldown";
import { addDays, formatDate, parseDate, toDateKey, todayKey } from "@/lib/format";
import { useGetNextProgramStart } from "@/hooks/queries/program/useGetPrograms";
import { cn } from "@/lib/utils";
import {
  createProgramSchema,
  programDetailsSchema,
  type CreateProgramInput,
  type Program,
  type ProgramDetailsInput,
  type RenewMode,
} from "@/types/program.types";
import type { z } from "zod";

/** Next Monday (or today if it is Monday). */
export function nextMondayKey() {
  const today = new Date();
  const offset = (8 - today.getDay()) % 7;
  return toDateKey(addDays(today, offset));
}

export function ProgramDetailsDialog({ program, trigger }: { program: Program; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  const update = useUpdateProgramDetails();
  const form = useForm<ProgramDetailsInput, unknown, z.output<typeof programDetailsSchema>>({
    resolver: zodResolver(programDetailsSchema),
    values: { title: program.title, summary: program.summary ?? "", start_date: program.start_date },
  });
  const { errors } = form.formState;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Program details</DialogTitle>
          <DialogDescription>Changing the start date moves every day of the program.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) =>
            update.mutate({ programId: program.id, input: values }, { onSuccess: () => setOpen(false) }),
          )}
        >
          <FormField id="title" label="Title" error={errors.title?.message}>
            <Input id="title" {...form.register("title")} />
          </FormField>
          <FormField id="summary" label="Summary" error={errors.summary?.message}>
            <Textarea id="summary" rows={4} {...form.register("summary")} />
          </FormField>
          <FormField id="start_date" label="Start date" error={errors.start_date?.message}>
            <Input id="start_date" type="date" {...form.register("start_date")} />
          </FormField>
          <DialogFooter>
            <Button type="submit" loading={update.isPending}>
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const RENEW_MODES: { value: RenewMode; title: string; text: string }[] = [
  { value: "same", title: "Same program again", text: "Copy every week and publish it immediately for the next month." },
  { value: "duplicate", title: "Copy and adjust", text: "Copy every week into a draft you can progress before publishing." },
  { value: "blank", title: "Start fresh", text: "Create an empty draft for a brand-new program." },
];

/** Monthly renewal: creates a new version; this month stays in history unchanged. */
export function RenewProgramDialog({ program, basePath, trigger }: { program: Program; basePath: string; trigger: ReactNode }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<RenewMode>("duplicate");
  const defaultStart = toDateKey(addDays(parseDate(program.end_date), 1));
  const [startDate, setStartDate] = useState(defaultStart < todayKey() ? todayKey() : defaultStart);
  const renew = useRenewProgram();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Renew for next month</DialogTitle>
          <DialogDescription>Creates version {program.version + 1}. The current program and its history are kept.</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2" role="radiogroup" aria-label="Renewal mode">
          {RENEW_MODES.map((option) => (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={mode === option.value}
              onClick={() => setMode(option.value)}
              className={cn(
                "flex items-start justify-between gap-3 rounded-xl border p-3.5 text-left transition-all",
                mode === option.value ? "border-primary bg-accent" : "hover:border-primary/40",
              )}
            >
              <span>
                <span className="block text-sm font-semibold">{option.title}</span>
                <span className="text-muted-foreground block text-xs">{option.text}</span>
              </span>
              {mode === option.value && <CheckCircle2 className="text-primary size-5 shrink-0" />}
            </button>
          ))}
        </div>
        <FormField id="renew-start" label="Start date">
          <Input id="renew-start" type="date" value={startDate} min={todayKey()} onChange={(event) => setStartDate(event.target.value)} />
        </FormField>
        <DialogFooter>
          <Button
            loading={renew.isPending}
            onClick={() =>
              renew.mutate(
                { programId: program.id, mode, startDate },
                {
                  onSuccess: (newId) => {
                    setOpen(false);
                    router.push(`${basePath}/${newId}`);
                  },
                },
              )
            }
          >
            Create next month
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Trainer/admin: new empty draft for a client, or an AI-assisted draft. */
export function CreateProgramDialog({
  customerId,
  customerName,
  basePath,
  trigger,
}: {
  customerId: string;
  customerName: string;
  basePath: string;
  trigger: ReactNode;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const create = useCreateProgram();
  const generate = useGenerateAiProgram();
  const cooldown = useAiCooldown("generate_program");
  const nextStart = useGetNextProgramStart(open ? customerId : undefined);
  const form = useForm<CreateProgramInput, unknown, z.output<typeof createProgramSchema>>({
    resolver: zodResolver(createProgramSchema),
    defaultValues: { title: `${customerName.split(" ")[0]}'s monthly program`, summary: "", start_date: nextMondayKey(), weeks: 4 },
  });
  const { errors } = form.formState;
  const chosenStart = useWatch({ control: form.control, name: "start_date" });
  const busy = create.isPending || generate.isPending;

  const go = (programId: string) => {
    setOpen(false);
    router.push(`${basePath}/${programId}`);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New program for {customerName}</DialogTitle>
          {nextStart.data && nextStart.data > chosenStart && (
            <button
              type="button"
              className="bg-warning-soft text-warning rounded-xl px-3 py-2 text-left text-xs font-medium"
              onClick={() => form.setValue("start_date", nextStart.data!, { shouldValidate: true })}
            >
              {customerName.split(" ")[0]} already has a program until {formatDate(toDateKey(addDays(parseDate(nextStart.data), -1)))}. One program per period —
              click to start this one on {formatDate(nextStart.data)}.
            </button>
          )}
          <DialogDescription>Start from an empty calendar or let AI draft it for you to review and edit.</DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={form.handleSubmit((values) =>
            create.mutate(
              { customerId, title: values.title, startDate: values.start_date, weeks: values.weeks },
              { onSuccess: go },
            ),
          )}
        >
          <FormField id="np-title" label="Title" error={errors.title?.message}>
            <Input id="np-title" {...form.register("title")} />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="np-start" label="Start date" error={errors.start_date?.message}>
              <Input id="np-start" type="date" {...form.register("start_date")} />
            </FormField>
            <FormField id="np-weeks" label="Weeks" error={errors.weeks?.message}>
              <Input id="np-weeks" type="number" min={1} max={12} {...form.register("weeks")} />
            </FormField>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="soft"
              loading={generate.isPending}
              disabled={busy || !cooldown.ready}
              title={cooldown.label ?? "One AI draft per hour"}
              onClick={form.handleSubmit((values) =>
                generate.mutate({ startDate: values.start_date, customerId }, { onSuccess: (result) => go(result.programId) }),
              )}
            >
              {generate.isPending ? "AI is drafting…" : cooldown.ready ? "Draft 4 weeks with AI" : `AI again in ${cooldown.minutes} min`}
            </Button>
            <Button type="submit" loading={create.isPending} disabled={busy}>
              Create empty draft
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
