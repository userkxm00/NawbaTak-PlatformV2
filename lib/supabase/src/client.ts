import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@workspace/types";

export type NawbaTakClient = SupabaseClient<Database>;

/**
 * Create a browser-safe Supabase client.
 * Pass SUPABASE_URL and SUPABASE_ANON_KEY from your environment.
 *
 * In Vite (React):  import.meta.env.VITE_SUPABASE_URL
 * In Node.js:       process.env.NEXT_PUBLIC_SUPABASE_URL
 */
export function createBrowserClient(
  supabaseUrl: string,
  supabaseAnonKey: string,
): NawbaTakClient {
  if (!supabaseUrl) throw new Error("supabaseUrl is required");
  if (!supabaseAnonKey) throw new Error("supabaseAnonKey is required");

  return createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
}
