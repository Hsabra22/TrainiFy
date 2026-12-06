"use client";

import Link from "next/link";
import { ArrowRight, ClipboardList, Clock, Dumbbell, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/shared/AiDisclaimer";
import { PageHeader, SectionTitle } from "@/components/shared/PageHeader";
import { PageSkeleton, EmptyState } from "@/components/shared/States";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { PersonCell } from "@/components/shared/UserAvatar";
import { useUser } from "@/hooks/queries/auth/useUser";
import { useGetMyClients, useGetMyTrainerProfile } from "@/hooks/queries/trainer/useGetTrainers";
import { useGetOrders } from "@/hooks/queries/order/useGetOrders";
import { useGetPrograms } from "@/hooks/queries/program/useGetPrograms";
import { daysBetween, formatDate, orderRef, todayKey } from "@/lib/format";

export function TrainerDashboard() {
  const { data: me } = useUser();
  const trainer = useGetMyTrainerProfile();
  const { data: clients = [], isLoading: loadingClients } = useGetMyClients();
  const { data: orders = [] } = useGetOrders();
  const programs = useGetPrograms({ trainerId: me?.id }, Boolean(me));

  const today = todayKey();
  const active = clients.filter((c) => c.status === "active");
  const requests = orders.filter((o) => o.assignment_status === "pending" && !["cancelled", "completed"].includes(o.status));
  const toVerify = orders.filter((o) => o.payment_status === "submitted" && o.status !== "cancelled");
  const list = programs.data ?? [];
  const review = list.filter((p) => p.status === "pending_review");
  const renewals = list.filter((p) => p.status === "published" && daysBetween(today, p.end_date) <= 7).sort((a, b) => a.end_date.localeCompare(b.end_date));

  if (!me || loadingClients || programs.isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6">
      <PageHeader title={`Welcome back, ${me.fullName.split(" ")[0] || "coach"}`} description="Here's what needs your attention today." />
      {trainer.data && trainer.data.approval_status !== "approved" && (
        <Notice tone="warning" title="Your trainer account is pending approval">
          You can complete your public profile now. Customers can order from you once an admin approves your account.
        </Notice>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={UsersRound} label="Active clients" value={active.length} />
        <StatCard icon={ClipboardList} tone="warning" label="Open requests" value={requests.length} hint={toVerify.length ? `${toVerify.length} payments to verify` : undefined} />
        <StatCard icon={Dumbbell} tone="info" label="Programs to review" value={review.length} />
        <StatCard icon={Clock} tone="success" label="Renewals due (7 days)" value={renewals.length} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="surface p-5">
          <SectionTitle
            title="Requests & payments"
            actions={
              <Button variant="ghost" size="sm" asChild>
                <Link href="/trainer/orders">
                  All <ArrowRight />
                </Link>
              </Button>
            }
          />
          {[...new Map([...toVerify, ...requests].map((o) => [o.id, o])).values()].length === 0 ? (
            <EmptyState title="All caught up" className="py-8" />
          ) : (
            <ul className="divide-y">
              {[...new Map([...toVerify, ...requests].map((o) => [o.id, o])).values()].slice(0, 6).map((o) => (
                <li key={o.id}>
                  <Link href={`/trainer/orders/${o.id}`} className="hover:bg-accent/40 -mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3">
                    <PersonCell name={o.customer?.full_name} path={o.customer?.avatar_path} subtitle={`${orderRef(o.order_number)} · ${o.service_name}`} />
                    <StatusBadge kind="payment" status={o.payment_status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="surface p-5">
          <SectionTitle title="Needs a program update" description="AI programs to review and months ending soon" />
          {review.length + renewals.length === 0 ? (
            <EmptyState title="Nothing due" className="py-8" />
          ) : (
            <ul className="divide-y">
              {[...review, ...renewals].slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link href={`/trainer/programs/${p.id}`} className="hover:bg-accent/40 -mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-3">
                    <PersonCell name={p.customer?.full_name} path={p.customer?.avatar_path} subtitle={p.title} />
                    {p.status === "pending_review" ? (
                      <StatusBadge kind="program" status={p.status} />
                    ) : (
                      <span className="text-warning text-xs font-semibold">Ends {formatDate(p.end_date, { day: "numeric", month: "short" })}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
