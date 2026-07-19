import { createBrowserClient } from "@workspace/supabase/browser";

const url = (import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  import.meta.env.VITE_SUPABASE_URL) as string;
const key = (import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY) as string;

if (!url || url === "undefined") {
  console.error("Supabase URL is missing from environment variables (VITE_SUPABASE_URL)");
  throw new Error("Supabase URL not configured. Please check your .env file.");
}
if (!key || key === "undefined") {
  console.error("Supabase Anon Key is missing from environment variables (VITE_SUPABASE_ANON_KEY)");
  throw new Error("Supabase anon key not configured. Please check your .env file.");
}

export const supabase = createBrowserClient(url, key);
