"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Clock, Dumbbell, Footprints, Moon, PencilLine, Utensils } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MacroBar } from "@/components/shared/Macros";
import { addDays, daysBetween, formatDate, formatTime, todayKey, toDateKey } from "@/lib/format";
import { buildMonthGrid, buildWeek, dayTotals, indexDays, initialAnchor, programWeekStart, type CalendarCell } from "@/lib/program/calendar";
import { computeAdherence, dayCompletion } from "@/lib/program/stats";
import { cn } from "@/lib/utils";
import { useUiStore, type CalendarView } from "@/stores/ui.store";
import type { ProgramDay, ProgramTree } from "@/types/program.types";
import { DayDetail, type CompletionContext } from "./DayDetail";

/** Indexed by Date.getDay(). */
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const KINDS = {
  training: {
    label: "Training",
    icon: Dumbbell,
    dot: "bg-primary",
    text: "text-primary",
    tile: "bg-primary/[0.07] hover:bg-primary/[0.12]",
    band: "from-primary/20 via-primary/5",
  },
  active_recovery: {
    label: "Active recovery",
    icon: Footprints,
    dot: "bg-info",
    text: "text-info",
    tile: "bg-info/[0.07] hover:bg-info/[0.12]",
    band: "from-info/20 via-info/5",
  },
  rest: {
    label: "Rest",
    icon: Moon,
    dot: "bg-muted-foreground/40",
    text: "text-muted-foreground",
    tile: "bg-muted/60 hover:bg-muted",
    band: "from-muted-foreground/15 via-muted-foreground/5",
  },
} as const;

const kindOf = (type: string) => KINDS[type as keyof typeof KINDS] ?? KINDS.rest;

/** 3200 → "3.2k", 950 → "950". */
const compactKcal = (value: number) => (value >= 1000 ? `${(value / 1000).toFixed(1).replace(/.0$/, "")}k` : String(value));

/** Circular progress (0..1) with optional content in the middle. */
function Ring({ value, size = 30, stroke = 2.5, className, children }: { value: number; size?: number; stroke?: number; className?: string; children?: ReactNode }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const complete = value >= 1;
  return (
    <span className={cn("relative inline-flex shrink-0 items-center justify-center", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-foreground/10" />
        {value > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - Math.min(1, value))}
            className={cn("transition-[stroke-dashoffset] duration-700 ease-out", complete ? "stroke-success" : "stroke-primary")}
          />
        )}
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}

interface Targets {
  dayHref?: (day: ProgramDay) => string;
  onSelectDay?: (day: ProgramDay) => void;
}

/* ------------------------------------------------------------------------- */
/* Month tile                                                                 */
/* ------------------------------------------------------------------------- */

