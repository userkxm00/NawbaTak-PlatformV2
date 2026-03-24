/**
 * NawbaTak Supabase browser client — BROWSER SAFE
 *
 * This is the default/root entrypoint. It ONLY exports browser-safe code.
 * The service-role admin client is intentionally excluded to prevent
 * accidental exposure in browser bundles.
 *
 * For server-only admin access, import from "@workspace/supabase/server".
 *
 * Usage in Vite/React artifacts:
 *   import { createBrowserClient } from "@workspace/supabase";
 *   const supabase = createBrowserClient(
 *     import.meta.env.VITE_SUPABASE_URL,
 *     import.meta.env.VITE_SUPABASE_ANON_KEY
 *   );
 */

export { createBrowserClient } from "./src/client";
export type { NawbaTakClient } from "./src/client";
export type { Database } from "@workspace/types";
