import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { AdminShell } from "../../components/admin/AdminShell";

type Plan = "basic" | "pro" | "premium";
type Cycle = "monthly" | "yearly";

interface PricingConfig {
  basic: { monthly: number; yearly: number };
  pro: { monthly: number; yearly: number };
  premium: { monthly: number; yearly: number };
}

const DEFAULT_PRICING: PricingConfig = {
  basic: { monthly: 2900, yearly: 29000 },
  pro: { monthly: 5900, yearly: 59000 },
  premium: { monthly: 9900, yearly: 99000 },
};

const PLAN_LABELS: Record<Plan, string> = { basic: "أساسي", pro: "برو", premium: "مميز" };
const PLAN_ICONS: Record<Plan, string> = { basic: "🥉", pro: "🥈", premium: "🥇" };
const CYCLE_LABELS: Record<Cycle, string> = { monthly: "شهري", yearly: "سنوي" };

export function AdminSettingsPage() {
  const [pricing, setPricing] = useState<PricingConfig>(DEFAULT_PRICING);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase.from("platform_settings").select("value").eq("key", "pricing_config").single()
      .then(({ data }) => {
        if (data?.value && typeof data.value === "object" && !Array.isArray(data.value)) {
          setPricing(data.value as unknown as PricingConfig);
        }
        setLoading(false);
      });
  }, []);

  const updatePrice = (plan: Plan, cycle: Cycle, value: string) => {
    const num = parseInt(value) || 0;
    setPricing(prev => ({ ...prev, [plan]: { ...prev[plan], [cycle]: num } }));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    const { error: upsertErr } = await supabase.from("platform_settings").upsert({
      key: "pricing_config",
      value: pricing as unknown as import("@workspace/types").Json,
      updated_at: new Date().toISOString(),
    }, { onConflict: "key" });
    if (upsertErr) setError(upsertErr.message);
    else setSaved(true);
    setSaving(false);
  };

  if (loading) return (
    <AdminShell>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid rgba(255,107,107,0.3)", borderTopColor: "#ff6b6b", animation: "spin 0.8s linear infinite" }} />
      </div>
    </AdminShell>
  );

  return (
    <AdminShell>
      <div style={{ maxWidth: "700px" }}>
        <div style={{ marginBottom: "28px" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>إعدادات المنصة</h1>
          <p style={{ color: "var(--text-muted)", margin: "4px 0 0", fontSize: "0.9rem" }}>تسعير الاشتراكات حسب الخطة ودورة الفوترة</p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {(["basic", "pro", "premium"] as Plan[]).map(plan => (
            <motion.div key={plan} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
              className="glass-card" style={{ padding: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
                <span style={{ fontSize: "1.5rem" }}>{PLAN_ICONS[plan]}</span>
                <span style={{ fontWeight: 700, fontSize: "1.1rem", color: "var(--gold)" }}>خطة {PLAN_LABELS[plan]}</span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                {(["monthly", "yearly"] as Cycle[]).map(cycle => (
                  <div key={cycle}>
                    <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "6px" }}>
                      {CYCLE_LABELS[cycle]} (د.ج)
                    </label>
                    <div style={{ position: "relative" }}>
                      <input
                        type="number"
                        value={pricing[plan][cycle]}
                        onChange={e => updatePrice(plan, cycle, e.target.value)}
                        min={0}
                        style={{
                          width: "100%", padding: "10px 14px", paddingInlineEnd: "40px",
                          borderRadius: "10px", background: "rgba(255,255,255,0.05)",
                          border: "1px solid var(--border-subtle)", color: "var(--text-primary)",
                          fontFamily: "inherit", fontSize: "1rem", fontWeight: 700, outline: "none",
                          boxSizing: "border-box",
                        }}
                      />
                      <span style={{ position: "absolute", insetInlineEnd: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: "0.75rem", pointerEvents: "none" }}>
                        DZD
                      </span>
                    </div>
                    {cycle === "yearly" && pricing[plan].monthly > 0 && (
                      <div style={{ fontSize: "0.72rem", color: "#4ade80", marginTop: "4px" }}>
                        وفر {Math.round((1 - pricing[plan].yearly / (pricing[plan].monthly * 12)) * 100)}% مع السنوي
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          ))}

          {error && (
            <div style={{ padding: "12px 16px", borderRadius: "10px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#f87171", fontSize: "0.9rem" }}>
              ❌ {error}
            </div>
          )}

          {saved && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              style={{ padding: "12px 16px", borderRadius: "10px", background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ade80", fontSize: "0.9rem", fontWeight: 600 }}>
              ✅ تم حفظ إعدادات التسعير بنجاح
            </motion.div>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            style={{
              padding: "14px", borderRadius: "12px", border: "none", cursor: "pointer",
              background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
              color: "#1A1A24", fontFamily: "inherit", fontWeight: 700, fontSize: "1rem",
              opacity: saving ? 0.6 : 1,
            }}
          >
            {saving ? "جارٍ الحفظ..." : "💾 حفظ إعدادات التسعير"}
          </button>
        </div>
      </div>
    </AdminShell>
  );
}
