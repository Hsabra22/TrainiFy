import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

/**
 * Browser Supabase client (anon key). Holds the user's Supabase session so that
 * every query runs under Row Level Security as that user.
 */
export const supabase = createClient<Database>(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
    },
  },
);

export type Db = typeof supabase;
