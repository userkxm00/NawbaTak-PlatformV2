import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@workspace/types";

export type NawbaTakClient = SupabaseClient<Database>;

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
