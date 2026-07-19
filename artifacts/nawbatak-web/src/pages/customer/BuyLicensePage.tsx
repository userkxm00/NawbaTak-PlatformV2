import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useSearch } from "wouter";
import { supabase } from "../../lib/supabase";

type Plan = "basic" | "pro" | "premium";

interface PricingConfig {
  basic: { monthly: number; yearly: number };
  pro: { monthly: number; yearly: number };
  premium: { monthly: number; yearly: number };
}

interface GiftKeyConfig {
  enabled: boolean;
  key: string;
  label: string;
  plan: Plan;
}

const DEFAULT_PRICING: PricingConfig = {
  basic: { monthly: 2900, yearly: 29000 },
  pro: { monthly: 5900, yearly: 59000 },
  premium: { monthly: 9900, yearly: 99000 },
};

const PLAN_META: Record<Plan, { label: string; icon: string; color: string; features: string[] }> = {
  basic: {
    label: "أساسي", icon: "🥉", color: "#CD7F32",
    features: ["إدارة الطابور", "تسجيل حتى 2 حلاقين", "إشعارات فورية", "دعم أساسي"],
  },
  pro: {
    label: "برو", icon: "🥈", color: "#A8A8A8",
    features: ["كل مميزات الأساسي", "حتى 5 حلاقين", "تحليلات متقدمة", "حجوزات مسبقة", "دعم أولوية"],
  },
  premium: {
    label: "مميز", icon: "🥇", color: "#FFD700",
    features: ["كل مميزات برو", "حلاقين غير محدودين", "لوحة تحكم متقدمة", "تقارير تفصيلية", "دعم VIP 24/7"],
  },
};

const API_URL = import.meta.env.VITE_API_URL || "";

