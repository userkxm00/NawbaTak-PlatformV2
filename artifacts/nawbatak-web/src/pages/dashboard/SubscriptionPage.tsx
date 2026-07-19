import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";
import { useAuth } from "../../contexts/AuthContext";
import type { Database } from "@workspace/types";

const API_URL = import.meta.env.VITE_API_URL || "";

type Subscription = Database["public"]["Tables"]["subscriptions"]["Row"];
type Plan = Database["public"]["Enums"]["subscription_plan"];

interface LicenseKey {
  id: string;
  key: string;
  plan: string;
  duration_days: number | null;
  is_lifetime: boolean;
  created_at: string;
}

const PLANS: { id: Plan; name: string; priceMonthly: number; priceYearly: number; features: string[]; recommended?: boolean }[] = [
  {
    id: "basic",
    name: "أساسي",
    priceMonthly: 1990,
    priceYearly: 19900,
    features: ["حلاق واحد", "طابور مباشر", "مواعيد غير محدودة", "إشعارات واتساب"],
  },
  {
    id: "pro",
    name: "احترافي",
    priceMonthly: 3990,
    priceYearly: 39900,
    features: ["حتى 3 حلاقين", "كل مزايا الأساسي", "إحصاءات متقدمة", "تخصيص الصفحة", "دعم أولوية"],
    recommended: true,
  },
  {
    id: "premium",
    name: "مميز",
    priceMonthly: 7990,
    priceYearly: 79900,
    features: ["حلاقون غير محدودين", "كل مزايا الاحترافي", "تقارير مخصصة", "مدير حساب مخصص"],
  },
];

const PLAN_LABEL: Record<string, string> = {
  trial: "تجريبي",
  basic: "أساسي",
  pro: "احترافي",
  premium: "مميز",
};

