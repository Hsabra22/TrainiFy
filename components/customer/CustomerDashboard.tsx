"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, CalendarDays, ClipboardCheck, Dumbbell, Flame, MessageCircle, Moon, Receipt, Sparkles, Users, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Notice } from "@/components/shared/AiDisclaimer";
import { PageSkeleton } from "@/components/shared/States";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { DayTypeBadge } from "@/components/program/DayDetail";
import { useUser } from "@/hooks/queries/auth/useUser";
import { useGetActiveProgram, useGetPrograms } from "@/hooks/queries/program/useGetPrograms";
import { useGetCompletions } from "@/hooks/queries/progress/useGetProgress";
import { useGetMyCoach } from "@/hooks/queries/trainer/useGetTrainers";
import { useGetOrders } from "@/hooks/queries/order/useGetOrders";
import { daysBetween, formatDate, formatTime, orderRef, todayKey } from "@/lib/format";
import { dayTotals } from "@/lib/program/calendar";
import { computeAdherence, dayCompletion } from "@/lib/program/stats";
import { cn } from "@/lib/utils";

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

export function CustomerDashboard() {
  const { data: me } = useUser();
  const program = useGetActiveProgram();
  const { data: logs = [] } = useGetCompletions(program.data?.id);
  const { data: coach } = useGetMyCoach();
  const { data: orders = [] } = useGetOrders();
  const pending = useGetPrograms({ customerId: me?.id, status: ["pending_review"] }, Boolean(me));

  const today = todayKey();
  const p = program.data;
  const todayDay = p?.days.find((d) => d.date === today) ?? null;
  const done = useMemo(() => new Set(logs.map((l) => l.workout_id ?? l.meal_id)), [logs]);
  const adherence = useMemo(() => (p ? computeAdherence(p.days, logs) : null), [p, logs]);
  const thisWeek = p?.days.filter((d) => d.week_number === (todayDay?.week_number ?? 1)) ?? [];
  const openOrder = orders.find((o) => ["pending_payment", "awaiting_trainer"].includes(o.status));

  if (!me || program.isLoading) return <PageSkeleton />;

  // The calendar days are the source of truth for where we are in the program.
  const firstDate = p?.days[0]?.date ?? p?.start_date ?? today;
  const lastDate = p?.days[p.days.length - 1]?.date ?? p?.end_date ?? today;
  const totalDays = p ? p.days.length || p.weeks_count * 7 : 0;
  const notStarted = Boolean(p) && today < firstDate;
  const daysLeft = !p ? 0 : notStarted ? totalDays : Math.min(totalDays, Math.max(0, daysBetween(today, lastDate) + 1));

  return (
    <div className="space-y-6">
      <div className="hero-gradient flex flex-col gap-5 rounded-3xl p-6 text-white sm:p-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-mint text-sm font-semibold">{formatDate(today, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
            {greeting()}, {me.fullName.split(" ")[0] || "there"} 👋
          </h1>
          <p className="mt-1 text-white/75">
            {p
              ? todayDay
                ? `Week ${todayDay.week_number} of ${p.weeks_count} · ${todayDay.title || "Rest day"}`
                : notStarted
                  ? `“${p.title}” starts ${formatDate(firstDate, { weekday: "long", day: "numeric", month: "long" })}`
                  : "Your program has ended — time to renew."
              : "Let's get your first program set up."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {p ? (
            <Button asChild className="bg-mint text-deep hover:bg-white">
              <Link href={todayDay ? `/program/day/${todayDay.id}` : "/program"}>
                Open today <ArrowRight />
              </Link>
            </Button>
          ) : (
            <Button asChild className="bg-mint text-deep hover:bg-white">
              <Link href="/program/generate">
                <Sparkles /> Generate my program
              </Link>
            </Button>
          )}
        </div>
      </div>

      {(pending.data ?? []).map((item) => (
        <Notice key={item.id} tone="warning" title={`“${item.title}” is awaiting trainer review`}>
          {item.review_reason}
        </Notice>
      ))}
      {openOrder && (
        <Notice tone="info" title={`Order ${orderRef(openOrder.order_number)} · ${openOrder.service_name}`}>
          <span className="flex flex-wrap items-center gap-2">
            <StatusBadge kind="payment" status={openOrder.payment_status} />
            <StatusBadge kind="order" status={openOrder.status} />
            <Link href={`/orders/${openOrder.id}`} className="font-semibold underline">
              View order
            </Link>
          </span>
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Dumbbell} label="Workouts completed" value={adherence ? `${adherence.workoutRate}%` : "—"} hint={adherence ? `${adherence.completedWorkouts}/${adherence.plannedWorkouts} so far` : undefined} />
        <StatCard icon={Utensils} tone="info" label="Meals followed" value={adherence ? `${adherence.mealRate}%` : "—"} hint={adherence ? `${adherence.completedMeals}/${adherence.plannedMeals} so far` : undefined} />
        <StatCard
          icon={CalendarDays}
          tone="success"
          label={notStarted ? "Starts in" : "Days remaining"}
          value={!p ? "—" : notStarted ? `${daysBetween(today, firstDate)} day${daysBetween(today, firstDate) === 1 ? "" : "s"}` : daysLeft}
          hint={p ? (notStarted ? `${totalDays}-day program` : `of ${totalDays} in this program`) : undefined}
        />
        <StatCard icon={Flame} tone="warning" label="Today's target" value={todayDay?.target_calories ? `${todayDay.target_calories} kcal` : "—"} hint={todayDay ? `${dayTotals(todayDay).calories} kcal planned` : undefined} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Today</h2>
            {todayDay && <DayTypeBadge type={todayDay.day_type} />}
          </div>
          {!todayDay ? (
            <div className="text-muted-foreground py-8 text-center text-sm">
              {notStarted && p?.days[0] ? (
                <>
                  Your program starts {formatDate(firstDate, { weekday: "long", day: "numeric", month: "short" })}.{" "}
                  <Link href={`/program/day/${p.days[0].id}`} className="text-primary font-semibold">
                    Preview day 1
                  </Link>
                </>
              ) : (
                "Nothing scheduled today."
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {todayDay.workouts.length === 0 && (
                <p className="text-muted-foreground flex items-center gap-2 text-sm">
                  <Moon className="size-4" /> Rest day — recover well.
                </p>
              )}
              {[...todayDay.workouts.map((w) => ({ id: w.id, name: w.name, time: w.start_time, kind: "workout" as const, extra: `${w.exercises.length} exercises` })),
                ...todayDay.meals.map((m) => ({ id: m.id, name: m.name, time: m.meal_time, kind: "meal" as const, extra: `${m.calories ?? 0} kcal` }))]
                .sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"))
                .map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <span className={cn("inline-flex size-9 items-center justify-center rounded-xl", done.has(item.id) ? "bg-success-soft text-success" : "bg-accent text-primary")}>
                      {item.kind === "workout" ? <Dumbbell className="size-4" /> : <Utensils className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("truncate text-sm font-semibold", done.has(item.id) && "text-muted-foreground line-through")}>{item.name}</p>
                      <p className="text-muted-foreground text-xs">
                        {item.time ? formatTime(item.time) : "Any time"} · {item.extra}
                      </p>
                    </div>
                  </div>
                ))}
              <Button variant="soft" className="mt-2 w-full" asChild>
                <Link href={`/program/day/${todayDay.id}`}>Open today&apos;s plan</Link>
              </Button>
            </div>
          )}
        </section>

        <div className="space-y-6">
          <section className="surface p-5">
            <h2 className="mb-4 font-semibold">This week</h2>
            {thisWeek.length ? (
              <div className="grid grid-cols-7 gap-1.5">
                {thisWeek.map((d) => {
                  const value = dayCompletion(d, done);
                  return (
                    <Link key={d.id} href={`/program/day/${d.id}`} className={cn("flex flex-col items-center gap-1 rounded-xl p-1.5 text-center", d.date === today ? "bg-accent" : "hover:bg-muted")}>
                      <span className="text-muted-foreground text-[0.65rem] font-semibold uppercase">{formatDate(d.date, { weekday: "narrow" })}</span>
                      <span className="text-sm font-bold">{formatDate(d.date, { day: "numeric" })}</span>
                      <span className={cn("size-1.5 rounded-full", d.day_type === "training" ? "bg-primary" : "bg-muted-foreground/40")} />
                      <span className="text-muted-foreground text-[0.6rem] tabular-nums">{value === null || d.date > today ? "" : `${Math.round(value * 100)}%`}</span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="text-muted-foreground text-sm">No program this week.</p>
            )}
            {adherence && adherence.plannedWorkouts > 0 && (
              <div className="mt-4 space-y-1.5">
                <div className="flex justify-between text-xs">
                  <span className="text-muted-foreground">Overall adherence</span>
                  <span className="font-semibold">{Math.round((adherence.workoutRate + adherence.mealRate) / 2)}%</span>
                </div>
                <Progress value={(adherence.workoutRate + adherence.mealRate) / 2} />
              </div>
            )}
          </section>

          <section className="surface p-5">
            <h2 className="mb-3 font-semibold">Your coach</h2>
            {coach ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <UserAvatar name={coach.trainer.full_name} path={coach.trainer.avatar_path} />
                  <div>
                    <p className="font-semibold">{coach.trainer.full_name}</p>
                    <p className="text-muted-foreground text-xs">Since {formatDate(coach.started_at)}</p>
                  </div>
                </div>
                <Button variant="outline" size="icon" asChild aria-label="Message your coach">
                  <Link href={`/messages?with=${coach.trainer_id}`}>
                    <MessageCircle />
                  </Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-muted-foreground text-sm">Get a real trainer to build, review and progress your program each month.</p>
                <Button variant="outline" className="w-full" asChild>
                  <Link href="/coaches">
                    <Users /> Find a coach
                  </Link>
                </Button>
              </div>
            )}
          </section>

          <div className="grid grid-cols-2 gap-3">
            <Button variant="outline" className="h-auto flex-col gap-1.5 py-4" asChild>
              <Link href="/progress">
                <ClipboardCheck /> Check in
              </Link>
            </Button>
            <Button variant="outline" className="h-auto flex-col gap-1.5 py-4" asChild>
              <Link href="/orders">
                <Receipt /> Orders
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
