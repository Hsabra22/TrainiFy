"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  Archive,
  CalendarDays,
  CheckCircle2,
  Copy,
  Dumbbell,
  Eye,
  History,
  Pencil,
  RefreshCcw,
  Send,
  Sparkles,
  Utensils,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Notice } from "@/components/shared/AiDisclaimer";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { ErrorState, PageSkeleton } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { useGetProgram } from "@/hooks/queries/program/useGetPrograms";
import { useGetCompletions } from "@/hooks/queries/progress/useGetProgress";
import { useCopyProgramWeek } from "@/hooks/mutations/program/useCopyProgramWeek";
import { useSetProgramStatus } from "@/hooks/mutations/program/useSetProgramStatus";
import { useUpdateProgramWeek } from "@/hooks/mutations/program/useUpdateProgramWeek";
import { formatDate, todayKey } from "@/lib/format";
import { dayTotals } from "@/lib/program/calendar";
import { computeAdherence } from "@/lib/program/stats";
import { cn } from "@/lib/utils";
import type { ProgramDay, ProgramTree, ProgramWeek } from "@/types/program.types";
import { AiFeedbackPanel } from "./AiFeedbackPanel";
import { DayEditor } from "./DayEditor";
import { DayDetail, DayTypeBadge } from "./DayDetail";
import { ProgramCalendar } from "./ProgramCalendar";
import { ProgramDetailsDialog, RenewProgramDialog } from "./ProgramDialogs";

const EDITABLE = ["draft", "pending_review", "published"];

function WeekHeader({ program, week, editable }: { program: ProgramTree; week: ProgramWeek; editable: boolean }) {
  const updateWeek = useUpdateProgramWeek();
  const copyWeek = useCopyProgramWeek();
  const [title, setTitle] = useState(week.title ?? "");
  const [notes, setNotes] = useState(week.notes ?? "");
  const [source, setSource] = useState(Math.max(1, week.week_number - 1));
  const dirty = title !== (week.title ?? "") || notes !== (week.notes ?? "");
  const otherWeeks = program.weeks.filter((w) => w.week_number !== week.week_number);

  return (
    <div className="surface space-y-4 p-4">
      <div className="grid gap-3 md:grid-cols-[14rem_1fr_auto]">
        <Input aria-label="Week title" value={title} onChange={(e) => setTitle(e.target.value)} disabled={!editable} placeholder={`Week ${week.week_number}`} />
        <Input aria-label="Week focus / notes" value={notes} onChange={(e) => setNotes(e.target.value)} disabled={!editable} placeholder="Focus for this week, e.g. technique & volume" />
        {editable && (
          <Button
            variant="outline"
            disabled={!dirty}
            loading={updateWeek.isPending}
            onClick={() => updateWeek.mutate({ programId: program.id, week: week.week_number, title, notes })}
          >
            Save week
          </Button>
        )}
      </div>
      {editable && otherWeeks.length > 0 && (
        <div className="bg-accent/60 flex flex-wrap items-center gap-2 rounded-xl p-3">
          <Copy className="text-primary size-4" />
          <span className="text-sm font-semibold">Same as</span>
          <select
            aria-label="Copy from week"
            value={source}
            onChange={(e) => setSource(Number(e.target.value))}
            className="border-input bg-card h-9 rounded-lg border px-2 text-sm"
          >
            {otherWeeks.map((w) => (
              <option key={w.week_number} value={w.week_number}>
                Week {w.week_number}
                {w.week_number === week.week_number - 1 ? " (last week)" : ""}
              </option>
            ))}
          </select>
          <ConfirmDialog
            title={`Copy week ${source} into week ${week.week_number}?`}
            description="Every day of this week is replaced with an independent copy. Editing either week later won't affect the other."
            confirmLabel="Copy week"
            onConfirm={() => copyWeek.mutateAsync({ programId: program.id, fromWeek: source, toWeek: week.week_number })}
            trigger={
              <Button size="sm" loading={copyWeek.isPending}>
                Copy into this week
              </Button>
            }
          />
        </div>
      )}
    </div>
  );
}

