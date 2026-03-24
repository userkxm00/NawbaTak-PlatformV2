import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@workspace/types";

export type NawbaTakAdminClient = SupabaseClient<Database>;

/**
 * Create a server-side Supabase admin client (bypasses RLS).
 * ONLY use this in trusted server contexts — never expose to the browser.
 *
 * Reads from process.env automatically.
 */
export function createServerClient(): NawbaTakAdminClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL");
  if (!serviceRoleKey) throw new Error("Missing SUPABASE_SERVICE_ROLE_KEY");

  return createClient<Database>(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

export const supabaseAdmin = createServerClient();
