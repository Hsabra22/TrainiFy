"use client";

import Link from "next/link";
import { ArrowRight, Banknote, ClipboardList, Dumbbell, HeartHandshake, UserCheck, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionTitle } from "@/components/shared/PageHeader";
import { ErrorState, PageSkeleton } from "@/components/shared/States";
import { StatCard } from "@/components/shared/StatCard";
import { LabelledBars, SimpleBarChart } from "@/components/shared/Charts";
import { useGetAdminStats } from "@/hooks/queries/admin/useGetAdminStats";
import { GOALS, ORDER_STATUSES } from "@/lib/constants";
import { formatMoney } from "@/lib/format";

export function AdminDashboard() {
  const stats = useGetAdminStats();
  if (stats.isLoading) return <PageSkeleton />;
  if (stats.isError || !stats.data) return <ErrorState error={stats.error} onRetry={() => stats.refetch()} />;
  const s = stats.data;
  const months = s.ordersByMonth.map((m) => ({
    ...m,
    label: new Intl.DateTimeFormat("en", { month: "short" }).format(new Date(`${m.month}-01T00:00:00`)),
  }));

  return (
    <div className="space-y-6">
      <PageHeader title="Platform overview" description="Customers, trainers, orders and programs at a glance." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={UsersRound} label="Customers" value={s.customers} />
        <StatCard icon={UserCheck} tone="success" label="Approved trainers" value={s.trainers} hint={s.pendingTrainers ? `${s.pendingTrainers} awaiting approval` : undefined} />
        <StatCard icon={HeartHandshake} tone="info" label="Active coaching" value={s.activeCoaching} hint={`${s.activePrograms} live programs`} />
        <StatCard
          icon={Banknote}
          tone="warning"
          label="Verified revenue"
          value={s.revenue.length ? s.revenue.map((r) => formatMoney(r.amount, r.currency)).join(" · ") : formatMoney(0)}
        />
      </div>

      {(s.paymentsToVerify > 0 || s.pendingTrainers > 0 || s.programsAwaitingReview > 0 || s.openOrders > 0) && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { n: s.paymentsToVerify, label: "payments to verify", href: "/admin/orders", icon: Banknote },
            { n: s.openOrders, label: "open orders", href: "/admin/orders", icon: ClipboardList },
            { n: s.pendingTrainers, label: "trainers to approve", href: "/admin/trainers", icon: UserCheck },
            { n: s.programsAwaitingReview, label: "programs awaiting review", href: "/admin/programs", icon: Dumbbell },
          ]
            .filter((item) => item.n > 0)
            .map((item) => (
              <Link key={item.label} href={item.href} className="bg-warning-soft text-warning flex items-center gap-3 rounded-2xl p-4 transition-opacity hover:opacity-85">
                <item.icon className="size-5" />
                <span className="text-sm font-semibold">
                  {item.n} {item.label}
                </span>
                <ArrowRight className="ml-auto size-4" />
              </Link>
            ))}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="surface p-5">
          <SectionTitle title="Orders per month" description="Last 6 months" />
          <SimpleBarChart data={months} x="label" y="orders" unit="orders" label="Orders placed per month over the last six months" />
        </section>
        <section className="surface p-5">
          <SectionTitle title="Orders by status" />
          <LabelledBars
            items={Object.entries(ORDER_STATUSES).map(([status, label]) => ({
              label,
              value: s.ordersByStatus.find((o) => o.status === status)?.count ?? 0,
            }))}
          />
        </section>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="surface p-5">
          <SectionTitle title="Customer goals" />
          <LabelledBars
            items={Object.entries(GOALS).map(([goal, label]) => ({ label, value: s.goals.find((g) => g.goal === goal)?.count ?? 0 }))}
          />
        </section>
        <section className="surface flex flex-col justify-between gap-4 p-5">
          <SectionTitle title="Quick actions" />
          <div className="grid gap-2 sm:grid-cols-2">
            <Button variant="outline" asChild>
              <Link href="/admin/trainers/new">Add a trainer</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/admin/orders">Verify payments</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/admin/catalog">Edit packages</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/admin/customers">Browse customers</Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
