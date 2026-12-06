"use client";

import Link from "next/link";
import { useState } from "react";
import { HeartPulse, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/States";
import { Segmented } from "@/components/shared/Segmented";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { useGetMyClients } from "@/hooks/queries/trainer/useGetTrainers";
import { GOALS } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export function ClientsList() {
  const clients = useGetMyClients();
  const [filter, setFilter] = useState<"active" | "ended">("active");

  if (clients.isLoading) return <LoadingState />;
  if (clients.isError) return <ErrorState error={clients.error} onRetry={() => clients.refetch()} />;
  const rows = (clients.data ?? []).filter((c) => (filter === "active" ? c.status === "active" : c.status !== "active"));

  return (
    <div className="space-y-4">
      <Segmented
        ariaLabel="Client status"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "active", label: `Active (${(clients.data ?? []).filter((c) => c.status === "active").length})` },
          { value: "ended", label: "Past" },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState icon={UsersRound} title={filter === "active" ? "No active clients yet" : "No past clients"} description="Accepted requests appear here." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((c) => (
            <Link key={c.id} href={`/trainer/clients/${c.customer_id}`} className="surface hover:border-primary/40 p-5 transition-all hover:-translate-y-0.5">
              <div className="flex items-center gap-3">
                <UserAvatar name={c.customer.full_name} path={c.customer.avatar_path} className="size-12" />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{c.customer.full_name ?? "Client"}</p>
                  <p className="text-muted-foreground text-xs">
                    {c.status === "active" ? `Coaching since ${formatDate(c.started_at)}` : `Ended ${formatDate(c.ended_at)}`}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {c.customer.fitness && <Badge variant="soft">{GOALS[c.customer.fitness.goal as keyof typeof GOALS]}</Badge>}
                {c.customer.fitness?.has_health_flags && (
                  <Badge variant="warning">
                    <HeartPulse /> Health notes
                  </Badge>
                )}
                {!c.customer.fitness && <Badge variant="muted">No fitness profile</Badge>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