function DayCard({ day, onEdit, editable }: { day: ProgramDay; onEdit: () => void; editable: boolean }) {
  const totals = dayTotals(day);
  const isToday = day.date === todayKey();
  return (
    <button
      type="button"
      onClick={onEdit}
      className={cn(
        "surface hover:border-primary/50 group flex flex-col p-4 text-left transition-all hover:-translate-y-0.5",
        isToday && "ring-primary/30 ring-2",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-muted-foreground text-xs font-semibold uppercase">
            Day {day.day_number} · {formatDate(day.date, { weekday: "short", day: "numeric", month: "short" })}
          </p>
          <p className="mt-1 line-clamp-2 font-semibold">{day.title || "Untitled day"}</p>
        </div>
        <DayTypeBadge type={day.day_type} />
      </div>
      <div className="text-muted-foreground mt-3 space-y-1 text-xs">
        <p className="flex items-center gap-1.5">
          <Dumbbell className="size-3.5" /> {day.workouts.length} workouts · {day.workouts.reduce((n, w) => n + w.exercises.length, 0)} exercises
        </p>
        <p className="flex items-center gap-1.5">
          <Utensils className="size-3.5" /> {day.meals.length} meals · {totals.calories} / {day.target_calories ?? "—"} kcal
        </p>
      </div>
      <span className="text-primary mt-3 inline-flex items-center gap-1 text-xs font-semibold opacity-0 transition-opacity group-hover:opacity-100">
        {editable ? (
          <>
            <Pencil className="size-3" /> Edit day
          </>
        ) : (
          <>
            <Eye className="size-3" /> View day
          </>
        )}
      </span>
    </button>
  );
}

/**
 * Trainer/admin workspace for one program: per-week day grid with the day
 * editor, "same as last week" copy, preview calendar, status workflow,
 * monthly renewal and AI review.
 */
export function ProgramBuilder({ programId, basePath, clientBasePath }: { programId: string; basePath: string; clientBasePath: string }) {
  const program = useGetProgram(programId);
  const { data: logs = [] } = useGetCompletions(programId);
  const setStatus = useSetProgramStatus();
  const [editing, setEditing] = useState<ProgramDay | null>(null);
  const [week, setWeek] = useState("1");
  // links from Messages open the AI tab directly (?tab=ai)
  const initialTab = useSearchParams().get("tab") === "ai" ? "ai" : "build";

  const adherence = useMemo(() => (program.data ? computeAdherence(program.data.days, logs) : null), [program.data, logs]);

  if (program.isLoading) return <PageSkeleton />;
  if (program.isError || !program.data) return <ErrorState error={program.error ?? "Program not found."} onRetry={() => program.refetch()} />;

  const p = program.data;
  const editable = EDITABLE.includes(p.status);
  const currentEditing = editing ? (p.days.find((d) => d.id === editing.id) ?? editing) : null;
  const customerName = p.customer?.full_name ?? "Client";

  return (
    <div className="space-y-6">
      <div className="surface p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge kind="program" status={p.status} />
              <Badge variant="outline">v{p.version}</Badge>
              <Badge variant="muted">{p.source === "ai" ? "AI generated" : "Trainer built"}</Badge>
            </div>
            <h1 className="text-2xl font-bold">{p.title}</h1>
            <p className="text-muted-foreground text-sm">
              {formatDate(p.start_date)} – {formatDate(p.end_date)} · {p.weeks_count} weeks
            </p>
            {p.summary && <p className="text-muted-foreground max-w-3xl text-sm">{p.summary}</p>}
            <Link href={`${clientBasePath}/${p.customer_id}`} className="hover:bg-accent mt-1 inline-flex items-center gap-2.5 rounded-xl py-1 pr-3">
              <UserAvatar name={customerName} path={p.customer?.avatar_path} className="size-8" />
              <span className="text-sm font-semibold">{customerName}</span>
            </Link>
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">
            {editable && (
              <ProgramDetailsDialog
                program={p}
                trigger={
                  <Button variant="outline">
                    <Pencil /> Details
                  </Button>
                }
              />
            )}
            {(p.status === "draft" || p.status === "pending_review") && (
              <ConfirmDialog
                title={p.status === "pending_review" ? "Approve and publish?" : "Publish this program?"}
                description={`${customerName} will see it immediately. Their current active program (if any) moves to history.`}
                confirmLabel="Publish"
                onConfirm={() => setStatus.mutateAsync({ programId: p.id, status: "published" })}
                trigger={
                  <Button>
                    <Send /> {p.status === "pending_review" ? "Approve & publish" : "Publish"}
                  </Button>
                }
              />
            )}
            {p.status === "published" && (
              <ConfirmDialog
                title="Mark this program as completed?"
                description="The client keeps read access to it in their history."
                confirmLabel="Mark completed"
                onConfirm={() => setStatus.mutateAsync({ programId: p.id, status: "completed" })}
                trigger={
                  <Button variant="outline">
                    <CheckCircle2 /> Complete
                  </Button>
                }
              />
            )}
            {(p.status === "published" || p.status === "completed") && (
              <RenewProgramDialog
                program={p}
                basePath={basePath}
                trigger={
                  <Button variant="deep">
                    <RefreshCcw /> Renew next month
                  </Button>
                }
              />
            )}
            {p.status !== "archived" && p.status !== "published" && (
              <ConfirmDialog
                title="Archive this program?"
                description="Archived programs are kept for history but can no longer be edited."
                confirmLabel="Archive"
                destructive
                reason={{ label: "Reason" }}
                onConfirm={(note) => setStatus.mutateAsync({ programId: p.id, status: "archived", note })}
                trigger={
                  <Button variant="ghost" className="text-muted-foreground">
                    <Archive /> Archive
                  </Button>
                }
              />
            )}
          </div>
        </div>
        {p.review_reason && p.status === "pending_review" && (
          <Notice tone="warning" title="Review required" className="mt-4">
            {p.review_reason}
          </Notice>
        )}
        {p.status === "published" && (
          <Notice tone="info" className="mt-4">
            This program is live — saved changes are visible to {customerName} right away.
            {adherence && adherence.plannedWorkouts > 0 && (
              <> Adherence so far: {adherence.workoutRate}% of workouts, {adherence.mealRate}% of meals.</>
            )}
          </Notice>
        )}
        {p.previous_program_id && (
          <Link href={`${basePath}/${p.previous_program_id}`} className="text-primary mt-3 inline-flex items-center gap-1.5 text-sm font-semibold">
            <History className="size-4" /> Previous month (v{p.version - 1})
          </Link>
        )}
      </div>

      <Tabs defaultValue={initialTab}>
        <TabsList>
          <TabsTrigger value="build">
            <Pencil /> {editable ? "Build" : "Weeks"}
          </TabsTrigger>
          <TabsTrigger value="preview">
            <CalendarDays /> Preview
          </TabsTrigger>
          <TabsTrigger value="ai">
            <Sparkles /> AI review
          </TabsTrigger>
        </TabsList>

        <TabsContent value="build" className="space-y-4">
          <Tabs value={week} onValueChange={setWeek}>
            <TabsList>
              {p.weeks.map((w) => (
                <TabsTrigger key={w.id} value={String(w.week_number)}>
                  Week {w.week_number}
                </TabsTrigger>
              ))}
            </TabsList>
            {p.weeks.map((w) => (
              <TabsContent key={w.id} value={String(w.week_number)} className="space-y-4">
                <WeekHeader key={`${w.id}-${w.title}-${w.notes}`} program={p} week={w} editable={editable} />
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {p.days
                    .filter((d) => d.week_number === w.week_number)
                    .map((d) => (
                      <DayCard key={d.id} day={d} editable={editable} onEdit={() => setEditing(d)} />
                    ))}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </TabsContent>

        <TabsContent value="preview">
          <ProgramCalendar
            program={p}
            completion={{ logs, customerId: p.customer_id, programId: p.id, editable: false }}
            onSelectDay={setEditing}
          />
        </TabsContent>

        <TabsContent value="ai">
          <AiFeedbackPanel programId={p.id} audience="trainer" />
        </TabsContent>
      </Tabs>

      {editable ? (
        <DayEditor programId={p.id} day={currentEditing} open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)} />
      ) : (
        <Sheet open={Boolean(editing)} onOpenChange={(open) => !open && setEditing(null)}>
          <SheetContent side="right" className="w-full overflow-y-auto p-5 sm:max-w-2xl">
            <SheetTitle className="sr-only">Day details</SheetTitle>
            {currentEditing && <DayDetail day={currentEditing} completion={{ logs, customerId: p.customer_id, programId: p.id, editable: false }} />}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
