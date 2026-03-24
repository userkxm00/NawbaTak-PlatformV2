/**
 * NawbaTak Supabase server/admin client — SERVER ONLY
 *
 * Import this ONLY in trusted server contexts (Node.js, Edge Functions).
 * The service_role key bypasses ALL Row Level Security policies.
 * Never import this file in browser/client bundles.
 *
 * Usage:
 *   import { createServerClient } from "@workspace/supabase/server";
 *   const supabaseAdmin = createServerClient();
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@workspace/types";

export type NawbaTakAdminClient = SupabaseClient<Database>;

/**
 * Create a Supabase admin client with service_role key (bypasses RLS).
 * Reads credentials from process.env at call time — NOT at module load.
 * Call this inside your route handlers or server startup, not at the module level.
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
