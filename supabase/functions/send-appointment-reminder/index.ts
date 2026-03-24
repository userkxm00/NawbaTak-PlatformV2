import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const now = new Date();
    const in30min = new Date(now.getTime() + 30 * 60 * 1000);
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Find appointments 30 minutes away
    const { data: upcoming30 } = await supabaseAdmin
      .from("appointments")
      .select("*, profiles!customer_id(*), salons(*)")
      .eq("status", "confirmed")
      .gte("appointment_datetime", now.toISOString())
      .lte("appointment_datetime", in30min.toISOString());

    // Find appointments 24 hours away
    const { data: upcoming24h } = await supabaseAdmin
      .from("appointments")
      .select("*, profiles!customer_id(*), salons(*)")
      .eq("status", "confirmed")
      .gte("appointment_datetime", new Date(now.getTime() + 23 * 60 * 60 * 1000).toISOString())
      .lte("appointment_datetime", in24h.toISOString());

    const reminders = [
      ...(upcoming30 ?? []).map((a: any) => ({
        appointment: a,
        message: `تذكير: موعدك في ${a.salons?.name_ar ?? a.salons?.name} بعد 30 دقيقة`,
        userId: a.customer_id,
      })),
      ...(upcoming24h ?? []).map((a: any) => ({
        appointment: a,
        message: `تذكير: لديك موعد غداً في ${a.salons?.name_ar ?? a.salons?.name}`,
        userId: a.customer_id,
      })),
    ];

    for (const reminder of reminders) {
      if (!reminder.userId) continue;

      await supabaseAdmin.from("notifications").insert({
        user_id: reminder.userId,
        type: "appointment_reminder",
        title: "تذكير بالموعد",
        message: reminder.message,
        channel: "in_app",
        is_read: false,
      });
    }

    return new Response(
      JSON.stringify({ success: true, sent: reminders.length }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: String(error) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
