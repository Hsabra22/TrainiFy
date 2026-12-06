import { z, type ZodType } from "zod";

/** Keywords Groq strict structured outputs don't accept; Zod re-validates them after generation anyway. */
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

function strictify(node: unknown, sourceRequired?: string[]): unknown {
  if (Array.isArray(node)) return node.map((item) => strictify(item));
  if (!node || typeof node !== "object") return node;
  const input = node as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (UNSUPPORTED.has(key)) continue;
    out[key] = key === "properties" ? value : strictify(value);
  }
  if (out.type === "object" && out.properties && typeof out.properties === "object") {
    const required = new Set(sourceRequired ?? (input.required as string[] | undefined) ?? []);
    // Strict mode: every property required, no extras. Optional props (internal ids) are dropped.
    const properties = Object.fromEntries(
      Object.entries(out.properties as Record<string, unknown>)
        .filter(([key]) => required.has(key))
        .map(([key, value]) => [key, strictify(value)]),
    );
    out.properties = properties;
    out.required = Object.keys(properties);
    out.additionalProperties = false;
  }
  return out;
}

/** JSON Schema for Groq `response_format: json_schema` (strict) derived from a Zod schema. */
export function toStrictJsonSchema(schema: ZodType): Record<string, unknown> {
  return strictify(z.toJSONSchema(schema, { io: "input" })) as Record<string, unknown>;
}
