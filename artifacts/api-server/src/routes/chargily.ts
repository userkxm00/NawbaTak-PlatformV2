import { Router } from "express";
import { createClient } from "@supabase/supabase-js";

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

const PLAN_PRICES: Record<string, { monthly: number; name: string }> = {
  basic: { monthly: 2900, name: "أساسي" },
  pro: { monthly: 5900, name: "برو" },
  premium: { monthly: 9900, name: "مميز" },
};

router.post("/chargily/checkout", async (req, res) => {
  if (!CHARGILY_SECRET) {
    return res.status(503).json({ error: "Chargily not configured" });
  }

  const { plan = "basic", successUrl, failureUrl, customerEmail } = req.body as {
    plan?: string;
    successUrl?: string;
    failureUrl?: string;
    customerEmail?: string;
  };

  const planInfo = PLAN_PRICES[plan] || PLAN_PRICES.basic;
  const origin = req.headers.origin || req.headers.referer || "https://nawbatak.dz";

  const checkoutBody: Record<string, unknown> = {
    amount: planInfo.monthly,
    currency: "dzd",
    success_url: successUrl || `${origin}/buy-license?status=success&plan=${plan}`,
    failure_url: failureUrl || `${origin}/buy-license?status=failed`,
    locale: "ar",
    description: `NawbaTak — خطة ${planInfo.name}`,
    items: [{
      name: `NawbaTak ${planInfo.name}`,
      price: planInfo.monthly,
      quantity: 1,
    }],
    metadata: { plan, customerEmail: customerEmail || "" },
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
  const { id: paymentId, status, metadata } = req.body as {
    id?: string;
    status?: string;
    metadata?: { plan?: string; customerEmail?: string };
  };

  if (status !== "paid" || !paymentId) {
    return res.json({ ok: true });
  }

  const plan = metadata?.plan || "basic";
  const customerEmail = metadata?.customerEmail || "";

  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: existing } = await adminClient
    .from("license_keys")
    .select("id")
    .eq("payment_id", paymentId)
    .single();

  if (existing) return res.json({ ok: true, duplicate: true });

  let key = generateLicenseKey();
  let attempts = 0;
  while (attempts < 5) {
    const { data: dup } = await adminClient.from("license_keys").select("id").eq("key", key).single();
    if (!dup) break;
    key = generateLicenseKey();
    attempts++;
  }

  const noteParts = [`مدفوع عبر Chargily — ${new Date().toLocaleDateString("ar-DZ")}`];
  if (customerEmail) noteParts.push(`البريد: ${customerEmail}`);

  await adminClient.from("license_keys").insert({
    key,
    plan,
    duration_days: 365,
    is_lifetime: false,
    max_uses: 1,
    used_count: 0,
    payment_id: paymentId,
    notes: noteParts.join(" | "),
    is_active: true,
  });

  return res.json({ ok: true, key });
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