function MonthTile({
  cell,
  today,
  selected,
  compact,
  completion,
  onSelect,
  onOpen,
}: {
  cell: CalendarCell;
  today: string;
  selected: boolean;
  /** Row with no program days: keep it short. */
  compact: boolean;
  completion: number | null;
  onSelect: () => void;
  onOpen: () => void;
}) {
  const day = cell.day;
  const kind = day ? kindOf(day.day_type) : null;
  const isToday = cell.key === today;
  const isPast = cell.key < today;
  const missed = Boolean(day) && isPast && completion === 0;
  const Icon = kind?.icon;
  const dateNumber = (
    <span
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-full text-[0.8rem] font-semibold tabular-nums transition-colors",
        isToday ? "bg-primary text-primary-foreground shadow-[0_4px_12px_-2px] shadow-primary/50" : !cell.inMonth ? "text-muted-foreground/60" : "text-foreground",
      )}
    >
      {cell.date.getDate()}
    </span>
  );

  return (
    <button
      type="button"
      data-key={cell.key}
      tabIndex={selected ? 0 : -1}
      aria-pressed={selected}
      aria-current={isToday ? "date" : undefined}
      aria-label={`${formatDate(cell.key, { weekday: "long", day: "numeric", month: "long" })}${day ? `, ${day.title || kind?.label}` : ", outside program"}`}
      onClick={onSelect}
      onDoubleClick={day ? onOpen : undefined}
      className={cn(
        "group relative flex flex-col rounded-2xl p-1.5 text-left outline-none transition-all duration-200 sm:p-2.5",
        compact ? "min-h-10 sm:min-h-12" : "min-h-16 sm:min-h-[7.25rem]",
        "focus-visible:ring-ring/60 focus-visible:ring-2",
        day ? kind?.tile : "bg-transparent hover:bg-muted/40",
        !cell.inMonth && "opacity-40",
        selected && "bg-card ring-primary z-10 shadow-[0_12px_32px_-12px] shadow-primary/40 ring-2 sm:-translate-y-0.5",
      )}
    >
      <span className="flex items-start justify-between gap-1">
        {day && completion !== null && (isPast || isToday) ? (
          <Ring value={completion} size={30}>
            {dateNumber}
          </Ring>
        ) : (
          dateNumber
        )}
        <span className="flex items-center gap-1 pt-1">
          {missed && <span className="bg-destructive/70 size-1.5 rounded-full" title="Nothing logged" />}
          {Icon && <Icon className={cn("hidden size-3.5 sm:block", kind?.text)} />}
          {kind && <span className={cn("size-1.5 rounded-full sm:hidden", kind.dot)} />}
        </span>
      </span>

      {day && (
        <span className="mt-auto hidden min-w-0 sm:block">
          <span className="line-clamp-2 text-[0.72rem] leading-tight font-semibold">{day.title || kind?.label}</span>
          <span className="text-muted-foreground mt-0.5 block truncate text-[0.65rem] tabular-nums">
            {day.workouts.length > 0 && (
              <span className="hidden xl:inline">{day.workouts.reduce((n, w) => n + w.exercises.length, 0)} ex · </span>
            )}
            {day.target_calories ? `${compactKcal(day.target_calories)} kcal` : `${day.meals.length} meals`}
          </span>
        </span>
      )}
      {isToday && <span className="bg-primary absolute inset-x-3 -bottom-px hidden h-0.5 rounded-full sm:block" />}
    </button>
  );
}

/* ------------------------------------------------------------------------- */
/* Agenda panel for the selected date                                         */
/* ------------------------------------------------------------------------- */

