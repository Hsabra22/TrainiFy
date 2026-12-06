"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { HeartPulse, Search, UsersRound } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/States";
import { PersonCell } from "@/components/shared/UserAvatar";
import { useGetCustomers } from "@/hooks/queries/customer/useGetCustomers";
import { useSetAccountActive } from "@/hooks/mutations/customer/useSetAccountActive";
import { GOALS } from "@/lib/constants";
import { formatDate } from "@/lib/format";

export function CustomersTable() {
  const customers = useGetCustomers();
  const setActive = useSetAccountActive();
  const [search, setSearch] = useState("");
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (customers.data ?? []).filter((c) => !term || [c.full_name, c.email, c.username, c.phone].some((v) => v?.toLowerCase().includes(term)));
  }, [customers.data, search]);

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search className="text-muted-foreground absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
        <Input className="pl-10" placeholder="Search customers…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search customers" />
      </div>
      {customers.isLoading ? (
        <LoadingState />
      ) : customers.isError ? (
        <ErrorState error={customers.error} onRetry={() => customers.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState icon={UsersRound} title="No customers found" />
      ) : (
        <div className="surface overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Customer</TableHead>
                <TableHead>Goal</TableHead>
                <TableHead>Coach</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className="text-right">Active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => (
                <TableRow key={c.user_id}>
                  <TableCell>
                    <Link href={`/admin/customers/${c.user_id}`} className="hover:text-primary block">
                      <PersonCell name={c.full_name} path={c.avatar_path} subtitle={c.email} />
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {c.fitness ? <Badge variant="soft">{GOALS[c.fitness.goal as keyof typeof GOALS]}</Badge> : <Badge variant="muted">Not onboarded</Badge>}
                      {c.fitness?.has_health_flags && (
                        <Badge variant="warning">
                          <HeartPulse /> Health
                        </Badge>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="text-sm">{c.coach?.full_name ?? <span className="text-muted-foreground">—</span>}</TableCell>
                  <TableCell className="text-sm whitespace-nowrap">{formatDate(c.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <Switch
                      checked={c.is_active}
                      disabled={setActive.isPending}
                      onCheckedChange={(active) => setActive.mutate({ userId: c.user_id, active })}
                      aria-label={c.is_active ? `Deactivate ${c.full_name}` : `Reactivate ${c.full_name}`}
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
