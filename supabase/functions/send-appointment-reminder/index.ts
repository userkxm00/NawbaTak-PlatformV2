// supabase/functions/send-appointment-reminder/index.ts
// Cron-style Edge Function to send appointment reminders
// Should be triggered every hour via Supabase cron or external scheduler
// Finds appointments within the next 2 hours and sends reminders

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const now = new Date();
    const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    // Find appointments within the next 2 hours that are confirmed
    const { data: appointments, error: fetchErr } = await supabase
      .from("appointments")
      .select(`
        id,
        appointment_datetime,
        customer_id,
        salon_id,
        service_id,
        duration_minutes,
        salons(name, name_ar),
        services(name_ar, name_en),
        profiles!appointments_customer_id_fkey(full_name, phone)
      `)
      .eq("status", "confirmed")
      .gte("appointment_datetime", now.toISOString())
      .lte("appointment_datetime", twoHoursLater.toISOString());

    if (fetchErr) {
      console.error("Error fetching appointments:", fetchErr);
      return new Response(JSON.stringify({ error: "Failed to fetch appointments" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!appointments || appointments.length === 0) {
      return new Response(JSON.stringify({ success: true, sent: 0, message: "No upcoming appointments" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let sentCount = 0;
    const errors: string[] = [];

    for (const appt of appointments) {
      const customerId = appt.customer_id;
      if (!customerId) continue;

      // Check if we already sent a reminder for this appointment
      const { data: existing } = await supabase
        .from("notifications")
        .select("id")
        .eq("user_id", customerId)
        .eq("type", "appointment_reminder")
        .ilike("message", `%${appt.id}%`)
        .limit(1);

      if (existing && existing.length > 0) {
        continue; // Already sent reminder
      }

      const dt = new Date(appt.appointment_datetime);
      const timeStr = dt.toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" });
      const dateStr = dt.toLocaleDateString("ar-DZ", { weekday: "long", month: "short", day: "numeric" });
      
      const salon = appt.salons as { name: string; name_ar: string | null } | null;
      const service = appt.services as { name_ar: string; name_en: string | null } | null;
      const profile = appt.profiles as { full_name: string | null; phone: string | null } | null;
      
      const salonName = salon?.name_ar ?? salon?.name ?? "الصالون";
      const serviceName = service?.name_ar ?? "خدمة";
      const customerName = profile?.full_name ?? "عزيزي الزبون";

      const title = "⏰ تذكير بموعدك";
      const message = `مرحباً ${customerName}!\n\nلديك موعد قادم:\n📍 ${salonName}\n✂️ ${serviceName}\n🕐 ${timeStr} — ${dateStr}\n⏱️ المدة: ${appt.duration_minutes} دقيقة\n\nلا تتأخر! 😊\n\n[ref:${appt.id}]`;

      // Save in-app notification
      const { error: notifErr } = await supabase.from("notifications").insert({
        user_id: customerId,
        title,
        message,
        type: "appointment_reminder",
        channel: "in_app",
        is_read: false,
      });

      if (notifErr) {
        errors.push(`Failed for appointment ${appt.id}: ${notifErr.message}`);
        continue;
      }

      // Optionally send WhatsApp via the send-whatsapp function
      if (profile?.phone) {
        try {
          await supabase.functions.invoke("send-whatsapp", {
            body: {
              phone: profile.phone,
              user_id: customerId,
              type: "appointment_reminder",
              title,
              template_data: {
                customer_name: customerName,
                salon_name: salonName,
                service: serviceName,
                time: `${timeStr} — ${dateStr}`,
              },
            },
          });
        } catch (waErr) {
          console.log(`WhatsApp send failed for ${appt.id}, in-app notification was saved`);
        }
      }

      sentCount++;
    }

    return new Response(
      JSON.stringify({
        success: true,
        sent: sentCount,
        total_found: appointments.length,
        errors: errors.length > 0 ? errors : undefined,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("send-appointment-reminder error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
