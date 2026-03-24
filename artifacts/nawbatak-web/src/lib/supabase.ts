import { createBrowserClient } from "@workspace/supabase/browser";

const url = (import.meta.env.NEXT_PUBLIC_SUPABASE_URL ||
  import.meta.env.VITE_SUPABASE_URL) as string;
const key = (import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY) as string;

if (!url) throw new Error("Supabase URL not configured");
if (!key) throw new Error("Supabase anon key not configured");

export const supabase = createBrowserClient(url, key);
