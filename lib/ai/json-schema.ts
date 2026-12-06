import { z, type ZodType } from "zod";

type JsonSchema = Record<string, unknown>;

/** Keywords Groq strict structured outputs don't accept; we enforce them ourselves (sanitize + Zod). */
const UNSUPPORTED = new Set([
  "$schema",
  "minLength",
  "maxLength",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "pattern",
  "format",
  "minItems",
  "maxItems",
  "default",
]);

function strictify(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(strictify);
  if (!node || typeof node !== "object") return node;
  const input = node as JsonSchema;
  const out: JsonSchema = {};
  for (const [key, value] of Object.entries(input)) {
    if (UNSUPPORTED.has(key)) continue;
    out[key] = key === "properties" ? value : strictify(value);
  }
  if (out.type === "object" && out.properties && typeof out.properties === "object") {
    const required = new Set((input.required as string[] | undefined) ?? []);
    // Strict mode: every property required, no extras. Optional props (internal ids) are dropped.
    const properties = Object.fromEntries(
      Object.entries(out.properties as JsonSchema)
        .filter(([key]) => required.has(key))
        .map(([key, value]) => [key, strictify(value)]),
    );
    out.properties = properties;
    out.required = Object.keys(properties);
    out.additionalProperties = false;
  }
  return out;
}

/** Full JSON Schema (with limits) and the strict variant for Groq `response_format: json_schema`. */
export function buildSchemas(schema: ZodType): { full: JsonSchema; strict: JsonSchema } {
  const full = z.toJSONSchema(schema, { io: "input" }) as JsonSchema;
  return { full, strict: strictify(full) as JsonSchema };
}

/** "7:30", "7.30", "07:30 am" → "07:30"; null when unrecognisable. */
function fixTime(value: string): string | null {
  const match = /^(\d{1,2})[:.](\d{2})\s*(am|pm)?$/i.exec(value.trim());
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === "pm" && hours < 12) hours += 12;
  if (meridiem === "am" && hours === 12) hours = 0;
  if (hours > 23 || minutes > 59) return null;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

/**
 * Nudges model output into the schema's limits instead of throwing the whole
 * result away for a cosmetic overflow: truncates long strings, clamps numbers,
 * trims long arrays and repairs/nulls malformed optional times. Structure and
 * required content are untouched — Zod still validates the result afterwards.
 */
export function sanitizeToSchema(value: unknown, schema: JsonSchema | undefined): unknown {
  if (!schema || value === undefined) return value;

  if (Array.isArray(schema.anyOf)) {
    const options = schema.anyOf as JsonSchema[];
    const allowsNull = options.some((option) => option.type === "null");
    if (value === null) return allowsNull ? null : value;
    const match = options.find((option) => option.type !== "null") ?? options[0];
    const result = sanitizeToSchema(value, match);
    return result === undefined && allowsNull ? null : result;
  }

  switch (schema.type) {
    case "string": {
      if (typeof value !== "string") return typeof value === "number" ? String(value) : value;
      let text = value.trim();
      if (typeof schema.pattern === "string" && !new RegExp(schema.pattern).test(text)) {
        const time = fixTime(text);
        if (time && new RegExp(schema.pattern).test(time)) text = time;
        else return undefined; // caller turns this into null when the field is nullable
      }
      if (typeof schema.maxLength === "number" && text.length > schema.maxLength) {
        text = `${text.slice(0, schema.maxLength - 1).trimEnd()}…`;
      }
      return text;
    }
    case "integer":
    case "number": {
      const raw = typeof value === "string" ? Number(value) : value;
      if (typeof raw !== "number" || !Number.isFinite(raw)) return value;
      let num: number = raw;
      if (schema.type === "integer") num = Math.round(num);
      if (typeof schema.minimum === "number") num = Math.max(schema.minimum, num);
      if (typeof schema.maximum === "number") num = Math.min(schema.maximum, num);
      return num;
    }
    case "array": {
      if (!Array.isArray(value)) return value;
      const items = schema.items as JsonSchema | undefined;
      let list = value.map((item) => sanitizeToSchema(item, items)).filter((item) => item !== undefined);
      if (typeof schema.maxItems === "number") list = list.slice(0, schema.maxItems);
      return list;
    }
    case "object": {
      if (!value || typeof value !== "object" || Array.isArray(value)) return value;
      const properties = (schema.properties ?? {}) as Record<string, JsonSchema>;
      const out: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
        out[key] = key in properties ? sanitizeToSchema(item, properties[key]) : item;
      }
      return out;
    }
    default:
      return value;
  }
}
