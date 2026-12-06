import type { NextRequest } from "next/server";
import { assertSameOrigin, handleRouteError, ok } from "@/lib/http/api-response";
import { clearSessionCookies } from "@/lib/auth/cookies";

/** Clears the app session cookies. The Supabase session is signed out in the browser. */
export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const res = ok({ success: true });
    clearSessionCookies(res);
    return res;
  } catch (error) {
    return handleRouteError(error);
  }
}
