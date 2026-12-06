"use client";

import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/PageHeader";
import { ErrorState, PageSkeleton } from "@/components/shared/States";
import { DayDetail } from "@/components/program/DayDetail";
import { useUser } from "@/hooks/queries/auth/useUser";
import { useGetProgram, useGetProgramDay } from "@/hooks/queries/program/useGetPrograms";
import { useGetCompletions } from "@/hooks/queries/progress/useGetProgress";

/** Customer: one day of a program with completion tracking and prev/next navigation. */
export function ProgramDayView({ dayId }: { dayId: string }) {
  const { data: me } = useUser();
  const dayQuery = useGetProgramDay(dayId);
  const programId = dayQuery.data?.program.id;
  const tree = useGetProgram(programId ?? "");
  const { data: logs = [] } = useGetCompletions(programId);

  if (dayQuery.isLoading || !me) return <PageSkeleton />;
  if (dayQuery.isError || !dayQuery.data) return <ErrorState error={dayQuery.error ?? "Day not found."} onRetry={() => dayQuery.refetch()} />;

  const { program } = dayQuery.data;
  const day = tree.data?.days.find((d) => d.id === dayId) ?? dayQuery.data.day;
  const days = tree.data?.days ?? [];
  const index = days.findIndex((d) => d.id === dayId);
  const prev = index > 0 ? days[index - 1] : null;
  const next = index >= 0 && index < days.length - 1 ? days[index + 1] : null;
  const backHref = program.status === "published" ? "/program" : `/program/view/${program.id}`;

  return (
    <div className="space-y-5">
      <PageHeader
        back={{ href: backHref, label: program.title }}
        title={day.title || "Day plan"}
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!prev} asChild={Boolean(prev)}>
              {prev ? (
                <Link href={`/program/day/${prev.id}`}>
                  <ChevronLeft /> Previous
                </Link>
              ) : (
                <span>
                  <ChevronLeft /> Previous
                </span>
              )}
            </Button>
            <Button variant="outline" size="sm" disabled={!next} asChild={Boolean(next)}>
              {next ? (
                <Link href={`/program/day/${next.id}`}>
                  Next <ChevronRight />
                </Link>
              ) : (
                <span>
                  Next <ChevronRight />
                </span>
              )}
            </Button>
          </div>
        }
      />
      <DayDetail
        day={day}
        completion={{ logs, customerId: me.id, programId: program.id, editable: program.status === "published" && program.customer_id === me.id }}
      />
    </div>
  );
}
