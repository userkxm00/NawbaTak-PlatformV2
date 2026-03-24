import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
  }
  const token = authHeader.replace("Bearer ", "");
  const { data: { user }, error: authErr } = await adminClient.auth.getUser(token);
  if (authErr || !user) {
    return new Response(JSON.stringify({ error: "Invalid token" }), { status: 401, headers: corsHeaders });
  }

  const { data: profile } = await adminClient.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") {
    return new Response(JSON.stringify({ error: "Forbidden" }), { status: 403, headers: corsHeaders });
  }

  const { action, payload } = await req.json();

  try {
    let result: unknown;

    if (action === "stats") {
      const today = new Date().toISOString().split("T")[0];
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();
      const [
        { count: totalSalons }, { count: activeSalons }, { count: totalUsers },
        { count: totalBarbers }, { count: totalBookings }, { count: totalQueueToday },
        { count: activeSubscriptions }, { data: revData },
      ] = await Promise.all([
        adminClient.from("salons").select("id", { count: "exact", head: true }),
        adminClient.from("salons").select("id", { count: "exact", head: true }).eq("is_active", true),
        adminClient.from("profiles").select("id", { count: "exact", head: true }),
        adminClient.from("profiles").select("id", { count: "exact", head: true }).eq("role", "barber"),
        adminClient.from("appointments").select("id", { count: "exact", head: true }),
        adminClient.from("queue_entries").select("id", { count: "exact", head: true }).eq("queue_date", today),
        adminClient.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
        adminClient.from("subscriptions").select("price_dzd").eq("status", "active").gte("started_at", monthStart),
      ]);
      result = {
        totalSalons, activeSalons, totalUsers, totalBarbers, totalBookings,
        totalQueueToday, activeSubscriptions,
        monthlyRevenue: revData?.reduce((sum: number, r: { price_dzd: number }) => sum + r.price_dzd, 0) ?? 0,
      };
    }

    else if (action === "salons/list") {
      const { data } = await adminClient.from("salons").select("*").order("created_at", { ascending: false });
      result = data ?? [];
    }

    else if (action === "salons/update") {
      const { id, is_active } = payload as { id: string; is_active: boolean };
      const { error } = await adminClient.from("salons").update({ is_active }).eq("id", id);
      if (error) throw error;
      result = { ok: true };
    }

    else if (action === "users/list") {
      const { data } = await adminClient.from("profiles").select("*").order("created_at", { ascending: false });
      result = data ?? [];
    }

    else if (action === "subscriptions/list") {
      const { data } = await adminClient.from("subscriptions")
        .select("*, salons(name_ar, name)")
        .order("started_at", { ascending: false });
      result = data ?? [];
    }

    else if (action === "subscriptions/update") {
      const { id, status, ends_at } = payload as { id: string; status: string; ends_at?: string };
      const update: Record<string, unknown> = { status };
      if (ends_at) update.ends_at = ends_at;
      const { error } = await adminClient.from("subscriptions").update(update).eq("id", id);
      if (error) throw error;
      result = { ok: true };
    }

    else if (action === "notifications/send") {
      const { userIds, title, message, type } = payload as {
        userIds: string[]; title: string; message: string; type: string;
      };
      const BATCH = 50;
      let total = 0;
      for (let i = 0; i < userIds.length; i += BATCH) {
        const batch = userIds.slice(i, i + BATCH);
        const { error } = await adminClient.from("notifications").insert(
          batch.map((uid: string) => ({ user_id: uid, title, message, type, channel: "in_app" }))
        );
        if (!error) total += batch.length;
      }
      result = { sent: total };
    }

    else if (action === "notifications/get-users") {
      const { audience, wilaya } = payload as { audience: string; wilaya?: string };

      if (audience === "wilaya" && wilaya) {
        const { data: salonData } = await adminClient.from("salons").select("owner_id, barbers(profile_id)").eq("wilaya", wilaya);
        const userIdSet = new Set<string>();
        for (const s of (salonData ?? []) as Array<{ owner_id: string; barbers: Array<{ profile_id: string }> }>) {
          if (s.owner_id) userIdSet.add(s.owner_id);
          for (const b of s.barbers ?? []) {
            if (b.profile_id) userIdSet.add(b.profile_id);
          }
        }
        result = [...userIdSet];
      } else {
        let query = adminClient.from("profiles").select("id");
        if (audience === "barbers") query = query.eq("role", "barber");
        else if (audience === "customers") query = query.eq("role", "customer");
        const { data: allUsers } = await query;
        result = (allUsers ?? []).map((u: { id: string }) => u.id);
      }
    }

    else if (action === "settings/get") {
      const { data } = await adminClient.from("platform_settings").select("value").eq("key", "pricing").single();
      result = data?.value ?? null;
    }

    else if (action === "settings/update") {
      const { value } = payload as { value: unknown };
      const { error } = await adminClient.from("platform_settings").upsert({
        key: "pricing",
        value: value as Parameters<typeof adminClient.from>[0],
        updated_at: new Date().toISOString(),
      }, { onConflict: "key" });
      if (error) throw error;
      result = { ok: true };
    }

    else {
      return new Response(JSON.stringify({ error: `Unknown action: ${action}` }), { status: 400, headers: corsHeaders });
    }

    return new Response(JSON.stringify({ data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Internal error";
    return new Response(JSON.stringify({ error: message }), { status: 500, headers: corsHeaders });
  }
});
