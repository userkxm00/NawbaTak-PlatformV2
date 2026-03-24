import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";
import type { Database } from "@workspace/types";

type Subscription = Database["public"]["Tables"]["subscriptions"]["Row"];
type Plan = Database["public"]["Enums"]["subscription_plan"];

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

const PLAN_LABEL: Record<Plan, string> = {
  trial: "تجريبي",
  basic: "أساسي",
  pro: "احترافي",
  premium: "مميز",
};

export function SubscriptionPage() {
  const { salon, salonId } = useDashboard();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!salonId) { setLoading(false); return; }
    supabase
      .from("subscriptions")
      .select("*")
      .eq("salon_id", salonId)
      .order("started_at", { ascending: false })
      .then(({ data }) => { setSubscriptions(data ?? []); setLoading(false); });
  }, [salonId]);

  const currentPlan = salon?.subscription_plan ?? "trial";
  const trialEnds = salon?.trial_ends_at ? new Date(salon.trial_ends_at) : null;
  const subEnds = salon?.subscription_ends_at ? new Date(salon.subscription_ends_at) : null;
  const isActive = subEnds ? subEnds > new Date() : trialEnds ? trialEnds > new Date() : false;

  return (
    <DashboardShell>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>💎 الاشتراك</h1>

          <div className="glass-card" style={{ padding: "18px 22px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px", marginTop: "16px" }}>
            <div>
              <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "4px" }}>خطتك الحالية</div>
              <div style={{ fontWeight: 800, fontSize: "1.2rem", color: "var(--gold)" }}>
                {PLAN_LABEL[currentPlan]}
                <span style={{
                  marginInlineStart: "10px", fontSize: "0.7rem", padding: "2px 8px", borderRadius: "20px",
                  background: isActive ? "rgba(29,158,117,0.15)" : "rgba(248,113,113,0.15)",
                  color: isActive ? "#4ade80" : "#f87171",
                }}>
                  {isActive ? "نشط" : "منتهي"}
                </span>
              </div>
              {trialEnds && currentPlan === "trial" && (
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "4px" }}>
                  ينتهي التجريب: {trialEnds.toLocaleDateString("ar-DZ")}
                </div>
              )}
              {subEnds && currentPlan !== "trial" && (
                <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: "4px" }}>
                  تجديد في: {subEnds.toLocaleDateString("ar-DZ")}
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
                    style={{
                      width: "100%", padding: "11px", borderRadius: "10px", cursor: "pointer",
                      background: plan.recommended ? "linear-gradient(135deg, var(--gold-light), var(--gold))" : "rgba(201,152,42,0.1)",
                      border: plan.recommended ? "none" : "1px solid rgba(201,152,42,0.25)",
                      color: plan.recommended ? "#1A1A24" : "var(--gold)",
                      fontWeight: 700, fontFamily: "inherit", fontSize: "0.88rem",
                    }}
                    onClick={() => alert("سيتم ربط Chargily Pay قريباً لإتمام عملية الدفع")}
                  >
                    {currentPlan === "trial" ? "اشترك الآن" : "ترقية"}
                  </button>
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
                    <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{PLAN_LABEL[sub.plan]}</div>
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