function daysRemaining(date: Date): number {
  return Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export function SubscriptionPage() {
  const { salon, salonId } = useDashboard();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [licenseKey, setLicenseKey] = useState<LicenseKey | null>(null);
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!salonId) { setLoading(false); return; }

    Promise.all([
      supabase
        .from("subscriptions")
        .select("*")
        .eq("salon_id", salonId)
        .order("started_at", { ascending: false }),
      salon?.license_key_id
        ? supabase
            .from("license_keys")
            .select("id, key, plan, duration_days, is_lifetime, created_at")
            .eq("id", salon.license_key_id)
            .single()
        : Promise.resolve({ data: null }),
    ]).then(([subRes, keyRes]) => {
      setSubscriptions(subRes.data ?? []);
      setLicenseKey((keyRes.data as LicenseKey | null) ?? null);
      setLoading(false);
    });
  }, [salonId, salon?.license_key_id]);

  const currentPlan = salon?.subscription_plan ?? "trial";
  const trialEnds = salon?.trial_ends_at ? new Date(salon.trial_ends_at) : null;
  const subEnds = salon?.subscription_ends_at ? new Date(salon.subscription_ends_at) : null;
  const isLifetime = licenseKey?.is_lifetime ?? false;
  const isActive = isLifetime || (subEnds ? subEnds > new Date() : trialEnds ? trialEnds > new Date() : false);
  const [upgradeLoading, setUpgradeLoading] = useState<string | null>(null);
  const [upgradeError, setUpgradeError] = useState<string | null>(null);
  const { user } = useAuth();

  const handleUpgrade = async (planId: Plan) => {
    setUpgradeError(null);
    setUpgradeLoading(planId);
    try {
      const selectedPlan = PLANS.find(p => p.id === planId);
      if (!selectedPlan) throw new Error("Invalid plan");

      const price = billing === "monthly" ? selectedPlan.priceMonthly : selectedPlan.priceYearly;
      const origin = window.location.origin;

      const resp = await fetch(`${API_URL}/api/chargily/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: planId,
          billing_cycle: billing,
          amount: price,
          customerEmail: user?.email || "",
          salon_id: salonId,
          successUrl: `${origin}/dashboard/subscription?status=success&plan=${planId}`,
          failureUrl: `${origin}/dashboard/subscription?status=failed`,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || "Checkout failed");
      if (data.checkout_url) {
        window.location.href = data.checkout_url;
      } else {
        throw new Error("No checkout URL received");
      }
    } catch (err: any) {
      setUpgradeError(err.message || "فشل في إنشاء جلسة الدفع");
    } finally {
      setUpgradeLoading(null);
    }
  };

  const expiryDate = currentPlan !== "trial" ? subEnds : trialEnds;
  const daysLeft = expiryDate && !isLifetime ? daysRemaining(expiryDate) : null;
  const nearExpiry = daysLeft !== null && daysLeft > 0 && daysLeft <= 30;
  const expired = daysLeft !== null && daysLeft <= 0;

  return (
    <DashboardShell>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>💎 الاشتراك</h1>

          {/* Expiry warning banner */}
          {nearExpiry && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                marginBottom: "14px", padding: "12px 18px", borderRadius: "12px",
                background: "rgba(251,191,36,0.12)", border: "1px solid rgba(251,191,36,0.35)",
                display: "flex", alignItems: "center", gap: "10px",
              }}
            >
              <span style={{ fontSize: "1.3rem" }}>⚠️</span>
              <div>
                <div style={{ fontWeight: 700, color: "#fbbf24", fontSize: "0.9rem" }}>اشتراكك يقترب من الانتهاء</div>
                <div style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "2px" }}>
                  متبقٍ <strong style={{ color: "#fbbf24" }}>{daysLeft} يوم</strong> — جدّد اشتراكك لتجنب انقطاع الخدمة
                </div>
              </div>
            </motion.div>
          )}

          {expired && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              style={{
                marginBottom: "14px", padding: "12px 18px", borderRadius: "12px",
                background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)",
                display: "flex", alignItems: "center", gap: "10px",
              }}
            >
              <span style={{ fontSize: "1.3rem" }}>🔴</span>
              <div>
                <div style={{ fontWeight: 700, color: "#f87171", fontSize: "0.9rem" }}>انتهى اشتراكك</div>
                <div style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "2px" }}>
                  يرجى تجديد الاشتراك لاستعادة الوصول الكامل لمزايا الصالون
                </div>
              </div>
            </motion.div>
          )}

          {/* Current plan card */}
          <div className="glass-card" style={{ padding: "18px 22px", display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "12px", marginTop: "16px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              <div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "4px" }}>خطتك الحالية</div>
                <div style={{ fontWeight: 800, fontSize: "1.2rem", color: "var(--gold)" }}>
                  {PLAN_LABEL[currentPlan] ?? currentPlan}
                  <span style={{
                    marginInlineStart: "10px", fontSize: "0.7rem", padding: "2px 8px", borderRadius: "20px",
                    background: isActive ? "rgba(29,158,117,0.15)" : "rgba(248,113,113,0.15)",
                    color: isActive ? "#4ade80" : "#f87171",
                  }}>
                    {isLifetime ? "مدى الحياة" : isActive ? "نشط" : "منتهي"}
                  </span>
                </div>
              </div>

              {/* License key badge */}
              {licenseKey && (
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>مفتاح الترخيص:</span>
                  <code style={{
                    fontSize: "0.78rem", letterSpacing: "1px", padding: "2px 8px", borderRadius: "6px",
                    background: "rgba(201,152,42,0.1)", border: "1px solid rgba(201,152,42,0.2)",
                    color: "var(--gold)",
                  }}>
                    {licenseKey.key.slice(0, -4).replace(/[A-Z0-9]/g, "•") + licenseKey.key.slice(-4)}
                  </code>
                </div>
              )}

              {/* Expiry info */}
              {isLifetime ? (
                <div style={{ fontSize: "0.8rem", color: "#4ade80", display: "flex", alignItems: "center", gap: "6px" }}>
                  <span>♾️</span> اشتراك مدى الحياة — لا ينتهي أبداً
                </div>
              ) : expiryDate && (
                <div style={{ fontSize: "0.8rem", color: nearExpiry || expired ? (expired ? "#f87171" : "#fbbf24") : "var(--text-muted)" }}>
                  {currentPlan === "trial" ? "ينتهي التجريب:" : "ينتهي الاشتراك:"}
                  {" "}<strong>{expiryDate.toLocaleDateString("ar-DZ")}</strong>
                  {daysLeft !== null && daysLeft > 0 && (
                    <span style={{ marginInlineStart: "8px", fontSize: "0.75rem", opacity: 0.85 }}>
                      ({daysLeft} يوم متبقٍ)
                    </span>
                  )}
                </div>
              )}
            </div>

            <div style={{
              padding: "8px 16px", borderRadius: "10px",
              background: "rgba(201,152,42,0.1)", border: "1px solid rgba(201,152,42,0.2)",
              color: "var(--gold)", fontSize: "0.82rem",
            }}>
              💳 الدفع عبر Chargily Pay
            </div>
          </div>
        </motion.div>

        <div style={{ display: "flex", justifyContent: "center", marginBottom: "24px" }}>
          <div style={{ display: "flex", background: "rgba(255,255,255,0.05)", borderRadius: "10px", padding: "3px" }}>
            {(["monthly", "yearly"] as const).map(b => (
              <button key={b} onClick={() => setBilling(b)} style={{
                padding: "7px 20px", borderRadius: "8px", cursor: "pointer", border: "none",
                fontFamily: "inherit", fontSize: "0.85rem",
                background: billing === b ? "rgba(201,152,42,0.15)" : "transparent",
                color: billing === b ? "var(--gold)" : "var(--text-muted)",
                fontWeight: billing === b ? 700 : 400,
              }}>
                {b === "monthly" ? "شهري" : "سنوي (وفّر 17%)"}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "16px", marginBottom: "32px" }}>
          {PLANS.map((plan, i) => {
            const isCurrent = plan.id === currentPlan;
            const price = billing === "monthly" ? plan.priceMonthly : plan.priceYearly;
            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
                style={{
                  padding: "24px", borderRadius: "18px",
                  background: plan.recommended
                    ? "linear-gradient(145deg, rgba(201,152,42,0.12), rgba(201,152,42,0.05))"
                    : "rgba(26,26,36,0.8)",
                  border: `1px solid ${plan.recommended ? "rgba(201,152,42,0.4)" : isCurrent ? "rgba(201,152,42,0.2)" : "var(--border-subtle)"}`,
                  position: "relative",
                }}
              >
                {plan.recommended && (
                  <div style={{
                    position: "absolute", top: "-10px", insetInlineStart: "50%", transform: "translateX(-50%)",
                    background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
                    color: "#1A1A24", fontSize: "0.7rem", fontWeight: 800, padding: "2px 12px", borderRadius: "20px",
                    whiteSpace: "nowrap",
                  }}>
                    ⭐ الأكثر شيوعاً
                  </div>
                )}
                <div style={{ marginBottom: "8px" }}>
                  <div style={{ fontWeight: 800, fontSize: "1.1rem", color: "var(--text-primary)" }}>{plan.name}</div>
                  <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "var(--gold)", marginTop: "8px" }}>
                    {price.toLocaleString()} <span style={{ fontSize: "0.9rem", fontWeight: 400, color: "var(--text-muted)" }}>د.ج/{billing === "monthly" ? "شهر" : "سنة"}</span>
                  </div>
                </div>
                <ul style={{ listStyle: "none", marginBottom: "20px", display: "flex", flexDirection: "column", gap: "8px" }}>
                  {plan.features.map((f, fi) => (
                    <li key={fi} style={{ display: "flex", gap: "8px", fontSize: "0.83rem", color: "var(--text-secondary)" }}>
                      <span style={{ color: "var(--gold)", flexShrink: 0 }}>✓</span> {f}
                    </li>
                  ))}
                </ul>
                {isCurrent ? (
                  <div style={{
                    textAlign: "center", padding: "10px", borderRadius: "10px",
                    background: "rgba(201,152,42,0.1)", border: "1px solid rgba(201,152,42,0.2)",
                    color: "var(--gold)", fontSize: "0.85rem", fontWeight: 700,
                  }}>
                    ✓ خطتك الحالية
                  </div>
                ) : (
                  <button
                    disabled={upgradeLoading === plan.id}
                    style={{
                      width: "100%", padding: "11px", borderRadius: "10px", cursor: upgradeLoading === plan.id ? "not-allowed" : "pointer",
                      background: plan.recommended ? "linear-gradient(135deg, var(--gold-light), var(--gold))" : "rgba(201,152,42,0.1)",
                      border: plan.recommended ? "none" : "1px solid rgba(201,152,42,0.25)",
                      color: plan.recommended ? "#1A1A24" : "var(--gold)",
                      fontWeight: 700, fontFamily: "inherit", fontSize: "0.88rem",
                      opacity: upgradeLoading === plan.id ? 0.6 : 1,
                    }}
                    onClick={() => handleUpgrade(plan.id)}
                  >
                    {upgradeLoading === plan.id ? "جارٍ التحويل..." : currentPlan === "trial" ? "اشترك الآن" : "ترقية"}
                  </button>
                )}
                {upgradeError && plan.id === upgradeLoading && (
                  <p style={{ color: "#f87171", fontSize: "0.75rem", marginTop: "6px", textAlign: "center" }}>{upgradeError}</p>
                )}
              </motion.div>
            );
          })}
        </div>

        <div className="glass-card" style={{ padding: "20px" }}>
          <h2 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "16px", color: "var(--text-primary)" }}>📜 سجل المدفوعات</h2>
          {loading ? (
            <div style={{ textAlign: "center", padding: "20px", color: "var(--text-muted)", fontSize: "0.85rem" }}>جار التحميل...</div>
          ) : subscriptions.length === 0 ? (
            <div style={{ textAlign: "center", padding: "20px", color: "var(--text-muted)", fontSize: "0.85rem" }}>لا توجد مدفوعات سابقة</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {subscriptions.map(sub => (
                <div key={sub.id} style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  padding: "12px 14px", borderRadius: "10px",
                  background: "rgba(255,255,255,0.02)", border: "1px solid var(--border-subtle)",
                }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{PLAN_LABEL[sub.plan] ?? sub.plan}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                      {new Date(sub.started_at).toLocaleDateString("ar-DZ")}
                      {sub.ends_at && ` — ${new Date(sub.ends_at).toLocaleDateString("ar-DZ")}`}
                    </div>
                  </div>
                  <div style={{ textAlign: "end" }}>
                    <div style={{ fontWeight: 700, color: "var(--gold)", fontSize: "0.9rem" }}>{sub.price_dzd.toLocaleString()} د.ج</div>
                    <div style={{
                      fontSize: "0.7rem", padding: "2px 8px", borderRadius: "20px",
                      background: sub.status === "active" ? "rgba(29,158,117,0.15)" : "rgba(255,255,255,0.06)",
                      color: sub.status === "active" ? "#4ade80" : "var(--text-muted)",
                    }}>
                      {sub.status === "active" ? "نشط" : sub.status === "expired" ? "منتهي" : "ملغي"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardShell>
  );
}
