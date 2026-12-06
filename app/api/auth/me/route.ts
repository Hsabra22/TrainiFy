import type { NextRequest } from "next/server";
import { ApiError } from "@/lib/errors";
import { handleRouteError } from "@/lib/http/api-response";
import { ok } from "@/lib/http/api-response";
import { requireApiUser } from "@/lib/auth/session";
import { clearSessionCookies, setSessionCookies } from "@/lib/auth/cookies";
import { AUTH_COOKIE, verifyAppToken } from "@/lib/auth/tokens";

/**
 * Returns the signed-in user after validating both session layers against the
 * live account. Re-issues the access cookie when only the refresh token was
 * valid or when the role/name changed. Clears the cookies when invalid.
 */
export async function GET(req: NextRequest) {
  try {
    const { user } = await requireApiUser(req);
    const me = { id: user.id, email: user.email, role: user.role, fullName: user.fullName };
    const res = ok({ user: me });

    const access = req.cookies.get(AUTH_COOKIE)?.value;
    const accessPayload = access ? await verifyAppToken(access, "access") : null;
    if (!accessPayload || accessPayload.role !== user.role || accessPayload.fullName !== user.fullName) {
      await setSessionCookies(res, { ...me, ver: user.tokenVersion });
    }
    return res;
  } catch (error) {
    const res = handleRouteError(error);
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) clearSessionCookies(res);
    return res;
  }
}
