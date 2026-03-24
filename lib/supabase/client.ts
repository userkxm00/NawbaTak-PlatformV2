/**
 * NawbaTak Supabase clients — browser and server/admin constructors
 *
 * This file exports both client factories.
 * - createBrowserClient: safe in browser bundles — pass your VITE_* env vars
 * - createServerClient: call ONLY in trusted server contexts (Node, Edge Functions).
 *   The env vars are read inside the function body, NOT at module load time, so
 *   importing this file in a browser bundle does not trigger process.env access.
 *   The service_role key bypasses ALL RLS policies — never call this client-side.
 *
 * Browser usage (Vite/React):
 *   import { createBrowserClient } from "@workspace/supabase";
 *   const supabase = createBrowserClient(
 *     import.meta.env.VITE_SUPABASE_URL,
 *     import.meta.env.VITE_SUPABASE_ANON_KEY
 *   );
 *
 * Server usage (Node.js route handler, Edge Function):
 *   import { createServerClient } from "@workspace/supabase";
 *   const supabaseAdmin = createServerClient();
 */

export { createBrowserClient } from "./src/client";
export type { NawbaTakClient } from "./src/client";
export { createServerClient } from "./src/server";
export type { NawbaTakAdminClient } from "./src/server";
export type { Database } from "@workspace/types";
