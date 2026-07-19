import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface PushRequest {
  user_ids: string[];
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

serve(async (req) => {
  // CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const { user_ids, title, body, data } = (await req.json()) as PushRequest;

    if (!user_ids?.length || !title || !body) {
      return new Response(
        JSON.stringify({ error: "user_ids, title, and body are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Fetch all Expo push tokens for the given user IDs
    const { data: tokens, error } = await supabase
      .from("push_tokens")
      .select("expo_token")
      .in("user_id", user_ids);

    if (error) {
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!tokens || tokens.length === 0) {
      return new Response(
        JSON.stringify({ sent: 0, message: "No push tokens found for given users" }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build Expo push messages (batch up to 100 per request)
    const messages = tokens.map((t: { expo_token: string }) => ({
      to: t.expo_token,
      sound: "default",
      title,
      body,
      data: data ?? {},
      channelId: "default",
    }));

    // Send in chunks of 100
    const CHUNK_SIZE = 100;
    let totalSent = 0;
    const errors: string[] = [];

    for (let i = 0; i < messages.length; i += CHUNK_SIZE) {
      const chunk = messages.slice(i, i + CHUNK_SIZE);
      const response = await fetch(EXPO_PUSH_URL, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Accept-Encoding": "gzip, deflate",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(chunk),
      });

      if (response.ok) {
        const result = await response.json();
        totalSent += chunk.length;
        // Check for individual ticket errors
        if (result.data) {
          for (const ticket of result.data) {
            if (ticket.status === "error") {
              errors.push(ticket.message ?? "Unknown error");
              // Remove invalid tokens
              if (ticket.details?.error === "DeviceNotRegistered") {
                const failedToken = chunk.find(
                  (_: unknown, idx: number) => result.data[idx] === ticket
                );
                if (failedToken) {
                  await supabase
                    .from("push_tokens")
                    .delete()
                    .eq("expo_token", failedToken.to);
                }
              }
            }
          }
        }
      } else {
        errors.push(`Expo API error: ${response.status}`);
      }
    }

    return new Response(
      JSON.stringify({ sent: totalSent, errors }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
