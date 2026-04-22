import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { AdminShell } from "../../components/admin/AdminShell";
import { callAdminApi } from "../../lib/adminApi";

type Plan = "basic" | "pro" | "premium";
type Cycle = "monthly" | "yearly";

interface PricingConfig {
  basic: { monthly: number; yearly: number };
  pro: { monthly: number; yearly: number };
  premium: { monthly: number; yearly: number };
}

interface ContactsConfig {
  telegram: string;
  whatsapp: string;
  instagram: string;
}

const DEFAULT_PRICING: PricingConfig = {
  basic: { monthly: 2900, yearly: 29000 },
  pro: { monthly: 5900, yearly: 59000 },
  premium: { monthly: 9900, yearly: 99000 },
};

const DEFAULT_CONTACTS: ContactsConfig = { telegram: "", whatsapp: "", instagram: "" };

const PLAN_LABELS: Record<Plan, string> = { basic: "أساسي", pro: "برو", premium: "مميز" };
const PLAN_ICONS: Record<Plan, string> = { basic: "🥉", pro: "🥈", premium: "🥇" };
const CYCLE_LABELS: Record<Cycle, string> = { monthly: "شهري", yearly: "سنوي" };

export function AdminSettingsPage() {
  const [pricing, setPricing] = useState<PricingConfig>(DEFAULT_PRICING);
  const [contacts, setContacts] = useState<ContactsConfig>(DEFAULT_CONTACTS);
  const [loading, setLoading] = useState(true);
  const [savingPricing, setSavingPricing] = useState(false);
  const [savingContacts, setSavingContacts] = useState(false);
  const [savedPricing, setSavedPricing] = useState(false);
  const [savedContacts, setSavedContacts] = useState(false);
  const [errorPricing, setErrorPricing] = useState<string | null>(null);
  const [errorContacts, setErrorContacts] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      callAdminApi<PricingConfig | null>("settings/get"),
      callAdminApi<ContactsConfig | null>("settings/get-contacts"),
    ]).then(([p, c]) => {
      if (p && typeof p === "object" && !Array.isArray(p)) setPricing(p as PricingConfig);
      if (c && typeof c === "object") setContacts(c as ContactsConfig);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const updatePrice = (plan: Plan, cycle: Cycle, value: string) => {
    const num = parseInt(value) || 0;
    setPricing(prev => ({ ...prev, [plan]: { ...prev[plan], [cycle]: num } }));
    setSavedPricing(false);
  };

  const handleSavePricing = async () => {
    setSavingPricing(true);
    setErrorPricing(null);
    try {
      await callAdminApi("settings/update", { value: pricing });
      setSavedPricing(true);
    } catch (e) {
      setErrorPricing(e instanceof Error ? e.message : "فشل الحفظ");
    }
    setSavingPricing(false);
  };

  const handleSaveContacts = async () => {
    setSavingContacts(true);
    setErrorContacts(null);
    try {
      await callAdminApi("settings/update-contacts", { value: contacts });
      setSavedContacts(true);
    } catch (e) {
      setErrorContacts(e instanceof Error ? e.message : "فشل الحفظ");
    }
    setSavingContacts(false);
  };

  if (loading) return (
    <AdminShell>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid rgba(255,107,107,0.3)", borderTopColor: "#ff6b6b", animation: "spin 0.8s linear infinite" }} />
      </div>
    </AdminShell>
  );

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "10px 14px",
    borderRadius: "10px", background: "rgba(255,255,255,0.05)",
    border: "1px solid var(--border-subtle)", color: "var(--text-primary)",
    fontFamily: "inherit", fontSize: "0.95rem", outline: "none",
    boxSizing: "border-box", transition: "border-color 0.2s",
  };

  return (
    <AdminShell>
      <div style={{ maxWidth: "700px", display: "flex", flexDirection: "column", gap: "32px" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0 0 4px" }}>⚙️ إعدادات المنصة</h1>
          <p style={{ color: "var(--text-muted)", margin: 0, fontSize: "0.9rem" }}>التسعير ومعلومات التواصل</p>
        </div>

        {/* ── Pricing Section ─────────────────────── */}
        <section style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", margin: 0, borderBottom: "1px solid var(--border-subtle)", paddingBottom: "10px" }}>
            💎 تسعير الاشتراكات
          </h2>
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
                        type="number" value={pricing[plan][cycle]}
                        onChange={e => updatePrice(plan, cycle, e.target.value)} min={0}
                        style={{ ...inputStyle, paddingInlineEnd: "40px", fontWeight: 700 }}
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

          {errorPricing && (
            <div style={{ padding: "12px 16px", borderRadius: "10px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#f87171", fontSize: "0.9rem" }}>
              ❌ {errorPricing}
            </div>
          )}
          {savedPricing && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              style={{ padding: "12px 16px", borderRadius: "10px", background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ade80", fontSize: "0.9rem", fontWeight: 600 }}>
              ✅ تم حفظ إعدادات التسعير بنجاح
            </motion.div>
          )}
          <button onClick={handleSavePricing} disabled={savingPricing} style={{
            padding: "14px", borderRadius: "12px", border: "none", cursor: "pointer",
            background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
            color: "#1A1A24", fontFamily: "inherit", fontWeight: 700, fontSize: "1rem",
            opacity: savingPricing ? 0.6 : 1,
          }}>
            {savingPricing ? "جارٍ الحفظ..." : "💾 حفظ التسعير"}
          </button>
        </section>

        {/* ── Contact Info Section ─────────────────── */}
        <section style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", margin: 0, borderBottom: "1px solid var(--border-subtle)", paddingBottom: "10px" }}>
            📞 معلومات التواصل
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", margin: 0 }}>
            تظهر هذه الروابط للحلاقين الذين يريدون الحصول على مفتاح ترخيص عند التسجيل
          </p>
          <motion.div className="glass-card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            {[
              { key: "telegram" as keyof ContactsConfig, icon: "✈️", label: "تيليغرام", placeholder: "https://t.me/yourhandle" },
              { key: "whatsapp" as keyof ContactsConfig, icon: "📱", label: "واتساب", placeholder: "213xxxxxxxxx (رقم دولي)" },
              { key: "instagram" as keyof ContactsConfig, icon: "📸", label: "إنستغرام", placeholder: "https://instagram.com/yourhandle" },
            ].map(field => (
              <div key={field.key}>
                <label style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "6px" }}>
                  <span>{field.icon}</span> {field.label}
                </label>
                <input
                  type="text" dir="ltr"
                  value={contacts[field.key]}
                  onChange={e => { setContacts(prev => ({ ...prev, [field.key]: e.target.value })); setSavedContacts(false); }}
                  placeholder={field.placeholder}
                  style={inputStyle}
                  onFocus={(e) => { e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border-subtle)"; }}
                />
              </div>
            ))}
          </motion.div>

          {errorContacts && (
            <div style={{ padding: "12px 16px", borderRadius: "10px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#f87171", fontSize: "0.9rem" }}>
              ❌ {errorContacts}
            </div>
          )}
          {savedContacts && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              style={{ padding: "12px 16px", borderRadius: "10px", background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ade80", fontSize: "0.9rem", fontWeight: 600 }}>
              ✅ تم حفظ معلومات التواصل بنجاح
            </motion.div>
          )}
          <button onClick={handleSaveContacts} disabled={savingContacts} style={{
            padding: "14px", borderRadius: "12px", border: "none", cursor: "pointer",
            background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
            color: "#1A1A24", fontFamily: "inherit", fontWeight: 700, fontSize: "1rem",
            opacity: savingContacts ? 0.6 : 1,
          }}>
            {savingContacts ? "جارٍ الحفظ..." : "💾 حفظ معلومات التواصل"}
          </button>
        </section>
      </div>
    </AdminShell>
  );
}
