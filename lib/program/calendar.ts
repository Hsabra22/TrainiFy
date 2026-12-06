import { addDays, parseDate, toDateKey } from "@/lib/format";
import type { ProgramDay } from "@/types/program.types";

export interface CalendarCell {
  key: string;
  date: Date;
  inMonth: boolean;
  day: ProgramDay | null;
}

/** Monday-first 6x7 grid for the month that contains `anchor`. */
export function buildMonthGrid(anchor: Date, days: ProgramDay[]): CalendarCell[] {
  const byDate = indexDays(days);
  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const start = addDays(first, -offset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = addDays(start, index);
    const key = toDateKey(date);
    return { key, date, inMonth: date.getMonth() === anchor.getMonth(), day: byDate.get(key) ?? null };
  });
}

/** The Monday-first week that contains `anchor`. */
export function buildWeek(anchor: Date, days: ProgramDay[]): CalendarCell[] {
  const byDate = indexDays(days);
  const start = addDays(anchor, -((anchor.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(start, index);
    const key = toDateKey(date);
    return { key, date, inMonth: true, day: byDate.get(key) ?? null };
  });
}

export function indexDays(days: ProgramDay[]): Map<string, ProgramDay> {
  return new Map(days.map((day) => [day.date, day]));
}

/** Where the calendar should open: today if inside the program, otherwise its start. */
export function initialAnchor(program: { start_date: string; end_date: string } | null): Date {
  const today = new Date();
  if (!program) return today;
  const key = toDateKey(today);
  if (key < program.start_date) return parseDate(program.start_date);
  if (key > program.end_date) return parseDate(program.end_date);
  return today;
}

export function dayTotals(day: ProgramDay) {
  return day.meals.reduce(
    (sum, meal) => ({
      calories: sum.calories + (meal.calories ?? 0),
      protein: sum.protein + (meal.protein_g ?? 0),
      carbs: sum.carbs + (meal.carbs_g ?? 0),
      fats: sum.fats + (meal.fats_g ?? 0),
    }),
    { calories: 0, protein: 0, carbs: 0, fats: 0 },
  );
}
