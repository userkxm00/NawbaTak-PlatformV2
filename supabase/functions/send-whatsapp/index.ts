// supabase/functions/send-whatsapp/index.ts
// Edge Function to send WhatsApp notifications via external API
// Supports: queue_turn, appointment_reminder, booking_confirmed, promo
// Falls back to in-app notification if WhatsApp delivery fails

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationPayload {
  phone: string;
  message: string;
  title: string;
  type: "queue_turn" | "appointment_reminder" | "booking_confirmed" | "promo";
  user_id: string;
}

// WhatsApp message templates
const TEMPLATES: Record<string, (data: Record<string, string>) => string> = {
  queue_turn: (d) =>
    `✂️ *نوبتك* — ${d.salon_name ?? "الصالون"}\n\n` +
    `مرحباً ${d.customer_name ?? ""}!\n` +
    `جاء دورك الآن 🎉\n` +
    `يرجى التوجه للصالون.\n\n` +
    `NawbaTak — نوبتك 📱`,

  appointment_reminder: (d) =>
    `📅 *تذكير بموعدك*\n\n` +
    `لديك موعد في *${d.salon_name ?? "الصالون"}*\n` +
    `🕐 الوقت: ${d.time ?? ""}\n` +
    `✂️ الخدمة: ${d.service ?? ""}\n\n` +
    `لا تتأخر! 😊\n` +
    `NawbaTak — نوبتك 📱`,

  booking_confirmed: (d) =>
    `✅ *تم تأكيد حجزك*\n\n` +
    `${d.salon_name ?? "الصالون"}\n` +
    `📋 ${d.details ?? ""}\n\n` +
    `شكراً لاستخدامك NawbaTak 🙏`,

  promo: (d) =>
    `🎉 *عرض خاص*\n\n` +
    `${d.message ?? ""}\n\n` +
    `NawbaTak — نوبتك 📱`,
};

async function sendWhatsAppMessage(phone: string, message: string): Promise<boolean> {
  // ─── Option 1: CallMeBot (free, requires user registration) ───
  // Uncomment and configure if using CallMeBot:
  // const apiKey = Deno.env.get("CALLMEBOT_API_KEY");
  // if (apiKey) {
  //   const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(message)}&apikey=${apiKey}`;
  //   const res = await fetch(url);
  //   return res.ok;
  // }

  // ─── Option 2: WhatsApp Business API (via Meta/Twilio) ───
  // Uncomment and configure if using WhatsApp Business API:
  // const waToken = Deno.env.get("WHATSAPP_BUSINESS_TOKEN");
  // const waPhoneId = Deno.env.get("WHATSAPP_PHONE_ID");
  // if (waToken && waPhoneId) {
  //   const res = await fetch(
  //     `https://graph.facebook.com/v18.0/${waPhoneId}/messages`,
  //     {
  //       method: "POST",
  //       headers: {
  //         "Authorization": `Bearer ${waToken}`,
  //         "Content-Type": "application/json",
  //       },
  //       body: JSON.stringify({
  //         messaging_product: "whatsapp",
  //         to: phone.replace(/[^0-9]/g, ""),
  //         type: "text",
  //         text: { body: message },
  //       }),
  //     }
  //   );
  //   return res.ok;
  // }

  // ─── Fallback: Log and return false ───
  const maskedPhone = phone.replace(/.(?=.{4})/g, "*");
  console.log(`[WhatsApp Placeholder] Would send message to ${maskedPhone}`);
  return false;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceKey);

    const body = await req.json();
    const { phone, message, title, type, user_id, template_data } = body as NotificationPayload & { template_data?: Record<string, string> };

    if (!user_id || !type) {
      return new Response(JSON.stringify({ error: "user_id and type are required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Build message from template if template_data provided
    const finalMessage = template_data && TEMPLATES[type]
      ? TEMPLATES[type](template_data)
      : message ?? title ?? "إشعار من NawbaTak";

    const finalTitle = title ?? (type === "queue_turn" ? "جاء دورك!" : type === "appointment_reminder" ? "تذكير بموعدك" : "إشعار");

    // Try sending via WhatsApp
    let channel: "whatsapp" | "in_app" = "in_app";
    if (phone) {
      const sent = await sendWhatsAppMessage(phone, finalMessage);
      if (sent) channel = "whatsapp";
    }

    // Always save as in-app notification
    const { error: dbError } = await supabase.from("notifications").insert({
      user_id,
      title: finalTitle,
      message: finalMessage,
      type,
      channel,
      is_read: false,
    });

    if (dbError) {
      console.error("Failed to save notification:", dbError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        channel,
        whatsapp_sent: channel === "whatsapp",
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    console.error("send-whatsapp error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
