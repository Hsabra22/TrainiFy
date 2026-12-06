import { supabase } from "@/lib/supabase/client";
import { ApiError } from "@/lib/errors";

/**
 * Browser fetch for our own API routes. Sends the httpOnly app cookies and the
 * user's Supabase access token, so the route can verify both session layers.
 */
export async function apiFetch<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const { data } = await supabase.auth.getSession();
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (data.session?.access_token) headers.Authorization = `Bearer ${data.session.access_token}`;

  const res = await fetch(path, {
    method: init.method ?? (init.body ? "POST" : "GET"),
    credentials: "include",
    headers,
    body: init.body ? JSON.stringify(init.body) : undefined,
  });

  const json = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new ApiError(json.error ?? `Request failed (${res.status})`, res.status);
  return json;
}
