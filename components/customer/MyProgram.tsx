"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarDays, History, Sparkles, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Notice } from "@/components/shared/AiDisclaimer";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ProgramCalendar } from "@/components/program/ProgramCalendar";
import { AiFeedbackPanel } from "@/components/program/AiFeedbackPanel";
import { useUser } from "@/hooks/queries/auth/useUser";
import { useGetActiveProgram, useGetPrograms, useGetProgram } from "@/hooks/queries/program/useGetPrograms";
import { useGetCompletions } from "@/hooks/queries/progress/useGetProgress";
import { formatDate } from "@/lib/format";
import type { ProgramTree } from "@/types/program.types";

function ProgramView({ program, customerId, live }: { program: ProgramTree; customerId: string; live: boolean }) {
  const { data: logs = [] } = useGetCompletions(program.id);
  // links from Messages open the AI tab directly (?tab=ai)
  const initialTab = useSearchParams().get("tab") === "ai" ? "ai" : "calendar";
  return (
    <Tabs defaultValue={initialTab}>
      <TabsList>
        <TabsTrigger value="calendar">
          <CalendarDays /> Calendar
        </TabsTrigger>
        <TabsTrigger value="ai">
          <Sparkles /> AI feedback
        </TabsTrigger>
      </TabsList>
      <TabsContent value="calendar">
        <ProgramCalendar
          program={program}
          completion={{ logs, customerId, programId: program.id, editable: live }}
          dayHref={(day) => `/program/day/${day.id}`}
        />
      </TabsContent>
      <TabsContent value="ai">
        <AiFeedbackPanel programId={program.id} audience="customer" />
      </TabsContent>
    </Tabs>
  );
}

function ProgramMeta({ program }: { program: ProgramTree }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <StatusBadge kind="program" status={program.status} />
      <Badge variant="outline">v{program.version}</Badge>
      <span className="text-muted-foreground">
        {formatDate(program.start_date)} – {formatDate(program.end_date)}
        {program.trainer ? ` · Coach ${program.trainer.full_name}` : program.source === "ai" ? " · AI generated" : ""}
      </span>
    </div>
  );
}

/** Customer: the live program calendar. */
export function MyProgram() {
  const { data: me } = useUser();
  const active = useGetActiveProgram();
  const pending = useGetPrograms({ customerId: me?.id, status: ["pending_review"] }, Boolean(me));

  if (active.isLoading) return <PageSkeleton />;
  if (active.isError) return <ErrorState error={active.error} onRetry={() => active.refetch()} />;

  const program = active.data;
  const awaiting = pending.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title={program?.title ?? "My program"}
        description={program ? <ProgramMeta program={program} /> : "Your monthly training and nutrition calendar."}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/program/history">
                <History /> History
              </Link>
            </Button>
            <Button asChild>
              <Link href="/program/generate">
                <Sparkles /> New AI program
              </Link>
            </Button>
          </>
        }
      />
      {awaiting.map((p) => (
        <Notice key={p.id} tone="warning" title={`“${p.title}” is awaiting review`}>
          {p.review_reason ?? "A trainer will review it before it becomes active."}
        </Notice>
      ))}
      {program?.summary && <p className="text-muted-foreground max-w-3xl">{program.summary}</p>}
      {program && me ? (
        <ProgramView program={program} customerId={me.id} live />
      ) : (
        <EmptyState
          icon={CalendarDays}
          title="No active program yet"
          description="Generate a personalised AI program in under a minute, or order one built by a real trainer."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild>
                <Link href="/program/generate">
                  <Sparkles /> Generate with AI
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href="/coaches">
                  <Users /> Find a coach
                </Link>
              </Button>
            </div>
          }
        />
      )}
    </div>
  );
}

/** Customer: read-only view of a past program version. */
export function PastProgram({ programId }: { programId: string }) {
  const { data: me } = useUser();
  const program = useGetProgram(programId);
  if (program.isLoading || !me) return <PageSkeleton />;
  if (program.isError || !program.data)
    return <ErrorState error={program.error ?? "This program isn't available. Programs awaiting review are shown once approved."} />;
  const p = program.data;
  return (
    <div className="space-y-6">
      <PageHeader back={{ href: "/program/history", label: "Program history" }} title={p.title} description={<ProgramMeta program={p} />} />
      <ProgramView program={p} customerId={me.id} live={p.status === "published"} />
    </div>
  );
}
