/**
 * NawbaTak Supabase clients — browser and server/admin
 *
 * Browser client (createBrowserClient):
 *   Use in React/Vite artifacts. Pass your VITE_SUPABASE_* env vars.
 *
 * Server/admin client (createServerClient, supabaseAdmin):
 *   Use in trusted server contexts only. Reads process.env automatically.
 *   The service_role key bypasses all RLS policies.
 */

export { createBrowserClient } from "./src/client";
export type { NawbaTakClient } from "./src/client";
export { createServerClient, supabaseAdmin } from "./src/server";
export type { NawbaTakAdminClient } from "./src/server";
export type { Database } from "@workspace/types";
