"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Dumbbell, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/States";
import { Segmented } from "@/components/shared/Segmented";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PersonCell } from "@/components/shared/UserAvatar";
import { useGetPrograms } from "@/hooks/queries/program/useGetPrograms";
import { formatDate } from "@/lib/format";
import type { ProgramFilters } from "@/services/program/program.service";

type Filter = "review" | "live" | "draft" | "history" | "all";
const STATUS_BY_FILTER: Record<Filter, string[] | undefined> = {
  review: ["pending_review"],
  live: ["published"],
  draft: ["draft"],
  history: ["completed", "archived"],
  all: undefined,
};

/** Programs overview for trainers (their clients) and admins (everyone). */
export function ProgramsTable({ basePath, scope }: { basePath: string; scope: ProgramFilters }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const programs = useGetPrograms(scope);

  const rows = useMemo(() => {
    const statuses = STATUS_BY_FILTER[filter];
    const term = search.trim().toLowerCase();
    return (programs.data ?? []).filter(
      (p) =>
        (!statuses || statuses.includes(p.status)) &&
        (!term || [p.title, p.customer?.full_name, p.trainer?.full_name].some((v) => v?.toLowerCase().includes(term))),
    );
  }, [programs.data, filter, search]);
  const reviewCount = (programs.data ?? []).filter((p) => p.status === "pending_review").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented<Filter>
          ariaLabel="Filter programs"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "all", label: "All" },
            { value: "review", label: `To review${reviewCount ? ` (${reviewCount})` : ""}` },
            { value: "live", label: "Live" },
            { value: "draft", label: "Drafts" },
            { value: "history", label: "History" },
          ]}
        />
        <div className="relative w-full sm:w-72">
          <Search className="text-muted-foreground absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
          <Input className="pl-10" placeholder="Search programs…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search programs" />
        </div>
      </div>
      {programs.isLoading ? (
        <LoadingState />
      ) : programs.isError ? (
        <ErrorState error={programs.error} onRetry={() => programs.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState icon={Dumbbell} title="No programs here" description="Create programs from a client's page." />
      ) : (
        <div className="surface overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Program</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Dates</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((p) => (
                <TableRow key={p.id} className="hover:bg-accent/40 relative">
                  <TableCell>
                    <Link href={`${basePath}/${p.id}`} className="font-semibold after:absolute after:inset-0">
                      {p.title}
                    </Link>
                    <div className="mt-1 flex gap-1.5">
                      <Badge variant="outline">v{p.version}</Badge>
                      <Badge variant="muted">{p.source === "ai" ? "AI" : "Trainer"}</Badge>
                    </div>
                  </TableCell>
                  <TableCell>
                    <PersonCell name={p.customer?.full_name} path={p.customer?.avatar_path} subtitle={p.trainer ? `Coach: ${p.trainer.full_name}` : "No coach"} />
                  </TableCell>
                  <TableCell className="text-sm whitespace-nowrap">
                    {formatDate(p.start_date, { day: "numeric", month: "short" })} – {formatDate(p.end_date)}
                  </TableCell>
                  <TableCell>
                    <StatusBadge kind="program" status={p.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
