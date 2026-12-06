import { supabase } from "@/lib/supabase/client";
import { apiFetch } from "@/lib/http/api-client";
import { ApiError } from "@/lib/errors";
import { SITE } from "@/lib/site";
import type { LoginInput, MeUser, RegisterInput } from "@/types/auth.types";

export const AUTH_LOGOUT_EVENT = "auth:logout";

function siteOrigin() {
  return typeof window !== "undefined" ? window.location.origin : SITE.url;
}

/**
 * Exchanges the (already established) Supabase session for the app's httpOnly
 * JWT cookies. The server verifies the Supabase access token itself, so the
 * password is only ever sent to Supabase Auth.
 */
async function exchangeSession(): Promise<MeUser> {
  const { user } = await apiFetch<{ user: MeUser }>("/api/auth/signin", { method: "POST" });
  return user;
}

export async function signIn({ email, password }: LoginInput): Promise<MeUser> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (/email not confirmed/i.test(error.message)) {
      throw new ApiError("Please verify your email address first. Check your inbox for the confirmation link.", 403);
    }
    if (/invalid login credentials/i.test(error.message)) {
      throw new ApiError("Incorrect email or password.", 401);
    }
    throw new ApiError(error.message, error.status ?? 400);
  }
  try {
    return await exchangeSession();
  } catch (exchangeError) {
    await supabase.auth.signOut({ scope: "local" });
    throw exchangeError;
  }
}

/** Creates a customer account. Returns whether the user still has to verify their email. */
export async function register(input: RegisterInput): Promise<{ needsVerification: boolean; user: MeUser | null }> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: `${siteOrigin()}/login?verified=1`,
      data: { full_name: input.fullName, username: input.username, phone: input.phone },
    },
  });
  if (error) {
    if (/already registered|already exists/i.test(error.message)) {
      throw new ApiError("An account with this email already exists. Try signing in.", 409);
    }
    throw new ApiError(error.message, error.status ?? 400);
  }
  // With "Confirm email" enabled Supabase returns no session until the link is clicked.
  if (!data.session) return { needsVerification: true, user: null };
  return { needsVerification: false, user: await exchangeSession() };
}

export async function resendVerification(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: `${siteOrigin()}/login?verified=1` },
  });
  if (error) throw new ApiError(error.message, error.status ?? 400);
}

export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${siteOrigin()}/reset-password`,
  });
  if (error) throw new ApiError(error.message, error.status ?? 400);
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw new ApiError(error.message, error.status ?? 400);
}

/** Current user from the app session, or null when signed out. */
export async function getMe(): Promise<MeUser | null> {
  try {
    const { user } = await apiFetch<{ user: MeUser }>("/api/auth/me");
    return user;
  } catch (error) {
    if (error instanceof ApiError && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
}

/** Signs out of both session layers, then tells the app (AuthWatcher) to leave. */
export async function signOut(): Promise<void> {
  await supabase.auth.signOut({ scope: "local" }).catch(() => undefined);
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => undefined);
  if (typeof window !== "undefined") window.dispatchEvent(new Event(AUTH_LOGOUT_EVENT));
}

/** Invalidates every session of this account on every device. */
export async function signOutEverywhere(): Promise<void> {
  const { error } = await supabase.rpc("revoke_my_sessions");
  if (error) throw new ApiError(error.message, 400);
  await supabase.auth.signOut({ scope: "global" }).catch(() => undefined);
  await signOut();
}

/** Closes the account (personal data anonymised; history kept for records). */
export async function deleteAccount(): Promise<void> {
  await apiFetch("/api/auth/delete-account", { method: "POST" });
  await signOut();
}
