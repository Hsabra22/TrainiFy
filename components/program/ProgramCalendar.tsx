"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Dumbbell, Moon, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/shared/Segmented";
import { addDays, formatDate, formatTime, todayKey, toDateKey } from "@/lib/format";
import { buildMonthGrid, buildWeek, dayTotals, indexDays, initialAnchor } from "@/lib/program/calendar";
import { dayCompletion } from "@/lib/program/stats";
import { cn } from "@/lib/utils";
import { useUiStore, type CalendarView } from "@/stores/ui.store";
import type { ProgramDay, ProgramTree } from "@/types/program.types";
import { DayDetail, type CompletionContext } from "./DayDetail";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function typeStyles(type: string) {
  if (type === "training") return "bg-primary";
  if (type === "active_recovery") return "bg-info";
  return "bg-muted-foreground/40";
}

function CompletionRing({ value }: { value: number | null }) {
  if (value === null) return null;
  const pct = Math.round(value * 100);
  return (
    <span
      className={cn("text-[0.65rem] font-bold tabular-nums", pct === 100 ? "text-success" : pct > 0 ? "text-primary" : "text-muted-foreground")}
      title={`${pct}% completed`}
    >
      {pct}%
    </span>
  );
}

interface DayTarget {
  dayHref?: (day: ProgramDay) => string;
  onSelectDay?: (day: ProgramDay) => void;
}

function DayLink({ day, className, children, dayHref, onSelectDay }: DayTarget & { day: ProgramDay; className?: string; children: React.ReactNode }) {
  if (onSelectDay)
    return (
      <button type="button" onClick={() => onSelectDay(day)} className={cn("text-left", className)}>
        {children}
      </button>
    );
  if (dayHref)
    return (
      <Link href={dayHref(day)} className={className}>
        {children}
      </Link>
    );
  return <div className={className}>{children}</div>;
}

/**
 * Month / week / day calendar of a program. `dayHref` turns days into links
 * (customer); `onSelectDay` makes them buttons (trainer builder preview).
 */
