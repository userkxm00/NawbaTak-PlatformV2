import { supabase } from "./supabase";

/**
 * Admin API — Direct Supabase queries (no Edge Function dependency).
 * All actions run with the current user's JWT via RLS.
 * The user MUST have role='admin' for admin-only RLS policies to allow data.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function handleAction(action: string, payload?: any): Promise<unknown> {
  const today = new Date().toISOString().split("T")[0];
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

  switch (action) {
    // ── Stats ──
    case "stats": {
      const [
        { count: totalSalons },
        { count: activeSalons },
        { count: totalUsers },
        { count: totalBarbers },
        { count: totalBookings },
        { count: totalQueueToday },
        { count: activeSubscriptions },
        { data: revData },
      ] = await Promise.all([
        supabase.from("salons").select("id", { count: "exact", head: true }),
        supabase.from("salons").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "barber"),
        supabase.from("appointments").select("id", { count: "exact", head: true }),
        supabase.from("queue_entries").select("id", { count: "exact", head: true }).eq("queue_date", today),
        supabase.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
        supabase.from("subscriptions").select("price_dzd").eq("status", "active").gte("started_at", monthStart),
      ]);
      return {
        totalSalons: totalSalons ?? 0,
        activeSalons: activeSalons ?? 0,
        totalUsers: totalUsers ?? 0,
        totalBarbers: totalBarbers ?? 0,
        totalBookings: totalBookings ?? 0,
        totalQueueToday: totalQueueToday ?? 0,
        activeSubscriptions: activeSubscriptions ?? 0,
        monthlyRevenue: revData?.reduce((sum: number, r: { price_dzd: number }) => sum + r.price_dzd, 0) ?? 0,
      };
    }

    // ── Salons ──
    case "salons/list": {
      const { data, error } = await supabase.from("salons").select("*").order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data ?? [];
    }
    case "salons/update": {
      const { id, is_active } = payload as { id: string; is_active: boolean };
      const { error } = await supabase.from("salons").update({ is_active }).eq("id", id);
      if (error) throw new Error(error.message);
      return { ok: true };
    }

    // ── Users ──
    case "users/list": {
      const { data, error } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data ?? [];
    }
    case "users/auth-list": {
      // Fetch synced metadata from profiles table (as a fallback when Edge Function is unavailable)
      const { data, error } = await supabase
        .from("profiles")
        .select("id, email_confirmed_at, last_sign_in_at, created_at")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data ?? [];
    }
    case "users/delete": {
      const { id } = payload as { id: string };
      // Delete profile first (cascading relations)
      const { error: pErr } = await supabase.from("profiles").delete().eq("id", id);
      if (pErr) throw new Error(pErr.message);
      // Note: auth.users deletion requires admin API / Edge Function
      // The profile deletion is the primary action for RLS-based cleanup
      return { ok: true };
    }

    // ── Subscriptions ──
    case "subscriptions/list": {
      const { data, error } = await supabase
        .from("subscriptions")
        .select("*, salons(name_ar, name)")
        .order("started_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data ?? [];
    }
    case "subscriptions/update": {
      const { id, status, ends_at } = payload as { id: string; status: string; ends_at?: string };
      const update: Record<string, unknown> = { status };
      if (ends_at) update.ends_at = ends_at;
      const { error } = await supabase.from("subscriptions").update(update).eq("id", id);
      if (error) throw new Error(error.message);
      return { ok: true };
    }

    // ── Notifications ──
    case "notifications/send": {
      const { userIds, title, message, type } = payload as {
        userIds: string[]; title: string; message: string; type: string;
      };
      let total = 0;
      const BATCH = 50;
      for (let i = 0; i < userIds.length; i += BATCH) {
        const batch = userIds.slice(i, i + BATCH);
        const { error } = await supabase.from("notifications").insert(
          batch.map((uid: string) => ({ user_id: uid, title, message, type, channel: "in_app" as const }))
        );
        if (!error) total += batch.length;
      }
      return { sent: total };
    }
    case "notifications/get-users": {
      const { audience, wilaya } = payload as { audience: string; wilaya?: string };
      if (audience === "wilaya" && wilaya) {
        const { data: salonData } = await supabase
          .from("salons")
          .select("owner_id, barbers(profile_id)")
          .eq("wilaya", wilaya);
        const userIdSet = new Set<string>();
        for (const s of (salonData ?? []) as Array<{ owner_id: string; barbers: Array<{ profile_id: string }> }>) {
          if (s.owner_id) userIdSet.add(s.owner_id);
          for (const b of s.barbers ?? []) {
            if (b.profile_id) userIdSet.add(b.profile_id);
          }
        }
        return [...userIdSet];
      } else {
        let query = supabase.from("profiles").select("id");
        if (audience === "barbers") query = query.eq("role", "barber");
        else if (audience === "customers") query = query.eq("role", "customer");
        const { data: allUsers } = await query;
        return (allUsers ?? []).map((u: { id: string }) => u.id);
      }
    }

    // ── Settings ──
    case "settings/get": {
      const { data } = await supabase.from("platform_settings").select("value").eq("key", "pricing").single();
      return data?.value ?? null;
    }
    case "settings/update": {
      const { value } = payload as { value: unknown };
      const { error } = await supabase.from("platform_settings").upsert({
        key: "pricing",
        value: value as any,
        updated_at: new Date().toISOString(),
      }, { onConflict: "key" });
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    case "settings/get-contacts": {
      const { data } = await supabase.from("platform_settings").select("value").eq("key", "contacts").single();
      return data?.value ?? { telegram: "", whatsapp: "", instagram: "" };
    }
    case "settings/update-contacts": {
      const { value } = payload as { value: unknown };
      const { error } = await supabase.from("platform_settings").upsert({
        key: "contacts",
        value: value as any,
        updated_at: new Date().toISOString(),
      }, { onConflict: "key" });
      if (error) throw new Error(error.message);
      return { ok: true };
    }

    // ── License Keys ──
    case "license-keys/list": {
      const { data, error } = await supabase
        .from("license_keys")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data ?? [];
    }
    case "license-keys/create": {
      const { plan, duration_days, is_lifetime, max_uses, notes } = payload as {
        plan: string; duration_days?: number; is_lifetime: boolean; max_uses: number; notes?: string;
      };
      const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
      const seg = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
      const key = `NWT-${seg()}-${seg()}-${seg()}`;

      const { data: { user } } = await supabase.auth.getUser();

      const { data, error } = await supabase.from("license_keys").insert({
        key,
        plan,
        duration_days: is_lifetime ? null : duration_days,
        is_lifetime,
        max_uses,
        notes: notes || null,
        created_by: user?.id ?? null,
        is_active: true,
        used_count: 0,
      }).select().single();
      if (error) throw new Error(error.message);
      return data;
    }
    case "license-keys/validate": {
      const { key } = payload as { key: string };
      const { data, error } = await supabase
        .from("license_keys")
        .select("id, plan, duration_days, is_lifetime, max_uses, used_count, is_active")
        .eq("key", key)
        .single();
      if (error || !data) return { valid: false, reason: "invalid_key" };
      if (!data.is_active) return { valid: false, reason: "revoked" };
      if (data.used_count >= data.max_uses) return { valid: false, reason: "max_uses_reached" };
      return { valid: true, plan: data.plan, is_lifetime: data.is_lifetime, duration_days: data.duration_days };
    }
    case "license-keys/activate": {
      const { key, profile_id } = payload as { key: string; profile_id: string };
      const { data: keyData, error: keyErr } = await supabase
        .from("license_keys")
        .select("id, plan, duration_days, is_lifetime, max_uses, used_count, is_active")
        .eq("key", key)
        .single();
      if (keyErr || !keyData || !keyData.is_active || keyData.used_count >= keyData.max_uses) {
        throw new Error("Invalid or exhausted license key");
      }
      await supabase.from("license_keys").update({ used_count: keyData.used_count + 1 }).eq("id", keyData.id);
      await supabase.from("profiles").update({ role: "barber" }).eq("id", profile_id);
      return { ok: true, plan: keyData.plan };
    }
    case "license-keys/revoke": {
      const { id } = payload as { id: string };
      const { error } = await supabase.from("license_keys").update({ is_active: false }).eq("id", id);
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    case "license-keys/restore": {
      const { id } = payload as { id: string };
      const { error } = await supabase.from("license_keys").update({ is_active: true }).eq("id", id);
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    case "license-keys/delete": {
      const { id } = payload as { id: string };
      const { error } = await supabase.from("license_keys").delete().eq("id", id);
      if (error) throw new Error(error.message);
      return { ok: true };
    }

    default:
      throw new Error(`Unknown action: ${action}`);
  }
}

export async function callAdminApi<T>(action: string, payload?: unknown): Promise<T> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error("Not authenticated");

  // Try Edge Function first, then fallback to direct queries
  try {
    const { data, error } = await supabase.functions.invoke("admin-api", {
      body: { action, payload },
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (!error && data && !data.error) {
      return data.data as T;
    }
    // Edge Function failed — fallback to direct queries
    console.warn("Edge function unavailable, using direct queries:", error?.message || data?.error);
  } catch {
    // Edge Function not reachable
    console.warn("Edge function unreachable, using direct queries");
  }

  return (await handleAction(action, payload)) as T;
}

export async function callPublicAdminApi<T>(action: string, payload?: unknown): Promise<T> {
  // Try Edge Function first, then fallback
  try {
    const { data, error } = await supabase.functions.invoke("admin-api", {
      body: { action, payload },
    });
    if (!error && data && !data.error) {
      return data.data as T;
    }
  } catch {
    // fallback
  }

  return (await handleAction(action, payload)) as T;
}