function AgendaPanel({
  dateKey,
  day,
  program,
  done,
  completion,
  dayHref,
  onSelectDay,
}: Targets & {
  dateKey: string;
  day: ProgramDay | null;
  program: ProgramTree;
  done: Set<string | null>;
  completion: number | null;
}) {
  const date = formatDate(dateKey, { weekday: "long" });
  const kind = day ? kindOf(day.day_type) : null;

  const header = (
    <div className={cn("relative bg-linear-to-b to-transparent p-5", kind?.band ?? "from-muted via-muted/30")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-muted-foreground text-xs font-semibold tracking-[0.18em] uppercase">{date}</p>
          <p className="mt-1 flex items-baseline gap-2">
            <span className="text-4xl font-bold tracking-tight tabular-nums">{formatDate(dateKey, { day: "2-digit" })}</span>
            <span className="text-muted-foreground text-sm font-medium">{formatDate(dateKey, { month: "long", year: "numeric" })}</span>
          </p>
        </div>
        {day && completion !== null && (
          <Ring value={completion} size={56} stroke={4}>
            <span className="text-xs font-bold tabular-nums">{Math.round(completion * 100)}%</span>
          </Ring>
        )}
      </div>
      {day && kind && (
        <div className="mt-3">
          <p className="text-lg leading-tight font-semibold">{day.title || kind.label}</p>
          <p className={cn("mt-1 inline-flex items-center gap-1.5 text-xs font-semibold", kind.text)}>
            <kind.icon className="size-3.5" /> {kind.label}
            {day.workout_focus && <span className="text-muted-foreground font-medium">· {day.workout_focus}</span>}
            <span className="text-muted-foreground font-medium">· Week {day.week_number}</span>
          </p>
        </div>
      )}
    </div>
  );

  if (!day) {
    return (
      <div className="surface overflow-hidden">
        {header}
        <div className="text-muted-foreground px-5 pb-6 text-sm">
          Outside this program. It runs {formatDate(program.start_date)} – {formatDate(program.end_date)}.
        </div>
      </div>
    );
  }

  const items = [
    ...day.workouts.map((w) => ({
      id: w.id,
      kind: "workout" as const,
      time: w.start_time,
      end: w.end_time,
      name: w.name,
      meta: `${w.exercises.length} exercise${w.exercises.length === 1 ? "" : "s"}`,
    })),
    ...day.meals.map((m) => ({
      id: m.id,
      kind: "meal" as const,
      time: m.meal_time,
      end: null,
      name: m.name,
      meta: `${m.calories ?? 0} kcal${m.protein_g ? ` · ${m.protein_g} g protein` : ""}`,
    })),
  ].sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
  const totals = dayTotals(day);

  return (
    <div className="surface overflow-hidden">
      {header}
      <div className="space-y-5 px-5 pb-5">
        {day.workouts.length === 0 && (
          <p className="text-muted-foreground flex items-center gap-2 text-sm">
            <Moon className="size-4" /> No training today — recover, walk, sleep well.
          </p>
        )}

        {items.length > 0 && (
          <ol className="relative space-y-1">
            <span className="bg-border absolute top-4 bottom-4 left-[5rem] w-px -translate-x-1/2" aria-hidden />
            {items.map((item) => {
              const isDone = done.has(item.id);
              return (
                <li key={item.id} className="relative flex items-center gap-3 py-1.5">
                  <span className="text-muted-foreground w-14 shrink-0 text-right text-[0.7rem] font-medium whitespace-nowrap tabular-nums">
                    {item.time ? formatTime(item.time) : "—"}
                  </span>
                  <span
                    className={cn(
                      "ring-card relative z-10 inline-flex size-6 shrink-0 items-center justify-center rounded-full ring-4",
                      isDone ? "bg-success text-white" : item.kind === "workout" ? "bg-primary text-primary-foreground" : "bg-accent text-accent-foreground",
                    )}
                  >
                    {isDone ? <Check className="size-3.5" /> : item.kind === "workout" ? <Dumbbell className="size-3" /> : <Utensils className="size-3" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-sm font-semibold", isDone && "text-muted-foreground line-through decoration-1")}>{item.name}</span>
                    <span className="text-muted-foreground block truncate text-xs">
                      {item.meta}
                      {item.end && ` · until ${formatTime(item.end)}`}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}

        {day.meals.length > 0 && (
          <div className="bg-muted/50 space-y-3 rounded-2xl p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-muted-foreground text-xs font-semibold tracking-wider uppercase">Nutrition</span>
              <span className="text-sm font-semibold tabular-nums">
                {totals.calories.toLocaleString()}
                {day.target_calories ? <span className="text-muted-foreground font-normal"> / {day.target_calories.toLocaleString()} kcal</span> : " kcal"}
              </span>
            </div>
            <MacroBar protein={totals.protein} carbs={totals.carbs} fats={totals.fats} />
          </div>
        )}

        {day.notes && <p className="border-primary/40 text-muted-foreground border-l-2 pl-3 text-sm italic">{day.notes}</p>}

        {onSelectDay ? (
          <Button className="w-full" onClick={() => onSelectDay(day)}>
            <PencilLine /> Open day
          </Button>
        ) : dayHref ? (
          <Button className="w-full" asChild>
            <Link href={dayHref(day)}>
              Open full day <ArrowRight />
            </Link>
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------------- */
/* Week card                                                                  */
/* ------------------------------------------------------------------------- */

function WeekCard({ cell, today, completion, done, dayHref, onSelectDay }: Targets & { cell: CalendarCell; today: string; completion: number | null; done: Set<string | null> }) {
  const day = cell.day;
  const isToday = cell.key === today;
  const head = (
    <div className="flex items-start justify-between">
      <div>
        <p className="text-muted-foreground text-[0.7rem] font-semibold tracking-[0.16em] uppercase">{WEEKDAYS[cell.date.getDay()]}</p>
        <p className={cn("text-2xl font-bold tracking-tight tabular-nums", isToday && "text-primary")}>{cell.date.getDate()}</p>
      </div>
      {day && completion !== null && cell.key <= today && (
        <Ring value={completion} size={36} stroke={3}>
          <span className="text-[0.6rem] font-bold tabular-nums">{Math.round(completion * 100)}</span>
        </Ring>
      )}
    </div>
  );
  if (!day)
    return (
      <div className="border-border/80 rounded-2xl border border-dashed p-4 opacity-60">
        {head}
        <p className="text-muted-foreground mt-3 text-xs">Outside this program</p>
      </div>
    );

  const kind = kindOf(day.day_type);
  const totals = dayTotals(day);
  const body = (
    <>
      <span className={cn("absolute inset-x-0 top-0 h-1", kind.dot)} />
      {head}
      <p className="mt-2 line-clamp-2 text-sm leading-snug font-semibold sm:mt-3 sm:min-h-[2.5rem]">{day.title || kind.label}</p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 sm:mt-3 sm:block sm:space-y-2">
        {day.workouts.length === 0 ? (
          <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
            <kind.icon className="size-3.5" /> {kind.label}
          </p>
        ) : (
          day.workouts.map((w) => (
            <p key={w.id} className={cn("flex items-center gap-1.5 text-xs", done.has(w.id) && "text-muted-foreground line-through")}>
              {done.has(w.id) ? <Check className="text-success size-3.5 shrink-0" /> : <Dumbbell className="text-primary size-3.5 shrink-0" />}
              <span className="truncate font-medium">{w.name}</span>
            </p>
          ))
        )}
        {day.workouts[0]?.start_time && (
          <p className="text-muted-foreground flex items-center gap-1.5 text-xs tabular-nums">
            <Clock className="size-3.5" /> {formatTime(day.workouts[0].start_time)}
          </p>
        )}
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs tabular-nums">
          <Utensils className="size-3.5 shrink-0" />
          <span className="truncate">
            {compactKcal(totals.calories)} kcal<span className="hidden 2xl:inline"> · {day.meals.length} meals</span>
          </span>
        </p>
      </div>
    </>
  );
  const className = cn(
    "surface relative block overflow-hidden p-4 pt-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_-16px] hover:shadow-primary/40",
    isToday && "ring-primary ring-2",
  );
  if (onSelectDay)
    return (
      <button type="button" className={className} onClick={() => onSelectDay(day)}>
        {body}
      </button>
    );
  if (dayHref)
    return (
      <Link className={className} href={dayHref(day)}>
        {body}
      </Link>
    );
  return <div className={className}>{body}</div>;
}

/* ------------------------------------------------------------------------- */
/* Calendar                                                                   */
/* ------------------------------------------------------------------------- */

/**
 * Month / week / day calendar of a program. `dayHref` turns days into links
 * (customer); `onSelectDay` opens them in place (trainer builder preview).
 */
export function ProgramCalendar({
  program,
  completion,
  dayHref,
  onSelectDay,
}: Targets & {
  program: ProgramTree;
  completion?: CompletionContext;
}) {
  const router = useRouter();
  const view = useUiStore((state) => state.calendarView);
  const setView = useUiStore((state) => state.setCalendarView);
  const [cursor, setCursor] = useState(() => initialAnchor(program));
  const gridRef = useRef<HTMLDivElement>(null);
  const done = useMemo(() => new Set((completion?.logs ?? []).map((log) => log.workout_id ?? log.meal_id)), [completion?.logs]);
  const byDate = useMemo(() => indexDays(program.days), [program.days]);
  const today = todayKey();
  const cursorKey = toDateKey(cursor);
  const selectedDay = byDate.get(cursorKey) ?? null;

  // keep keyboard focus on the selected tile while navigating with arrows
  useEffect(() => {
    const grid = gridRef.current;
    if (!grid || !grid.contains(document.activeElement)) return;
    grid.querySelector<HTMLButtonElement>(`[data-key="${cursorKey}"]`)?.focus();
  }, [cursorKey]);

  const completionOf = (day: ProgramDay | null) => (day && completion ? dayCompletion(day, done) : null);

  const open = (day: ProgramDay | null) => {
    if (!day) return;
    if (onSelectDay) onSelectDay(day);
    else if (dayHref) router.push(dayHref(day));
  };

  const move = (direction: 1 | -1) => {
    const next = new Date(cursor);
    if (view === "month") {
      const target = new Date(next.getFullYear(), next.getMonth() + direction, 1);
      const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
      target.setDate(Math.min(cursor.getDate(), lastDay));
      setCursor(target);
    } else setCursor(addDays(next, direction * (view === "week" ? 7 : 1)));
  };

  const onGridKey = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key];
    if (step) {
      event.preventDefault();
      setCursor((current) => addDays(current, step));
    } else if (event.key === "Enter") {
      event.preventDefault();
      open(selectedDay);
    }
  };

  // program progress
  const firstDate = program.days[0]?.date ?? program.start_date;
  const lastDate = program.days[program.days.length - 1]?.date ?? program.end_date;
  const totalDays = program.days.length || program.weeks_count * 7;
  const elapsed = today < firstDate ? 0 : today > lastDate ? totalDays : daysBetween(firstDate, today) + 1;
  const todayDay = byDate.get(today);
  const adherence = completion ? computeAdherence(program.days, completion.logs) : null;
  const overall = adherence && adherence.plannedWorkouts + adherence.plannedMeals > 0
    ? Math.round(((adherence.completedWorkouts + adherence.completedMeals) / (adherence.plannedWorkouts + adherence.plannedMeals)) * 100)
    : null;
  const status =
    today < firstDate
      ? `Starts ${formatDate(firstDate, { weekday: "long", day: "numeric", month: "short" })} · in ${daysBetween(today, firstDate)} day${daysBetween(today, firstDate) === 1 ? "" : "s"}`
      : today > lastDate
        ? "Program complete"
        : `Week ${todayDay?.week_number ?? Math.ceil(elapsed / 7)} of ${program.weeks_count} · Day ${elapsed} of ${totalDays}`;

  // rows follow the program's own weeks (a Sunday-start program gets Sunday-first rows)
  const firstWeekday = programWeekStart(program);
  const weekdayOrder = Array.from({ length: 7 }, (_, i) => (firstWeekday + i) % 7);
  const weekStart = addDays(cursor, -((cursor.getDay() - firstWeekday + 7) % 7));
  const title =
    view === "month"
      ? formatDate(cursorKey, { month: "long" })
      : view === "week"
        ? `${formatDate(toDateKey(weekStart), { day: "numeric", month: "short" })} – ${formatDate(toDateKey(addDays(weekStart, 6)), { day: "numeric", month: "short" })}`
        : formatDate(cursorKey, { weekday: "long", day: "numeric" });
  const subtitle = view === "day" ? formatDate(cursorKey, { month: "long", year: "numeric" }) : formatDate(cursorKey, { year: "numeric" });

  const monthCells = view === "month" ? buildMonthGrid(cursor, program.days, firstWeekday) : [];
  // 6x7 grid, minus trailing rows that belong entirely to the next month
  const monthRows = Array.from({ length: monthCells.length / 7 }, (_, row) => monthCells.slice(row * 7, row * 7 + 7)).filter((row) =>
    row.some((cell) => cell.inMonth),
  );

  return (
    <div className="space-y-5">
      {/* Header band */}
      <div className="hero-gradient relative overflow-hidden rounded-3xl p-5 text-white shadow-[0_24px_48px_-24px] shadow-deep/60 sm:p-7">
        <div className="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-[#2bb3a7]/25 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 size-64 rounded-full bg-[#5fd0c5]/10 blur-3xl" aria-hidden />

        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[#9fe3da] text-[0.7rem] font-semibold tracking-[0.24em] uppercase">Program calendar</p>
            <h2 className="mt-1.5 flex flex-wrap items-baseline gap-x-3 text-3xl font-semibold tracking-tight sm:text-4xl">
              {title}
              <span className="text-xl font-light text-white/50 sm:text-2xl">{subtitle}</span>
            </h2>
          </div>
          <div role="tablist" aria-label="Calendar view" className="flex rounded-full bg-white/10 p-1 ring-1 ring-white/15 backdrop-blur">
            {(["month", "week", "day"] as CalendarView[]).map((option) => (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={view === option}
                onClick={() => setView(option)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium capitalize transition-all",
                  view === option ? "text-deep bg-white shadow-sm" : "text-white/75 hover:text-white",
                )}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-end justify-between gap-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous"
              className="inline-flex size-9 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 transition hover:bg-white/20"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next"
              className="inline-flex size-9 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/15 transition hover:bg-white/20"
            >
              <ChevronRight className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setCursor(initialAnchor(program))}
              className="rounded-full bg-white/10 px-4 py-2 text-sm font-medium ring-1 ring-white/15 transition hover:bg-white/20"
            >
              Today
            </button>
          </div>

          <div className="w-full max-w-md min-w-[16rem] flex-1 sm:flex-none">
            <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium text-white/90">{status}</span>
              {overall !== null && (
                <span className="font-semibold text-[#9fe3da] tabular-nums">
                  {overall}% <span className="font-normal text-white/60">done</span>
                </span>
              )}
            </div>
            <div className="relative h-2 overflow-hidden rounded-full bg-white/15">
              <div
                className="absolute inset-y-0 from-[#9fe3da] left-0 rounded-full bg-linear-to-r to-white transition-[width] duration-700"
                style={{ width: `${(elapsed / Math.max(totalDays, 1)) * 100}%` }}
              />
              {Array.from({ length: program.weeks_count - 1 }, (_, i) => (
                <span key={i} className="bg-deep/60 absolute inset-y-0 w-0.5" style={{ left: `${((i + 1) / program.weeks_count) * 100}%` }} />
              ))}
            </div>
            <div className="mt-1.5 flex justify-between text-[0.65rem] font-medium tracking-wider text-white/50 uppercase">
              {Array.from({ length: program.weeks_count }, (_, i) => (
                <span key={i}>Week {i + 1}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {view === "month" && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="surface p-2.5 sm:p-4">
            <div className="grid grid-cols-[1.25rem_repeat(7,minmax(0,1fr))] gap-1 sm:grid-cols-[2rem_repeat(7,minmax(0,1fr))] sm:gap-2">
              <span />
              {weekdayOrder.map((weekday) => (
                <div
                  key={weekday}
                  className={cn(
                    "pb-2 text-center text-[0.65rem] font-semibold tracking-[0.16em] uppercase sm:text-[0.7rem]",
                    weekday === 0 || weekday === 6 ? "text-muted-foreground/70" : "text-muted-foreground",
                  )}
                >
                  <span className="sm:hidden">{WEEKDAYS[weekday][0]}</span>
                  <span className="hidden sm:inline">{WEEKDAYS[weekday]}</span>
                </div>
              ))}
            </div>
            <div
              ref={gridRef}
              role="group"
              aria-label="Program month"
              onKeyDown={onGridKey}
              className="grid grid-cols-[1.25rem_repeat(7,minmax(0,1fr))] gap-1 sm:grid-cols-[2rem_repeat(7,minmax(0,1fr))] sm:gap-2"
            >
              {monthRows.map((row) => {
                const week = row.find((cell) => cell.day)?.day?.week_number;
                const compact = !week && !row.some((cell) => cell.key === cursorKey);
                return [
                  <span
                    key={`${row[0].key}-w`}
                    className={cn(
                      "flex items-center justify-center text-[0.6rem] font-bold tracking-wider [writing-mode:vertical-rl] sm:text-[0.65rem]",
                      week ? "text-primary/70" : "text-transparent",
                    )}
                    aria-hidden
                  >
                    {week ? `W${week}` : "·"}
                  </span>,
                  ...row.map((cell) => (
                    <MonthTile
                      key={cell.key}
                      cell={cell}
                      today={today}
                      selected={cell.key === cursorKey}
                      compact={compact}
                      completion={completionOf(cell.day)}
                      onSelect={() => setCursor(cell.date)}
                      onOpen={() => open(cell.day)}
                    />
                  )),
                ];
              })}
            </div>
            <div className="text-muted-foreground mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-3 text-xs">
              {Object.values(KINDS).map((kind) => (
                <span key={kind.label} className="inline-flex items-center gap-1.5">
                  <span className={cn("size-2 rounded-full", kind.dot)} /> {kind.label}
                </span>
              ))}
              {completion && (
                <span className="inline-flex items-center gap-1.5">
                  <Ring value={0.66} size={14} stroke={2} /> Completion
                </span>
              )}
              <span className="ml-auto hidden md:inline">Arrow keys to move · Enter to open</span>
            </div>
          </div>

          <div className="lg:sticky lg:top-24">
            <AgendaPanel
              dateKey={cursorKey}
              day={selectedDay}
              program={program}
              done={done}
              completion={completionOf(selectedDay)}
              dayHref={dayHref}
              onSelectDay={onSelectDay}
            />
          </div>
        </div>
      )}

      {view === "week" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {buildWeek(cursor, program.days, firstWeekday).map((cell) => (
            <WeekCard key={cell.key} cell={cell} today={today} completion={completionOf(cell.day)} done={done} dayHref={dayHref} onSelectDay={onSelectDay} />
          ))}
        </div>
      )}

      {view === "day" &&
        (selectedDay ? (
          <DayDetail day={selectedDay} completion={completion} />
        ) : (
          <div className="surface text-muted-foreground p-10 text-center text-sm">
            This date is outside the program ({formatDate(program.start_date)} – {formatDate(program.end_date)}).
          </div>
        ))}
    </div>
  );
}
