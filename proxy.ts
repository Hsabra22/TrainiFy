import { NextResponse, type NextRequest } from "next/server";
import { ROLE_HOME, type Role } from "@/lib/constants";
import {
  ACCESS_TTL_SECONDS,
  AUTH_COOKIE,
  cookieOptions,
  REFRESH_COOKIE,
  signAppToken,
  verifyAppToken,
  type AppTokenPayload,
} from "@/lib/auth/tokens";

/**
 * Edge of the app: role-based routing from the httpOnly app JWT.
 * This is navigation only. Every data access is still authorised by Supabase
 * RLS and every API route re-validates the session against the database.
 */

const AUTH_PAGES = ["/login", "/register", "/verify-email", "/forgot-password"];
const CUSTOMER_PREFIXES = ["/dashboard", "/onboarding", "/program", "/coaches", "/orders", "/progress", "/messages", "/settings"];

function matches(path: string, prefix: string) {
  return path === prefix || path.startsWith(`${prefix}/`);
}

function requiredRole(path: string): Role | null {
  if (matches(path, "/admin")) return "admin";
  if (matches(path, "/trainer")) return "trainer";
  if (CUSTOMER_PREFIXES.some((prefix) => matches(path, prefix))) return "customer";
  return null;
}

async function readSession(req: NextRequest): Promise<{ payload: AppTokenPayload; refreshed: boolean } | null> {
  const access = req.cookies.get(AUTH_COOKIE)?.value;
  if (access) {
    const payload = await verifyAppToken(access, "access");
    if (payload) return { payload, refreshed: false };
  }
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  if (refresh) {
    const payload = await verifyAppToken(refresh, "refresh");
    if (payload) return { payload, refreshed: true };
  }
  return null;
}

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;
  const session = await readSession(req);
  const role = session?.payload.role ?? null;
  let res: NextResponse;

  if (AUTH_PAGES.some((page) => matches(path, page))) {
    res = role ? NextResponse.redirect(new URL(ROLE_HOME[role], req.url)) : NextResponse.next();
  } else {
    const needed = requiredRole(path);
    if (needed && !role) {
      const login = new URL("/login", req.url);
      login.searchParams.set("from", `${path}${req.nextUrl.search}`);
      res = NextResponse.redirect(login);
    } else if (needed && role && needed !== role) {
      res = NextResponse.redirect(new URL(ROLE_HOME[role], req.url));
    } else {
      res = NextResponse.next();
    }
  }

  // Access token expired but refresh token valid: issue a new short-lived access token.
  if (session?.refreshed) {
    const { id, email, role: tokenRole, fullName, ver } = session.payload;
    const access = await signAppToken({ id, email, role: tokenRole, fullName, ver }, "access");
    res.cookies.set(AUTH_COOKIE, access, cookieOptions(ACCESS_TTL_SECONDS));
  }
  // Stale or tampered cookies: drop them so the client can sign in cleanly.
  if (!session && (req.cookies.has(AUTH_COOKIE) || req.cookies.has(REFRESH_COOKIE))) {
    res.cookies.set(AUTH_COOKIE, "", cookieOptions(0));
    res.cookies.set(REFRESH_COOKIE, "", cookieOptions(0));
  }
  return res;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt|xml)$).*)"],
};
