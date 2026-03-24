// Browser client factory — pass VITE_SUPABASE_URL + VITE_SUPABASE_ANON_KEY
// (set these to the same values as NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY)
// Server admin factory — reads NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY from process.env
export { createBrowserClient } from "./src/client";
export type { NawbaTakClient } from "./src/client";
export { createServerClient } from "./src/server";
export type { NawbaTakAdminClient } from "./src/server";
export type { Database } from "@workspace/types";
