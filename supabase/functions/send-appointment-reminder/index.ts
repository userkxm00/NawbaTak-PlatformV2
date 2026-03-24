import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface AppointmentRow {
  id: string;
  customer_id: string | null;
  appointment_datetime: string;
  salons: { name: string; name_ar: string | null } | null;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    // Service-role client — bypasses RLS to read all appointments
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const now = new Date();
    const in30min = new Date(now.getTime() + 30 * 60 * 1000);
    const in23h = new Date(now.getTime() + 23 * 60 * 60 * 1000);
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    // Appointments in the next 30 minutes
    const { data: upcoming30 } = await supabaseAdmin
      .from("appointments")
      .select("id, customer_id, appointment_datetime, salons(name, name_ar)")
      .eq("status", "confirmed")
      .gte("appointment_datetime", now.toISOString())
      .lte("appointment_datetime", in30min.toISOString())
      .returns<AppointmentRow[]>();

    // Appointments ~24 hours away
    const { data: upcoming24h } = await supabaseAdmin
      .from("appointments")
      .select("id, customer_id, appointment_datetime, salons(name, name_ar)")
      .eq("status", "confirmed")
      .gte("appointment_datetime", in23h.toISOString())
      .lte("appointment_datetime", in24h.toISOString())
      .returns<AppointmentRow[]>();

    type ReminderItem = { userId: string; message: string };
    const reminders: ReminderItem[] = [
      ...(upcoming30 ?? [])
        .filter((a): a is AppointmentRow & { customer_id: string } =>
          a.customer_id !== null,
        )
        .map((a) => ({
          userId: a.customer_id,
          message: `تذكير: موعدك في ${a.salons?.name_ar ?? a.salons?.name ?? "الصالون"} بعد 30 دقيقة`,
        })),
      ...(upcoming24h ?? [])
        .filter((a): a is AppointmentRow & { customer_id: string } =>
          a.customer_id !== null,
        )
        .map((a) => ({
          userId: a.customer_id,
          message: `تذكير: لديك موعد غداً في ${a.salons?.name_ar ?? a.salons?.name ?? "الصالون"}`,
        })),
    ];

    for (const reminder of reminders) {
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
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return new Response(
      JSON.stringify({ error: message }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
