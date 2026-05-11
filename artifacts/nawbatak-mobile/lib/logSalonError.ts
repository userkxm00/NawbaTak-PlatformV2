import { supabase } from "./supabase";

function hashName(name: string): string {
  let h = 5381;
  for (let i = 0; i < name.length; i++) {
    h = ((h << 5) + h) ^ name.charCodeAt(i);
    h = h >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export function logSalonCreationError(opts: {
  salonName: string;
  errorCode: string | null | undefined;
  errorMsg: string | null | undefined;
  attempt: number;
}): void {
  void supabase
    .from("salon_creation_errors")
    .insert({
      name_hash: hashName(opts.salonName.trim().toLowerCase()),
      error_code: opts.errorCode ?? null,
      error_msg: opts.errorMsg ?? null,
      attempt: opts.attempt,
    })
    .then(({ error }) => {
      if (error) {
        console.warn("[SalonErrorLog] Failed to log error:", error.message);
      }
    })
    .catch((err: unknown) => {
      console.warn("[SalonErrorLog] Unexpected throw:", err);
    });
}