export function BuyLicensePage() {
  const search = useSearch();
  const params = new URLSearchParams(search);
  const status = params.get("status");
  const checkoutId = params.get("checkout_id") || "";

  const [pricing, setPricing] = useState<PricingConfig>(DEFAULT_PRICING);
  const [selectedPlan, setSelectedPlan] = useState<Plan>("pro");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contacts, setContacts] = useState<{ telegram?: string; whatsapp?: string; instagram?: string }>({});
  const [giftKey, setGiftKey] = useState<GiftKeyConfig | null>(null);
  const [customerEmail, setCustomerEmail] = useState("");
  const [licenseKey, setLicenseKey] = useState<string | null>(null);
  const [keyCopied, setKeyCopied] = useState(false);
  const [keyLoading, setKeyLoading] = useState(false);

  useEffect(() => {
    supabase.from("platform_settings").select("key,value").in("key", ["pricing", "contacts", "gift_key"])
      .then(({ data }) => {
        if (!data) return;
        data.forEach(row => {
          if (row.key === "pricing" && row.value) setPricing(row.value as unknown as PricingConfig);
          if (row.key === "contacts" && row.value) setContacts(row.value as unknown as { telegram?: string; whatsapp?: string; instagram?: string });
          if (row.key === "gift_key") {
            const g = row.value as unknown as GiftKeyConfig;
            if (g?.enabled && g.key) setGiftKey(g);
          }
        });
      }).then(undefined, () => {});
  }, []);

  useEffect(() => {
    if (status !== "success" || !checkoutId) return;

    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout>;

    const poll = async (attempt: number) => {
      if (cancelled) return;
      setKeyLoading(true);
      try {
        const resp = await fetch(`${API_URL}/api/chargily/license?checkout_id=${encodeURIComponent(checkoutId)}`);
        if (!cancelled && resp.ok) {
          const data = await resp.json() as { key?: string };
          if (data.key) {
            setLicenseKey(data.key);
            setKeyLoading(false);
            return;
          }
        }
      } catch { /* network error — retry */ }
      if (!cancelled) {
        if (attempt < 6) {
          timerId = setTimeout(() => poll(attempt + 1), 3000);
        } else {
          setKeyLoading(false);
        }
      }
    };

    poll(0);

    return () => {
      cancelled = true;
      clearTimeout(timerId);
    };
  }, [status, checkoutId]);

  const handleCopyKey = () => {
    if (!licenseKey) return;
    navigator.clipboard.writeText(licenseKey).then(() => {
      setKeyCopied(true);
      setTimeout(() => setKeyCopied(false), 2500);
    });
  };

  const handleBuy = async () => {
    setLoading(true);
    setError(null);
    try {
      const origin = window.location.origin + (import.meta.env.BASE_URL || "").replace(/\/$/, "");
      const resp = await fetch(`${API_URL}/api/chargily/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: selectedPlan,
          successUrl: `${origin}/buy-license?status=success&plan=${selectedPlan}`,
          failureUrl: `${origin}/buy-license?status=failed`,
          customerEmail: customerEmail.trim() || undefined,
        }),
      });
      const data = await resp.json() as { checkout_url?: string; error?: string };
      if (!resp.ok || !data.checkout_url) throw new Error(data.error || "فشل إنشاء الدفع");
      window.location.href = data.checkout_url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ، حاول مجدداً");
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-dark)", padding: "40px 24px" }}>
      <div style={{ maxWidth: "860px", margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <Link href="/">
            <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", cursor: "pointer", marginBottom: "20px" }}>
              <div style={{
                width: 40, height: 40, background: "linear-gradient(135deg, #F0C060, #C9982A)",
                borderRadius: "12px", display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "1.2rem", fontWeight: 900, color: "#0F0F14",
              }}>ن</div>
              <span style={{
                fontSize: "1.2rem", fontWeight: 800,
                background: "linear-gradient(135deg, #F0C060, #C9982A)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
              }}>NawbaTak</span>
            </div>
          </Link>
          <h1 style={{ fontSize: "2rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "8px" }}>
            🔑 اشترِ مفتاح ترخيص
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "1rem" }}>
            اختر الخطة المناسبة لصالونك وابدأ العمل فوراً
          </p>
        </div>

        <AnimatePresence>
          {status === "success" && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              style={{ padding: "24px 28px", borderRadius: "14px", marginBottom: "28px", background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.3)", textAlign: "center" }}>
              <div style={{ fontSize: "2.5rem", marginBottom: "8px" }}>🎉</div>
              <h3 style={{ color: "#4ade80", fontWeight: 800, margin: "0 0 6px" }}>تم الدفع بنجاح!</h3>

              {keyLoading && !licenseKey && (
                <p style={{ color: "var(--text-secondary)", margin: "0 0 12px", fontSize: "0.9rem" }}>
                  جاري استرجاع مفتاح الترخيص...
                </p>
              )}

              {licenseKey && (
                <div style={{ margin: "16px 0" }}>
                  <p style={{ color: "var(--text-secondary)", margin: "0 0 12px", fontSize: "0.9rem" }}>
                    مفتاح الترخيص الخاص بك — انسخه واحتفظ به
                  </p>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "10px", flexWrap: "wrap" }}>
                    <code style={{
                      padding: "10px 18px", borderRadius: "10px", background: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(74,222,128,0.4)", color: "#4ade80",
                      fontFamily: "monospace", letterSpacing: "2px", fontSize: "1.05rem", fontWeight: 700,
                    }}>{licenseKey}</code>
                    <button
                      onClick={handleCopyKey}
                      style={{
                        padding: "10px 18px", borderRadius: "10px", border: "1px solid rgba(74,222,128,0.4)",
                        background: keyCopied ? "rgba(74,222,128,0.15)" : "transparent",
                        cursor: "pointer", color: "#4ade80", fontSize: "0.85rem", fontWeight: 700,
                        fontFamily: "inherit", transition: "all 0.2s",
                      }}
                    >
                      {keyCopied ? "✓ تم النسخ" : "📋 نسخ"}
                    </button>
                  </div>
                </div>
              )}

              {!keyLoading && !licenseKey && (
                <p style={{ color: "var(--text-secondary)", margin: "0 0 12px", fontSize: "0.9rem" }}>
                  سيظهر مفتاحك هنا خلال لحظات. إن لم يظهر، تواصل مع الدعم.
                </p>
              )}

              <Link href="/login">
                <button style={{ padding: "10px 24px", borderRadius: "10px", border: "none", cursor: "pointer", background: "#4ade80", color: "#0F0F14", fontWeight: 700, fontFamily: "inherit", marginTop: "12px" }}>
                  سجّل الآن بمفتاحك
                </button>
              </Link>
            </motion.div>
          )}
          {status === "failed" && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
              style={{ padding: "16px 20px", borderRadius: "12px", marginBottom: "24px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.3)", color: "#f87171", textAlign: "center" }}>
              ❌ فشل الدفع. حاول مجدداً أو تواصل معنا.
            </motion.div>
          )}
        </AnimatePresence>

        {/* Gift key banner */}
        {giftKey && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
            style={{ marginBottom: "28px", padding: "16px 20px", borderRadius: "14px", background: "rgba(201,152,42,0.08)", border: "1px solid var(--border-gold)" }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: "14px" }}>
              <span style={{ fontSize: "2rem", flexShrink: 0 }}>🎁</span>
              <div style={{ flex: 1 }}>
                <div style={{ color: "var(--gold)", fontWeight: 800, fontSize: "1rem", marginBottom: "4px" }}>{giftKey.label}</div>
                <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", margin: "0 0 10px" }}>
                  يمكنك استخدام هذا المفتاح مجاناً عند التسجيل — انسخه واحتفظ به
                </p>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <code style={{
                    padding: "6px 12px", borderRadius: "8px", background: "rgba(255,255,255,0.06)",
                    border: "1px solid var(--border-subtle)", color: "var(--text-primary)",
                    fontFamily: "monospace", letterSpacing: "1px", fontSize: "0.9rem",
                  }}>{giftKey.key}</code>
                  <button
                    onClick={() => navigator.clipboard.writeText(giftKey.key)}
                    style={{ padding: "6px 12px", borderRadius: "8px", border: "1px solid var(--border-gold)", background: "transparent", cursor: "pointer", color: "var(--gold)", fontSize: "0.75rem", fontWeight: 600 }}
                  >📋 نسخ</button>
                  <Link href="/login">
                    <button style={{ padding: "6px 12px", borderRadius: "8px", border: "none", background: "var(--gold)", cursor: "pointer", color: "#1A1A24", fontSize: "0.75rem", fontWeight: 700 }}>
                      سجّل الآن ←
                    </button>
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px", marginBottom: "32px" }}>
          {(["basic", "pro", "premium"] as Plan[]).map(plan => {
            const meta = PLAN_META[plan];
            const isSelected = selectedPlan === plan;
            return (
              <motion.div key={plan}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                onClick={() => setSelectedPlan(plan)}
                style={{
                  borderRadius: "16px", padding: "24px",
                  border: `2px solid ${isSelected ? meta.color : "var(--border-subtle)"}`,
                  background: isSelected ? `${meta.color}10` : "rgba(255,255,255,0.03)",
                  cursor: "pointer", transition: "all 0.2s", position: "relative",
                }}
              >
                {plan === "pro" && (
                  <div style={{
                    position: "absolute", top: "-10px", insetInlineStart: "50%", transform: "translateX(-50%)",
                    background: meta.color, color: "#0F0F14", fontWeight: 700, fontSize: "0.7rem",
                    padding: "2px 10px", borderRadius: "20px",
                  }}>الأكثر مبيعاً</div>
                )}
                <div style={{ fontSize: "2rem", marginBottom: "8px" }}>{meta.icon}</div>
                <h3 style={{ color: meta.color, fontWeight: 800, fontSize: "1.1rem", margin: "0 0 4px" }}>خطة {meta.label}</h3>
                <div style={{ color: "var(--text-primary)", fontWeight: 800, fontSize: "1.5rem", marginBottom: "16px" }}>
                  {pricing[plan].monthly.toLocaleString("ar-DZ")}
                  <span style={{ color: "var(--text-muted)", fontSize: "0.85rem", fontWeight: 400 }}> د.ج/شهر</span>
                </div>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "8px" }}>
                  {meta.features.map(f => (
                    <li key={f} style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                      <span style={{ color: meta.color, fontSize: "0.8rem", flexShrink: 0 }}>✓</span> {f}
                    </li>
                  ))}
                </ul>
                {isSelected && (
                  <div style={{ marginTop: "14px", padding: "6px", borderRadius: "8px", border: `1px solid ${meta.color}`, color: meta.color, fontSize: "0.8rem", textAlign: "center", fontWeight: 700 }}>✓ محدد</div>
                )}
              </motion.div>
            );
          })}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px", alignItems: "center" }}>
          <div style={{ width: "100%", maxWidth: "420px" }}>
            <label style={{ display: "block", color: "var(--text-secondary)", fontSize: "0.85rem", marginBottom: "6px", fontWeight: 600 }}>
              📧 بريدك الإلكتروني (اختياري — لاستلام المفتاح)
            </label>
            <input
              type="email"
              value={customerEmail}
              onChange={e => setCustomerEmail(e.target.value)}
              placeholder="example@email.com"
              dir="ltr"
              style={{
                width: "100%", padding: "12px 14px", borderRadius: "10px",
                border: "1px solid var(--border-subtle)", background: "rgba(255,255,255,0.04)",
                color: "var(--text-primary)", fontSize: "0.95rem", fontFamily: "inherit",
                outline: "none", boxSizing: "border-box",
              }}
            />
          </div>

          {error && (
            <div style={{ padding: "12px 20px", borderRadius: "10px", width: "100%", maxWidth: "420px", background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", color: "#f87171", fontSize: "0.88rem", textAlign: "center" }}>
              ❌ {error}
            </div>
          )}
          <button onClick={handleBuy} disabled={loading} className="gold-btn"
            style={{ padding: "16px 48px", fontSize: "1.05rem", borderRadius: "12px", fontWeight: 700, opacity: loading ? 0.7 : 1, minWidth: "280px" }}>
            {loading ? "جاري التحويل إلى بوابة الدفع..." : `💳 ادفع ${pricing[selectedPlan].monthly.toLocaleString("ar-DZ")} د.ج عبر Chargily`}
          </button>

          {/* Contact options — always shown */}
          <div style={{ marginTop: "8px", padding: "16px 20px", borderRadius: "12px", width: "100%", maxWidth: "420px", background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-subtle)", textAlign: "center" }}>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", margin: "0 0 10px" }}>
              أو تواصل معنا مباشرة للحصول على مفتاح:
            </p>
            <div style={{ display: "flex", gap: "8px", justifyContent: "center", flexWrap: "wrap" }}>
              {contacts.telegram ? (
                <a href={contacts.telegram} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", gap: "5px", padding: "7px 14px", borderRadius: "8px", textDecoration: "none", background: "rgba(37,211,102,0.08)", border: "1px solid rgba(37,211,102,0.25)", color: "#25D366", fontSize: "0.82rem", fontWeight: 600 }}>✈️ تيليغرام</a>
              ) : null}
              {contacts.whatsapp ? (
                <a href={`https://wa.me/${contacts.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", gap: "5px", padding: "7px 14px", borderRadius: "8px", textDecoration: "none", background: "rgba(37,211,102,0.08)", border: "1px solid rgba(37,211,102,0.25)", color: "#25D366", fontSize: "0.82rem", fontWeight: 600 }}>📱 واتساب</a>
              ) : null}
              {contacts.instagram ? (
                <a href={contacts.instagram} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", gap: "5px", padding: "7px 14px", borderRadius: "8px", textDecoration: "none", background: "rgba(225,48,108,0.08)", border: "1px solid rgba(225,48,108,0.25)", color: "#E1306C", fontSize: "0.82rem", fontWeight: 600 }}>📸 إنستغرام</a>
              ) : null}
              {!contacts.telegram && !contacts.whatsapp && !contacts.instagram && (
                <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>سيتم إضافة وسائل التواصل قريباً</span>
              )}
            </div>
          </div>

          <Link href="/login">
            <span style={{ color: "var(--text-muted)", fontSize: "0.82rem", cursor: "pointer", textDecoration: "underline" }}>
              لديك مفتاح ترخيص؟ سجّل هنا
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
