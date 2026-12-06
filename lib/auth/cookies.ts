import "server-only";
import type { NextResponse } from "next/server";
import {
  ACCESS_TTL_SECONDS,
  AUTH_COOKIE,
  cookieOptions,
  REFRESH_COOKIE,
  REFRESH_TTL_SECONDS,
  signAppToken,
  type AppClaims,
} from "./tokens";

export type SessionClaims = AppClaims;

/** Issues a fresh access + refresh token pair as httpOnly cookies. */
export async function setSessionCookies(res: NextResponse, claims: SessionClaims) {
  const [access, refresh] = await Promise.all([signAppToken(claims, "access"), signAppToken(claims, "refresh")]);
  res.cookies.set(AUTH_COOKIE, access, cookieOptions(ACCESS_TTL_SECONDS));
  res.cookies.set(REFRESH_COOKIE, refresh, cookieOptions(REFRESH_TTL_SECONDS));
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.set(AUTH_COOKIE, "", cookieOptions(0));
  res.cookies.set(REFRESH_COOKIE, "", cookieOptions(0));
}
