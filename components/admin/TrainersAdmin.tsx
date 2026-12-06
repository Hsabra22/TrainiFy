"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, ExternalLink, Plus, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { PageHeader } from "@/components/shared/PageHeader";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/States";
import { Segmented } from "@/components/shared/Segmented";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PersonCell } from "@/components/shared/UserAvatar";
import { useGetAllTrainers } from "@/hooks/queries/trainer/useGetTrainers";
import { useGetSpecialties } from "@/hooks/queries/catalog/useGetCatalog";
import { useSetTrainerApproval } from "@/hooks/mutations/trainer/useSetTrainerApproval";
import { useSetAccountActive } from "@/hooks/mutations/customer/useSetAccountActive";

type Filter = "all" | "pending" | "approved" | "rejected";

export function TrainersAdmin() {
  const trainers = useGetAllTrainers();
  const { data: specialties = [] } = useGetSpecialties();
  const approval = useSetTrainerApproval();
  const setActive = useSetAccountActive();
  const [filter, setFilter] = useState<Filter>("all");
  const rows = useMemo(() => (trainers.data ?? []).filter((t) => filter === "all" || t.approval_status === filter), [trainers.data, filter]);
  const pending = (trainers.data ?? []).filter((t) => t.approval_status === "pending").length;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Trainers"
        description="Create, approve and manage coaches."
        actions={
          <Button asChild>
            <Link href="/admin/trainers/new">
              <Plus /> Add trainer
            </Link>
          </Button>
        }
      />
      <Segmented<Filter>
        ariaLabel="Filter trainers"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: "All" },
          { value: "pending", label: `Pending${pending ? ` (${pending})` : ""}` },
          { value: "approved", label: "Approved" },
          { value: "rejected", label: "Rejected" },
        ]}
      />
      {trainers.isLoading ? (
        <LoadingState />
      ) : trainers.isError ? (
        <ErrorState error={trainers.error} onRetry={() => trainers.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState icon={Users} title="No trainers here" />
      ) : (
        <div className="surface overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Trainer</TableHead>
                <TableHead>Specialties</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Approval</TableHead>
                <TableHead className="text-right">Account active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((t) => (
                <TableRow key={t.profile_id}>
                  <TableCell>
                    <PersonCell name={t.profile.full_name} path={t.profile.avatar_path} subtitle={`${t.profile.email ?? ""} · ${t.years_experience ?? 0} yrs`} />
                  </TableCell>
                  <TableCell className="max-w-56 text-sm">
                    {t.specialty_ids.map((id) => specialties.find((s) => s.id === id)?.name).filter(Boolean).join(", ") || "—"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge kind="approval" status={t.approval_status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {t.approval_status !== "approved" && (
                        <Button size="sm" variant="soft" loading={approval.isPending} onClick={() => approval.mutate({ trainerId: t.profile_id, status: "approved" })}>
                          <Check /> Approve
                        </Button>
                      )}
                      {t.approval_status !== "rejected" && (
                        <ConfirmDialog
                          title={`Revoke approval for ${t.profile.full_name}?`}
                          description="They'll stop appearing to customers and can't accept new clients. Existing records are kept."
                          confirmLabel="Reject"
                          destructive
                          onConfirm={() => approval.mutateAsync({ trainerId: t.profile_id, status: "rejected" })}
                          trigger={
                            <Button size="sm" variant="ghost" className="text-destructive">
                              <X /> Reject
                            </Button>
                          }
                        />
                      )}
                      {t.approval_status === "approved" && (
                        <Button size="sm" variant="ghost" asChild>
                          <Link href={`/trainers/${t.profile_id}`} target="_blank" aria-label="View public profile">
                            <ExternalLink />
                          </Link>
                        </Button>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <Switch
                      checked={t.profile.is_active ?? true}
                      disabled={setActive.isPending}
                      onCheckedChange={(active) => setActive.mutate({ userId: t.profile_id, active })}
                      aria-label="Account active"
                    />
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
