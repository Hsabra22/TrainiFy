"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Receipt, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/States";
import { Segmented } from "@/components/shared/Segmented";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PersonCell } from "@/components/shared/UserAvatar";
import { useGetOrders } from "@/hooks/queries/order/useGetOrders";
import { formatDate, formatMoney, orderRef } from "@/lib/format";
import type { Role } from "@/lib/constants";
import type { OrderWithParties } from "@/types/order.types";

type Filter = "all" | "action" | "active" | "closed";

function needsAction(order: OrderWithParties, role: Role) {
  if (order.status === "cancelled" || order.status === "completed") return false;
  if (role === "customer") return ["pending", "rejected"].includes(order.payment_status);
  if (role === "trainer") return order.payment_status === "submitted" || (order.assignment_status === "pending" && order.payment_status === "paid");
  return order.payment_status === "submitted" || order.status === "awaiting_trainer" || order.assignment_status === "rejected";
}

/** Orders table for every role; links to the role's order detail page. */
export function OrdersList({ role, basePath }: { role: Role; basePath: string }) {
  const orders = useGetOrders();
  const [filter, setFilter] = useState<Filter>(role === "customer" ? "all" : "action");
  const [search, setSearch] = useState("");

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (orders.data ?? []).filter((o) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "action" && needsAction(o, role)) ||
        (filter === "active" && ["pending_payment", "awaiting_trainer", "active"].includes(o.status)) ||
        (filter === "closed" && ["completed", "cancelled"].includes(o.status));
      const matchesSearch =
        !term ||
        orderRef(o.order_number).toLowerCase().includes(term) ||
        [o.customer?.full_name, o.trainer?.full_name, o.service_name].some((v) => v?.toLowerCase().includes(term));
      return matchesFilter && matchesSearch;
    });
  }, [orders.data, filter, search, role]);

  const actionCount = (orders.data ?? []).filter((o) => needsAction(o, role)).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented<Filter>
          ariaLabel="Filter orders"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "action", label: `Needs action${actionCount ? ` (${actionCount})` : ""}` },
            { value: "active", label: "Open" },
            { value: "closed", label: "Closed" },
            { value: "all", label: "All" },
          ]}
        />
        {role !== "customer" && (
          <div className="relative w-full sm:w-72">
            <Search className="text-muted-foreground absolute top-1/2 left-3.5 size-4 -translate-y-1/2" />
            <Input className="pl-10" placeholder="Search orders…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search orders" />
          </div>
        )}
      </div>

      {orders.isLoading ? (
        <LoadingState />
      ) : orders.isError ? (
        <ErrorState error={orders.error} onRetry={() => orders.refetch()} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={filter === "action" ? "Nothing needs your attention" : "No orders"}
          description={role === "customer" ? "Order a program or monthly coaching from a trainer's profile." : undefined}
        />
      ) : (
        <div className="surface overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>Order</TableHead>
                {role !== "customer" && <TableHead>Customer</TableHead>}
                {role !== "trainer" && <TableHead>Trainer</TableHead>}
                <TableHead>Service</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((o) => (
                <TableRow key={o.id} className="hover:bg-accent/40 relative cursor-pointer">
                  <TableCell>
                    <Link href={`${basePath}/${o.id}`} className="font-semibold after:absolute after:inset-0">
                      {orderRef(o.order_number)}
                    </Link>
                    <p className="text-muted-foreground text-xs">{formatDate(o.created_at)}</p>
                  </TableCell>
                  {role !== "customer" && (
                    <TableCell>
                      <PersonCell name={o.customer?.full_name} path={o.customer?.avatar_path} subtitle={o.customer?.email} />
                    </TableCell>
                  )}
                  {role !== "trainer" && (
                    <TableCell>
                      <PersonCell name={o.trainer?.full_name ?? "Unassigned"} path={o.trainer?.avatar_path} />
                    </TableCell>
                  )}
                  <TableCell className="max-w-48 truncate">{o.service_name}</TableCell>
                  <TableCell>
                    <StatusBadge kind="payment" status={o.payment_status} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge kind="order" status={o.status} />
                  </TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{formatMoney(o.price, o.currency)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
