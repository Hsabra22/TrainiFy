import type { NextRequest } from "next/server";
import { ApiError } from "@/lib/errors";
import { assertSameOrigin, fail, handleRouteError, ok } from "@/lib/http/api-response";
import { createUserClient } from "@/lib/supabase/server";
import { setSessionCookies } from "@/lib/auth/cookies";
import { ROLES, type Role } from "@/lib/constants";

/**
 * Session exchange. The browser signs in with Supabase Auth first and sends its
 * Supabase access token here; the server verifies it with Supabase, re-reads the
 * account from the database (never trusting the client) and issues the app JWT cookies.
 */
export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const header = req.headers.get("authorization");
    const accessToken = header?.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
    if (!accessToken) return fail("Missing session token.", 401);

    const db = createUserClient(accessToken);
    const { data: auth, error: authError } = await db.auth.getUser(accessToken);
    if (authError || !auth.user) return fail("Your session is invalid. Please sign in again.", 401);
    if (!auth.user.email_confirmed_at) {
      return fail("Please verify your email address first. Check your inbox for the confirmation link.", 403);
    }

    const { data, error } = await db.rpc("my_session_info");
    const info = data?.[0];
    if (error || !info) throw new ApiError("Your account profile could not be loaded.", 500);
    if (!info.is_active) return fail("This account is deactivated. Contact support if you think this is a mistake.", 403);
    if (!ROLES.includes(info.role as Role)) throw new ApiError("Unknown account role.", 500);

    const user = {
      id: info.user_id,
      email: info.email ?? auth.user.email ?? "",
      role: info.role as Role,
      fullName: info.full_name ?? "",
    };
    const res = ok({ user });
    await setSessionCookies(res, { ...user, ver: info.token_version });
    return res;
  } catch (error) {
    return handleRouteError(error);
  }
}
