import { Router } from "express";
import { createClient } from "@supabase/supabase-js";
import crypto from "crypto";

const router = Router();

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const CHARGILY_SECRET = process.env.CHARGILY_SECRET!;
const CHARGILY_API = "https://pay.chargily.net/api/v2";

function generateLicenseKey(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const seg = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `NWT-${seg()}-${seg()}-${seg()}`;
}

const PLAN_PRICES: Record<string, { monthly: number; yearly: number; name: string }> = {
  basic: { monthly: 1990, yearly: 19900, name: "أساسي" },
  pro: { monthly: 3990, yearly: 39900, name: "احترافي" },
  premium: { monthly: 7990, yearly: 79900, name: "مميز" },
};

router.post("/chargily/checkout", async (req, res) => {
  if (!CHARGILY_SECRET) {
    return res.status(503).json({ error: "Chargily not configured" });
  }

  const { plan = "basic", billing_cycle = "monthly", successUrl, failureUrl, customerEmail, salon_id } = req.body as {
    plan?: string;
    billing_cycle?: "monthly" | "yearly";
    successUrl?: string;
    failureUrl?: string;
    customerEmail?: string;
    salon_id?: string;
  };

  const planInfo = PLAN_PRICES[plan] || PLAN_PRICES.basic;
  const price = billing_cycle === "yearly" ? planInfo.yearly : planInfo.monthly;
  const origin = req.headers.origin || req.headers.referer || "https://nawbatak.dz";

  const checkoutBody: Record<string, unknown> = {
    amount: price,
    currency: "dzd",
    success_url: successUrl || `${origin}/dashboard/subscription?status=success&plan=${plan}`,
    failure_url: failureUrl || `${origin}/dashboard/subscription?status=failed`,
    locale: "ar",
    description: `NawbaTak — خطة ${planInfo.name} (${billing_cycle === "yearly" ? "سنوي" : "شهري"})`,
    items: [{
      name: `NawbaTak ${planInfo.name}`,
      price: price,
      quantity: 1,
    }],
    metadata: { plan, billing_cycle, customerEmail: customerEmail || "", salon_id: salon_id || "" },
  };

  if (customerEmail) {
    checkoutBody.customer = { email: customerEmail };
  }

  try {
    const response = await fetch(`${CHARGILY_API}/checkouts`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${CHARGILY_SECRET}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(checkoutBody),
    });

    const data = await response.json() as { checkout_url?: string; id?: string; error?: string };

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error || "Chargily error" });
    }

    return res.json({ checkout_url: data.checkout_url, id: data.id });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : "Unknown error" });
  }
});

router.post("/chargily/webhook", async (req, res) => {
  // ── Signature verification ──────────────────────────────
  // Chargily signs webhooks with HMAC-SHA256 using your secret key.
  // Without this check, anyone can spoof payment confirmations.
  const signature = req.headers["signature"] as string | undefined;
  if (!signature || !CHARGILY_SECRET) {
    console.warn("Webhook rejected: missing signature or secret");
    return res.status(403).json({ error: "Forbidden: missing signature" });
  }

  const rawBody = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
  const expectedSig = crypto
    .createHmac("sha256", CHARGILY_SECRET)
    .update(rawBody)
    .digest("hex");

  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
    console.warn("Webhook rejected: invalid signature");
    return res.status(403).json({ error: "Forbidden: invalid signature" });
  }
  // ── End signature verification ──────────────────────────

  const { id: paymentId, status, metadata } = req.body as {
    id?: string;
    status?: string;
    metadata?: { plan?: string; billing_cycle?: string; customerEmail?: string; salon_id?: string };
  };

  if (status !== "paid" || !paymentId) {
    return res.json({ ok: true });
  }

  const plan = (metadata?.plan || "basic") as any;
  const billingCycle = metadata?.billing_cycle || "monthly";
  const customerEmail = metadata?.customerEmail || "";
  const salonId = metadata?.salon_id || "";

  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // 1. Log the subscription record
  const { data: subRecord, error: subError } = await adminClient.from("subscriptions").insert({
    salon_id: salonId,
    plan: plan,
    billing_cycle: billingCycle as any,
    price_dzd: 0, // Should ideally be passed in metadata or looked up
    chargily_payment_id: paymentId,
    status: "active",
    started_at: new Date().toISOString(),
    ends_at: new Date(Date.now() + (billingCycle === "yearly" ? 365 : 30) * 24 * 60 * 60 * 1000).toISOString(),
  }).select().single();

  if (subError) {
    console.error("Error creating subscription record:", subError);
  }

  // 2. Update the Salon record OR Create License Key
  if (salonId) {
    await adminClient.from("salons").update({
      subscription_plan: plan,
      subscription_ends_at: subRecord?.ends_at,
    }).eq("id", salonId);
  } else {
    // Generate standalone license key
    const newKey = generateLicenseKey();
    const durationDays = billingCycle === "yearly" ? 365 : 30;

    const { error: keyErr } = await adminClient.from("license_keys").insert({
      key: newKey,
      plan: plan,
      duration_days: durationDays,
      max_uses: 1,
      payment_id: paymentId,
      is_active: true,
      notes: `Automated purchase for ${customerEmail}`
    });

    if (keyErr) {
      console.error("Error creating license key:", keyErr);
    }
  }

  return res.json({ ok: true, subscription_id: subRecord?.id });
});

router.get("/chargily/license", async (req, res) => {
  const checkoutId = (req.query.checkout_id as string) || "";

  if (!checkoutId) {
    return res.status(400).json({ error: "checkout_id required" });
  }

  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await adminClient
    .from("license_keys")
    .select("key, plan, is_active")
    .eq("payment_id", checkoutId)
    .single();

  if (error || !data) {
    return res.status(404).json({ error: "not_found" });
  }

  return res.json({ key: data.key, plan: data.plan });
});

export default router;
