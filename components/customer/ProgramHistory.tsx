"use client";

import Link from "next/link";
import { ChevronRight, History } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState, ErrorState, PageSkeleton } from "@/components/shared/States";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { useUser } from "@/hooks/queries/auth/useUser";
import { useGetPrograms } from "@/hooks/queries/program/useGetPrograms";
import { formatDate } from "@/lib/format";

/** Every program version of the customer, newest first (history is never deleted). */
export function ProgramHistory() {
  const { data: me } = useUser();
  const programs = useGetPrograms({ customerId: me?.id }, Boolean(me));

  if (programs.isLoading || !me) return <PageSkeleton />;
  if (programs.isError) return <ErrorState error={programs.error} onRetry={() => programs.refetch()} />;
  const list = [...(programs.data ?? [])].sort((a, b) => b.version - a.version || b.created_at.localeCompare(a.created_at));

  return (
    <div className="space-y-6">
      <PageHeader back={{ href: "/program", label: "My program" }} title="Program history" description="Every month you've trained with TrainiFy." />
      {list.length === 0 ? (
        <EmptyState icon={History} title="No programs yet" description="Your programs will appear here month by month." />
      ) : (
        <ol className="relative space-y-3 border-l-2 border-dashed pl-6">
          {list.map((program) => {
            const viewable = ["published", "completed", "archived"].includes(program.status);
            const body = (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">v{program.version}</Badge>
                    <StatusBadge kind="program" status={program.status} />
                  </div>
                  <p className="mt-1.5 font-semibold">{program.title}</p>
                  <p className="text-muted-foreground text-sm">
                    {formatDate(program.start_date)} – {formatDate(program.end_date)} ·{" "}
                    {program.trainer ? `by ${program.trainer.full_name}` : program.source === "ai" ? "AI generated" : "Trainer built"}
                  </p>
                  {program.status === "pending_review" && program.review_reason && (
                    <p className="text-warning mt-1 text-xs font-medium">{program.review_reason}</p>
                  )}
                </div>
                {viewable && <ChevronRight className="text-muted-foreground size-5" />}
              </div>
            );
            return (
              <li key={program.id} className="relative">
                <span className="bg-primary ring-background absolute top-6 -left-[1.95rem] size-3 rounded-full ring-4" />
                {viewable ? (
                  <Link
                    href={program.status === "published" ? "/program" : `/program/view/${program.id}`}
                    className="surface hover:border-primary/40 block p-4 transition-colors"
                  >
                    {body}
                  </Link>
                ) : (
                  <div className="surface p-4 opacity-90">{body}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
