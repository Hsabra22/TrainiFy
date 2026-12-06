import type { PostgrestError } from "@supabase/supabase-js";
import { supabase } from "./client";

/** Columns of a profile that are safe to show to other users. */
export const PROFILE_SUMMARY = "user_id, full_name, username, avatar_path, role, email";

/** Throws a readable error for a Supabase result, otherwise returns the data. */
export function unwrap<T>(result: { data: T | null; error: PostgrestError | null }, notFound = "Not found."): T {
  if (result.error) throw new Error(result.error.message);
  if (result.data === null || result.data === undefined) throw new Error(notFound);
  return result.data;
}

/** Throws on a Supabase error and ignores the data (void RPCs, deletes). */
export function check(result: { error: PostgrestError | null }): void {
  if (result.error) throw new Error(result.error.message);
}

/** Public URL for a stored image path. Legacy rows may already hold a full URL. */
export function publicImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https?:\/\//i.test(path)) return path;
  return supabase.storage.from("images").getPublicUrl(path).data.publicUrl;
}
