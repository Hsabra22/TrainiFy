import { z } from "zod";

/** "" | null | undefined -> null, otherwise a finite number. Accepts numeric strings (forms, AI output). */
export const nullableNumber = (min: number, max: number) =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : Number(value)),
    z.number().finite().min(min).max(max).nullable(),
  );

export const nullableInt = (min: number, max: number) =>
  z.preprocess(
    (value) => (value === "" || value === null || value === undefined ? null : Math.round(Number(value))),
    z.number().int().min(min).max(max).nullable(),
  );

/** Optional free text, trimmed, empty -> null. */
export const optionalText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" ? value.trim() || null : value ?? null),
    z.string().max(max).nullable(),
  );

/** "HH:MM" (24h) or null. */
export const timeOrNull = z.preprocess(
  (value) => (typeof value === "string" && value.trim() ? value.trim().slice(0, 5) : null),
  z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM time")
    .nullable(),
);