export function ProgramCalendar({
  program,
  completion,
  dayHref,
  onSelectDay,
}: {
  program: ProgramTree;
  completion?: CompletionContext;
  dayHref?: (day: ProgramDay) => string;
  onSelectDay?: (day: ProgramDay) => void;
}) {
  const view = useUiStore((state) => state.calendarView);
  const setView = useUiStore((state) => state.setCalendarView);
  const [anchor, setAnchor] = useState(() => initialAnchor(program));
  const done = useMemo(() => new Set((completion?.logs ?? []).map((log) => log.workout_id ?? log.meal_id)), [completion?.logs]);
  const byDate = useMemo(() => indexDays(program.days), [program.days]);
  const today = todayKey();

  const move = (direction: 1 | -1) => {
    const next = new Date(anchor);
    if (view === "month") next.setMonth(next.getMonth() + direction, 1);
    else next.setDate(next.getDate() + direction * (view === "week" ? 7 : 1));
    setAnchor(next);
  };

  const label =
    view === "month"
      ? formatDate(toDateKey(anchor), { month: "long", year: "numeric" })
      : view === "week"
        ? `${formatDate(toDateKey(addDays(anchor, -((anchor.getDay() + 6) % 7))), { day: "numeric", month: "short" })} – ${formatDate(
            toDateKey(addDays(anchor, 6 - ((anchor.getDay() + 6) % 7))),
            { day: "numeric", month: "short", year: "numeric" },
          )}`
        : formatDate(toDateKey(anchor), { weekday: "long", day: "numeric", month: "long" });

  const selectedDay = byDate.get(toDateKey(anchor)) ?? null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon-sm" onClick={() => move(-1)} aria-label="Previous">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => move(1)} aria-label="Next">
            <ChevronRight />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setAnchor(initialAnchor(program))}>
            Today
          </Button>
          <h2 className="ml-1 text-lg font-semibold">{label}</h2>
        </div>
        <Segmented<CalendarView>
          ariaLabel="Calendar view"
          value={view}
          onChange={setView}
          options={[
            { value: "month", label: "Month" },
            { value: "week", label: "Week" },
            { value: "day", label: "Day" },
          ]}
        />
      </div>

      {view === "month" && (
        <div className="surface overflow-hidden">
          <div className="bg-muted/50 grid grid-cols-7 border-b">
            {WEEKDAYS.map((weekday) => (
              <div key={weekday} className="text-muted-foreground px-2 py-2.5 text-center text-xs font-semibold uppercase">
                {weekday}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {buildMonthGrid(anchor, program.days).map((cell) => {
              const isToday = cell.key === today;
              const content = (
                <div className="flex h-full flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                        isToday && "bg-primary text-primary-foreground",
                        !cell.inMonth && "text-muted-foreground/50",
                      )}
                    >
                      {cell.date.getDate()}
                    </span>
                    {cell.day && completion && <CompletionRing value={dayCompletion(cell.day, done)} />}
                  </div>
                  {cell.day && (
                    <>
                      <span className="flex items-center gap-1.5">
                        <span className={cn("size-1.5 shrink-0 rounded-full", typeStyles(cell.day.day_type))} />
                        <span className="hidden truncate text-xs font-semibold sm:block">{cell.day.title || "Rest day"}</span>
                      </span>
                      <span className="text-muted-foreground hidden text-[0.7rem] md:block">
                        {cell.day.workouts.length > 0 ? `${cell.day.workouts.length} workout${cell.day.workouts.length > 1 ? "s" : ""} · ` : ""}
                        {cell.day.target_calories ? `${cell.day.target_calories} kcal` : ""}
                      </span>
                    </>
                  )}
                </div>
              );
              const base = cn(
                "min-h-[4.5rem] border-r border-b p-1.5 sm:min-h-24 sm:p-2 [&:nth-child(7n)]:border-r-0",
                !cell.inMonth && "bg-muted/30",
              );
              return cell.day ? (
                <DayLink key={cell.key} day={cell.day} dayHref={dayHref} onSelectDay={onSelectDay} className={cn(base, "hover:bg-accent/60 block transition-colors")}>
                  {content}
                </DayLink>
              ) : (
                <div key={cell.key} className={base}>
                  {content}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {view === "week" && (
        <div className="grid gap-3 md:grid-cols-7">
          {buildWeek(anchor, program.days).map((cell) => {
            const day = cell.day;
            const header = (
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-muted-foreground text-xs font-semibold uppercase">{WEEKDAYS[(cell.date.getDay() + 6) % 7]}</p>
                  <p className={cn("text-lg font-bold", cell.key === today && "text-primary")}>{cell.date.getDate()}</p>
                </div>
                {day && completion && <CompletionRing value={dayCompletion(day, done)} />}
              </div>
            );
            if (!day)
              return (
                <div key={cell.key} className="bg-muted/30 rounded-2xl border border-dashed p-3">
                  {header}
                  <p className="text-muted-foreground mt-2 text-xs">Outside this program</p>
                </div>
              );
            const totals = dayTotals(day);
            return (
              <DayLink
                key={cell.key}
                day={day}
                dayHref={dayHref}
                onSelectDay={onSelectDay}
                className={cn("surface hover:border-primary/40 block p-3 transition-colors", cell.key === today && "ring-primary/30 ring-2")}
              >
                {header}
                <p className="mt-2 line-clamp-2 text-sm font-semibold">{day.title || "Rest day"}</p>
                <div className="mt-2 space-y-1.5">
                  {day.workouts.length === 0 ? (
                    <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                      <Moon className="size-3.5" /> Rest
                    </p>
                  ) : (
                    day.workouts.map((workout) => (
                      <p key={workout.id} className="flex items-center gap-1.5 text-xs">
                        <Dumbbell className="text-primary size-3.5 shrink-0" />
                        <span className="truncate">{workout.name}</span>
                        {workout.start_time && <span className="text-muted-foreground ml-auto shrink-0">{formatTime(workout.start_time)}</span>}
                      </p>
                    ))
                  )}
                  <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                    <Utensils className="size-3.5" /> {day.meals.length} meals · {totals.calories} kcal
                  </p>
                </div>
              </DayLink>
            );
          })}
        </div>
      )}

      {view === "day" &&
        (selectedDay ? (
          <DayDetail day={selectedDay} completion={completion} />
        ) : (
          <div className="surface text-muted-foreground p-8 text-center text-sm">
            This date is outside the program ({formatDate(program.start_date)} – {formatDate(program.end_date)}).
          </div>
        ))}

      <div className="text-muted-foreground flex flex-wrap gap-4 text-xs">
        <span className="flex items-center gap-1.5">
          <span className="bg-primary size-2 rounded-full" /> Training
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bg-info size-2 rounded-full" /> Active recovery
        </span>
        <span className="flex items-center gap-1.5">
          <span className="bg-muted-foreground/40 size-2 rounded-full" /> Rest
        </span>
      </div>
    </div>
  );
}
