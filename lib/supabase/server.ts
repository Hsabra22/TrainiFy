import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const noPersistence = {
  persistSession: false,
  autoRefreshToken: false,
  detectSessionInUrl: false,
} as const;

/** Fresh per-request client with no session (e.g. to verify a token). */
export function createAnonClient() {
  return createClient<Database>(url, anonKey, { auth: noPersistence });
}

/**
 * Per-request client acting as the signed-in user: every query still goes
 * through Row Level Security with that user's identity.
 */
export function createUserClient(accessToken: string) {
  return createClient<Database>(url, anonKey, {
    auth: noPersistence,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

export type ServerDb = ReturnType<typeof createUserClient>;
