import { jwtVerify, SignJWT, type JWTPayload } from "jose";
import type { Role } from "@/lib/constants";

/**
 * App session tokens (httpOnly cookies). Used by proxy.ts for role-based routing
 * and by API routes to identify the caller. Data access itself is protected by
 * Supabase RLS through the user's Supabase session.
 */
export const AUTH_COOKIE = "auth_token";
export const REFRESH_COOKIE = "refresh_token";
export const ACCESS_TTL_SECONDS = 20 * 60;
export const REFRESH_TTL_SECONDS = 30 * 24 * 60 * 60;

export interface AppClaims {
  id: string;
  email: string;
  role: Role;
  fullName: string;
  ver: number;
}

export type AppTokenPayload = JWTPayload & AppClaims & { typ: "access" | "refresh" };

function secret(kind: "access" | "refresh"): Uint8Array {
  const value = kind === "access" ? process.env.JWT_KEY : process.env.JWT_REFRESH_KEY;
  if (!value || value.length < 32) {
    throw new Error(`Missing or weak ${kind === "access" ? "JWT_KEY" : "JWT_REFRESH_KEY"} (min 32 characters)`);
  }
  return new TextEncoder().encode(value);
}

export async function signAppToken(
  payload: AppClaims,
  kind: "access" | "refresh",
): Promise<string> {
  const { id, email, role, fullName, ver } = payload;
  return new SignJWT({ id, email, role, fullName, ver, typ: kind })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.id)
    .setIssuedAt()
    .setExpirationTime(`${kind === "access" ? ACCESS_TTL_SECONDS : REFRESH_TTL_SECONDS}s`)
    .sign(secret(kind));
}

export async function verifyAppToken(token: string, kind: "access" | "refresh"): Promise<AppTokenPayload | null> {
  try {
    const { payload } = await jwtVerify<AppTokenPayload>(token, secret(kind), { algorithms: ["HS256"] });
    if (payload.typ !== kind || !payload.id || !payload.role) return null;
    return payload;
  } catch {
    return null;
  }
}

export const cookieOptions = (maxAgeSeconds: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: maxAgeSeconds,
});
