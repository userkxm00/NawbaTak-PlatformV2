import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type NotificationType =
  | "queue_turn"
  | "appointment_reminder"
  | "booking_confirmed"
  | "promo";

interface WhatsAppRequest {
  phone: string;
  message: string;
  userId?: string;
  notificationType?: NotificationType;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body: WhatsAppRequest = await req.json();
    const { phone, message, userId, notificationType } = body;

    if (!phone || !message) {
      return new Response(
        JSON.stringify({ error: "phone and message are required" }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // WhatsApp Business API integration
    const whatsappApiUrl = Deno.env.get("WHATSAPP_API_URL");
    const whatsappToken = Deno.env.get("WHATSAPP_TOKEN");
    const whatsappPhoneId = Deno.env.get("WHATSAPP_PHONE_ID");

    let whatsappSent = false;

    if (whatsappApiUrl && whatsappToken && whatsappPhoneId) {
      const formattedPhone = phone.startsWith("+")
        ? phone.slice(1)
        : `213${phone.replace(/^0/, "")}`;

      const response = await fetch(
        `${whatsappApiUrl}/${whatsappPhoneId}/messages`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${whatsappToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messaging_product: "whatsapp",
            to: formattedPhone,
            type: "text",
            text: { body: message },
          }),
        },
      );

      whatsappSent = response.ok;
    }

    // Log notification to database (service_role bypasses RLS)
    if (userId) {
      const supabaseAdmin = createClient(
        Deno.env.get("SUPABASE_URL") ?? "",
        Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      );

      await supabaseAdmin.from("notifications").insert({
        user_id: userId,
        type: notificationType ?? "queue_turn",
        title: "إشعار",
        message,
        channel: whatsappSent ? "whatsapp" : "in_app",
        is_read: false,
      });
    }

    return new Response(
      JSON.stringify({ success: true, whatsappSent }),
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
