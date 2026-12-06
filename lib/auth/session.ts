import "server-only";
import type { NextRequest } from "next/server";
import type { Role } from "@/lib/constants";
import { ApiError } from "@/lib/errors";
import { createUserClient, type ServerDb } from "@/lib/supabase/server";
import { AUTH_COOKIE, REFRESH_COOKIE, verifyAppToken } from "./tokens";

export interface SessionUser {
  id: string;
  email: string;
  role: Role;
  fullName: string;
  tokenVersion: number;
}

/** Reads the app session from the httpOnly JWT cookies (access token first, then refresh). */
export async function getSessionUser(req: NextRequest): Promise<SessionUser | null> {
  const access = req.cookies.get(AUTH_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  const payload =
    (access ? await verifyAppToken(access, "access") : null) ??
    (refresh ? await verifyAppToken(refresh, "refresh") : null);
  if (!payload) return null;
  return {
    id: payload.id,
    email: payload.email,
    role: payload.role,
    fullName: payload.fullName,
    tokenVersion: payload.ver,
  };
}

function bearer(req: NextRequest): string | null {
  const header = req.headers.get("authorization");
  if (!header?.toLowerCase().startsWith("bearer ")) return null;
  return header.slice(7).trim() || null;
}

/**
 * Authenticates an API request with BOTH session layers:
 *  1. the app JWT cookie (identity + role), and
 *  2. the user's Supabase access token (Authorization header), which must belong
 *     to the same user and is used for every database call (RLS applies).
 * The live account state (active, role, token version) is re-checked in the DB,
 * so deactivated users and revoked sessions are rejected immediately.
 */
export async function requireApiUser(
  req: NextRequest,
  options: { roles?: Role[] } = {},
): Promise<{ user: SessionUser; db: ServerDb; accessToken: string }> {
  const user = await getSessionUser(req);
  if (!user) throw new ApiError("You need to sign in.", 401);

  const accessToken = bearer(req);
  if (!accessToken) throw new ApiError("Missing session token.", 401);

  const db = createUserClient(accessToken);
  const { data, error } = await db.rpc("my_session_info");
  const info = data?.[0];
  if (error || !info) throw new ApiError("Your session expired. Please sign in again.", 401);
  if (info.user_id !== user.id) throw new ApiError("Session mismatch. Please sign in again.", 401);
  if (!info.is_active) throw new ApiError("This account is deactivated.", 403);
  if (info.token_version !== user.tokenVersion) throw new ApiError("Your session was revoked. Please sign in again.", 401);

  const liveUser: SessionUser = { ...user, role: info.role as Role, fullName: info.full_name ?? user.fullName };
  if (options.roles && !options.roles.includes(liveUser.role)) {
    throw new ApiError("You don't have permission to do that.", 403);
  }
  return { user: liveUser, db, accessToken };
}
