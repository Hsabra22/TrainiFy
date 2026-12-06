"use client";

import { useMemo } from "react";
import { Dumbbell, Scale, Target, Utensils } from "lucide-react";
import { PageHeader, SectionTitle } from "@/components/shared/PageHeader";
import { ErrorState, PageSkeleton } from "@/components/shared/States";
import { StatCard } from "@/components/shared/StatCard";
import { TrendLineChart } from "@/components/shared/Charts";
import { useGetCheckIns, useGetCompletions } from "@/hooks/queries/progress/useGetProgress";
import { useGetActiveProgram } from "@/hooks/queries/program/useGetPrograms";
import { useGetFitnessProfile } from "@/hooks/queries/customer/useGetCustomers";
import { formatDate, formatNumber, todayKey } from "@/lib/format";
import { computeAdherence } from "@/lib/program/stats";
import { CheckInDialog, CheckInList } from "./CheckIns";

/** Progress for one customer. Used by the customer (editable) and their coach/admin (feedback). */
export function ProgressPanel({ customerId, mode }: { customerId: string; mode: "customer" | "coach" }) {
  const program = useGetActiveProgram(customerId);
  const { data: logs = [] } = useGetCompletions(program.data?.id);
  const checkIns = useGetCheckIns(customerId);
  const { data: fitness } = useGetFitnessProfile(customerId);

  const adherence = useMemo(() => (program.data ? computeAdherence(program.data.days, logs) : null), [program.data, logs]);
  const weights = useMemo(
    () =>
      [...(checkIns.data ?? [])]
        .filter((c) => c.weight_kg !== null)
        .reverse()
        .map((c) => ({ date: formatDate(c.created_at, { day: "numeric", month: "short" }), weight: Number(c.weight_kg) })),
    [checkIns.data],
  );

  if (program.isLoading || checkIns.isLoading) return <PageSkeleton />;
  if (checkIns.isError) return <ErrorState error={checkIns.error} onRetry={() => checkIns.refetch()} />;

  const currentWeek = program.data?.days.find((d) => d.date === todayKey())?.week_number ?? null;
  const latestWeight = weights.at(-1)?.weight ?? fitness?.weight_kg ?? null;
  const startWeight = fitness?.weight_kg ?? weights[0]?.weight ?? null;
  const change = latestWeight !== null && startWeight !== null ? latestWeight - startWeight : null;

  return (
    <div className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Dumbbell}
          label="Workouts done"
          value={adherence ? `${adherence.workoutRate}%` : "—"}
          hint={adherence ? `${adherence.completedWorkouts} of ${adherence.plannedWorkouts} so far` : "No active program"}
        />
        <StatCard
          icon={Utensils}
          tone="info"
          label="Meals followed"
          value={adherence ? `${adherence.mealRate}%` : "—"}
          hint={adherence ? `${adherence.completedMeals} of ${adherence.plannedMeals} so far` : "No active program"}
        />
        <StatCard icon={Scale} tone="success" label="Current weight" value={formatNumber(latestWeight, " kg")} hint={weights.length ? `${weights.length} check-ins logged` : "Log a check-in"} />
        <StatCard
          icon={Target}
          tone="warning"
          label="Change since start"
          value={change === null ? "—" : `${change > 0 ? "+" : ""}${formatNumber(change, " kg")}`}
          hint={startWeight !== null ? `Started at ${formatNumber(startWeight, " kg")}` : undefined}
        />
      </div>

      <section className="surface p-5">
        <SectionTitle title="Weight trend" description="From your check-ins" />
        {weights.length >= 2 ? (
          <TrendLineChart data={weights} x="date" y="weight" unit="kg" label="Body weight over time" />
        ) : (
          <p className="text-muted-foreground py-10 text-center text-sm">Log at least two check-ins with your weight to see a trend.</p>
        )}
      </section>

      <section>
        <SectionTitle
          title="Check-ins"
          description={mode === "customer" ? "Weekly updates for you and your coach." : "Reply to keep your client on track."}
          actions={mode === "customer" ? <CheckInDialog customerId={customerId} programId={program.data?.id ?? null} weekNumber={currentWeek} /> : undefined}
        />
        <CheckInList checkIns={checkIns.data ?? []} canGiveFeedback={mode === "coach"} />
      </section>
    </div>
  );
}

export function ProgressView({ customerId }: { customerId: string }) {
  return (
    <div>
      <PageHeader title="Progress" description="Adherence, measurements and weekly check-ins." />
      <ProgressPanel customerId={customerId} mode="customer" />
    </div>
  );
}
