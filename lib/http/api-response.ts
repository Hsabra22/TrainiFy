import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { ZodError, type ZodType } from "zod";
import { ApiError, getErrorMessage } from "@/lib/errors";

const NO_STORE = { "Cache-Control": "private, no-store" };

export function ok<T>(data: T, init?: ResponseInit) {
  return NextResponse.json(data, { ...init, headers: { ...NO_STORE, ...init?.headers } });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: NO_STORE });
}

/** Rejects cross-site state-changing requests (CSRF defence in depth on top of SameSite cookies). */
export function assertSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) return; // same-origin fetches from older browsers / server-to-server
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    if (new URL(origin).host !== host) throw new ApiError("Cross-site request blocked.", 403);
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError("Invalid origin.", 403);
  }
}

export async function parseBody<T>(req: NextRequest, schema: ZodType<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ApiError("Invalid JSON body.", 400);
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new ApiError(result.error.issues[0]?.message ?? "Invalid request.", 422);
  }
  return result.data;
}

/** Converts any error into a safe JSON response (no stack traces or internals leak). */
export function handleRouteError(error: unknown) {
  if (error instanceof ApiError) return fail(error.message, error.status);
  if (error instanceof ZodError) return fail(error.issues[0]?.message ?? "Invalid request.", 422);
  console.error("[api]", error);
  return fail(getErrorMessage(error, "Unexpected server error."), 500);
}
