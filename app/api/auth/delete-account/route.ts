import type { NextRequest } from "next/server";
import { assertSameOrigin, handleRouteError, ok } from "@/lib/http/api-response";
import { requireApiUser } from "@/lib/auth/session";
import { clearSessionCookies } from "@/lib/auth/cookies";
import { getAdminClient } from "@/lib/supabase/admin";
import { ApiError } from "@/lib/errors";

/**
 * Closes the caller's account. Personal data is anonymised and the profile is
 * deactivated by the database; order and program history is kept (anonymised)
 * for financial records. The auth login is removed too when the server has a
 * service-role key, otherwise it simply can no longer sign in.
 */
export async function POST(req: NextRequest) {
  try {
    assertSameOrigin(req);
    const { user, db } = await requireApiUser(req);
    if (user.role === "admin") throw new ApiError("Admin accounts can not be closed from the app.", 403);

    const { error } = await db.rpc("close_my_account");
    if (error) throw new ApiError(error.message, 400);

    const admin = getAdminClient();
    if (admin) {
      const removed = await admin.auth.admin.deleteUser(user.id, true);
      if (removed.error) console.error("[delete-account] auth user removal failed:", removed.error.message);
    }

    const res = ok({ success: true });
    clearSessionCookies(res);
    return res;
  } catch (error) {
    return handleRouteError(error);
  }
}
