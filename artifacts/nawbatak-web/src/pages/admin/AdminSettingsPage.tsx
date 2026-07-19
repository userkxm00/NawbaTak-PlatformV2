import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { AdminShell } from "../../components/admin/AdminShell";
import { supabase } from "../../lib/supabase";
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

const DEFAULT_CONTACTS: ContactsConfig = { telegram: "", whatsapp: "", instagram: "" };
const DEFAULT_GIFT: GiftKeyConfig = { enabled: false, key: "", label: "🎁 مفتاح مجاني لفترة محدودة!", plan: "basic" };

const PLAN_LABELS: Record<Plan, string> = { basic: "أساسي", pro: "برو", premium: "مميز" };
const PLAN_ICONS: Record<Plan, string> = { basic: "🥉", pro: "🥈", premium: "🥇" };
const CYCLE_LABELS: Record<Cycle, string> = { monthly: "شهري", yearly: "سنوي" };

async function loadSetting<T>(key: string): Promise<T | null> {
  const { data } = await supabase.from("platform_settings").select("value").eq("key", key).single();
  return (data?.value as T) ?? null;
}

async function saveSetting(key: string, value: unknown): Promise<void> {
  await supabase.from("platform_settings").upsert({
    key, value: value as any, updated_at: new Date().toISOString(),
  }, { onConflict: "key" });
}

export function AdminSettingsPage() {
  const [pricing, setPricing] = useState<PricingConfig>(DEFAULT_PRICING);
  const [contacts, setContacts] = useState<ContactsConfig>(DEFAULT_CONTACTS);
  const [gift, setGift] = useState<GiftKeyConfig>(DEFAULT_GIFT);
  const [loading, setLoading] = useState(true);
  const [savingPricing, setSavingPricing] = useState(false);
  const [savingContacts, setSavingContacts] = useState(false);
  const [savingGift, setSavingGift] = useState(false);
  const [savedPricing, setSavedPricing] = useState(false);
  const [savedContacts, setSavedContacts] = useState(false);
  const [savedGift, setSavedGift] = useState(false);
  const [errorPricing, setErrorPricing] = useState<string | null>(null);
  // Admin account
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);
  const [savedAccount, setSavedAccount] = useState(false);
  const [errorAccount, setErrorAccount] = useState<string | null>(null);
  const [errorContacts, setErrorContacts] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      callAdminApi<PricingConfig | null>("settings/get"),
      loadSetting<ContactsConfig>("contacts"),
      loadSetting<GiftKeyConfig>("gift_key"),
    ]).then(([p, c, g]) => {
      if (p && typeof p === "object" && !Array.isArray(p)) setPricing(p as PricingConfig);
      if (c && typeof c === "object") setContacts(c as ContactsConfig);
      if (g && typeof g === "object") setGift(g as GiftKeyConfig);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const handleSavePricing = async () => {
    setSavingPricing(true); setErrorPricing(null);
    try {
      await callAdminApi("settings/update", { value: pricing });
      setSavedPricing(true);
    } catch (e) { setErrorPricing(e instanceof Error ? e.message : "فشل الحفظ"); }
    setSavingPricing(false);
  };

  const handleSaveContacts = async () => {
    setSavingContacts(true); setErrorContacts(null);
    try {
      await saveSetting("contacts", contacts);
      setSavedContacts(true);
    } catch (e) { setErrorContacts(e instanceof Error ? e.message : "فشل الحفظ"); }
    setSavingContacts(false);
  };

  const handleSaveGift = async () => {
    setSavingGift(true);
    await saveSetting("gift_key", gift);
    setSavedGift(true);
    setSavingGift(false);
  };

  const handleSaveAccount = async () => {
    setSavingAccount(true); setErrorAccount(null); setSavedAccount(false);
    try {
      const updates: Record<string, string> = {};
      if (newEmail.trim()) updates.email = newEmail.trim();
      if (newPassword) {
        if (newPassword.length < 8) { setErrorAccount("كلمة السر يجب أن تكون 8 أحرف على الأقل"); setSavingAccount(false); return; }
        if (newPassword !== confirmPassword) { setErrorAccount("كلمة السر غير متطابقة"); setSavingAccount(false); return; }
        updates.password = newPassword;
      }
      if (Object.keys(updates).length === 0) { setErrorAccount("لم تقم بأي تغيير"); setSavingAccount(false); return; }
      const { error } = await supabase.auth.updateUser(updates);
      if (error) throw error;
      setSavedAccount(true);
      setNewEmail(""); setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
    } catch (e: any) { setErrorAccount(e?.message || "فشل التحديث"); }
    setSavingAccount(false);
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

  const saveBtn = (onClick: () => void, saving: boolean, label: string) => (
    <button onClick={onClick} disabled={saving} style={{
      padding: "14px", borderRadius: "12px", border: "none", cursor: "pointer",
      background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
      color: "#1A1A24", fontFamily: "inherit", fontWeight: 700, fontSize: "1rem",
      opacity: saving ? 0.6 : 1,
    }}>{saving ? "جارٍ الحفظ..." : label}</button>
  );

  const savedBanner = (msg: string) => (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
      style={{ padding: "12px 16px", borderRadius: "10px", background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)", color: "#4ade80", fontSize: "0.9rem", fontWeight: 600 }}>
      ✅ {msg}
    </motion.div>
  );

  return (
    <AdminShell>
      <div style={{ maxWidth: "700px", display: "flex", flexDirection: "column", gap: "32px" }}>
        <div>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: "0 0 4px" }}>⚙️ إعدادات المنصة</h1>
          <p style={{ color: "var(--text-muted)", margin: 0, fontSize: "0.9rem" }}>التسعير، التواصل، ومفتاح الهدية</p>
        </div>

        {/* ── Pricing ─────────────────────────────── */}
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
                        onChange={e => { setPricing(prev => ({ ...prev, [plan]: { ...prev[plan], [cycle]: parseInt(e.target.value) || 0 } })); setSavedPricing(false); }}
                        min={0}
                        style={{ ...inputStyle, paddingInlineEnd: "40px", fontWeight: 700 }}
                      />
                      <span style={{ position: "absolute", insetInlineEnd: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)", fontSize: "0.75rem", pointerEvents: "none" }}>DZD</span>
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
          {errorPricing && <div style={{ padding: "12px", borderRadius: "10px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#f87171" }}>❌ {errorPricing}</div>}
          {savedPricing && savedBanner("تم حفظ التسعير بنجاح")}
          {saveBtn(handleSavePricing, savingPricing, "💾 حفظ التسعير")}
        </section>

        {/* ── Contact Info ─────────────────────────── */}
        <section style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", margin: 0, borderBottom: "1px solid var(--border-subtle)", paddingBottom: "10px" }}>
            📞 معلومات التواصل
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", margin: 0 }}>
            تظهر هذه الروابط للحلاقين أثناء التسجيل عند طلب مفتاح ترخيص
          </p>
          <motion.div className="glass-card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            {[
              { key: "telegram" as keyof ContactsConfig, icon: "✈️", label: "تيليغرام", placeholder: "https://t.me/yourhandle" },
              { key: "whatsapp" as keyof ContactsConfig, icon: "📱", label: "واتساب", placeholder: "213xxxxxxxxx (رقم دولي بدون +)" },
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
          {errorContacts && <div style={{ padding: "12px", borderRadius: "10px", background: "rgba(248,113,113,0.1)", color: "#f87171" }}>❌ {errorContacts}</div>}
          {savedContacts && savedBanner("تم حفظ معلومات التواصل بنجاح")}
          {saveBtn(handleSaveContacts, savingContacts, "💾 حفظ معلومات التواصل")}
        </section>

        {/* ── Gift Key ────────────────────────────── */}
        <section style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", margin: 0, borderBottom: "1px solid var(--border-subtle)", paddingBottom: "10px" }}>
            🎁 مفتاح الهدية
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", margin: 0 }}>
            أضف مفتاح ترخيص كهدية أو عرض ترويجي — يظهر تلقائياً في صفحة التسجيل وصفحة الشراء
          </p>
          <motion.div className="glass-card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
              <input
                type="checkbox" checked={gift.enabled}
                onChange={e => { setGift(prev => ({ ...prev, enabled: e.target.checked })); setSavedGift(false); }}
                style={{ width: 18, height: 18, accentColor: "var(--gold)" }}
              />
              <span style={{ color: "var(--text-secondary)", fontWeight: 600 }}>تفعيل مفتاح الهدية</span>
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>(إذا كان مفعّلاً سيظهر للمستخدمين)</span>
            </label>

            {gift.enabled && (
              <>
                <div>
                  <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "6px" }}>
                    🔑 المفتاح
                  </label>
                  <input
                    type="text" dir="ltr" value={gift.key}
                    onChange={e => { setGift(prev => ({ ...prev, key: e.target.value.toUpperCase() })); setSavedGift(false); }}
                    placeholder="NWT-XXXX-XXXX-XXXX"
                    style={{ ...inputStyle, fontFamily: "monospace", letterSpacing: "1px" }}
                    onFocus={(e) => { e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border-subtle)"; }}
                  />
                  <p style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: "4px" }}>
                    انسخ المفتاح من صفحة مفاتيح الترخيص والصقه هنا
                  </p>
                </div>
                <div>
                  <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "6px" }}>
                    📝 نص العرض (يظهر للمستخدم)
                  </label>
                  <input
                    type="text" value={gift.label}
                    onChange={e => { setGift(prev => ({ ...prev, label: e.target.value })); setSavedGift(false); }}
                    placeholder="مثال: 🎁 مفتاح مجاني لأول 10 صالونات!"
                    style={inputStyle}
                    onFocus={(e) => { e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border-subtle)"; }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "8px" }}>الخطة</label>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {(["basic", "pro", "premium"] as Plan[]).map(p => (
                      <button key={p} onClick={() => setGift(prev => ({ ...prev, plan: p }))} style={{
                        flex: 1, padding: "8px", borderRadius: "8px", cursor: "pointer", fontSize: "0.8rem",
                        border: `2px solid ${gift.plan === p ? "var(--gold)" : "var(--border-subtle)"}`,
                        background: gift.plan === p ? "rgba(201,152,42,0.12)" : "transparent",
                        color: gift.plan === p ? "var(--gold)" : "var(--text-muted)", fontWeight: gift.plan === p ? 700 : 400,
                      }}>{PLAN_ICONS[p]} {PLAN_LABELS[p]}</button>
                    ))}
                  </div>
                </div>

                <div style={{
                  padding: "12px 16px", borderRadius: "10px",
                  background: "rgba(201,152,42,0.08)", border: "1px solid var(--border-gold)",
                }}>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.78rem", margin: "0 0 4px" }}>معاينة — هكذا سيظهر للمستخدم:</p>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "1rem" }}>🎁</span>
                    <span style={{ color: "var(--gold)", fontWeight: 700, fontSize: "0.9rem" }}>{gift.label || "نص العرض"}</span>
                  </div>
                  {gift.key && (
                    <code style={{ display: "block", marginTop: "4px", color: "var(--text-secondary)", fontSize: "0.82rem", letterSpacing: "1px" }}>
                      {gift.key}
                    </code>
                  )}
                </div>
              </>
            )}
          </motion.div>
          {savedGift && savedBanner("تم حفظ مفتاح الهدية بنجاح")}
          {saveBtn(handleSaveGift, savingGift, "💾 حفظ مفتاح الهدية")}
        </section>

        {/* ── Admin Account ───────────────────────── */}
        <section style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", margin: 0, borderBottom: "1px solid var(--border-subtle)", paddingBottom: "10px" }}>
            🔐 حساب الأدمن
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", margin: 0 }}>
            تغيير البريد الإلكتروني أو كلمة السر الخاصة بحساب المدير
          </p>
          <motion.div className="glass-card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "16px" }}
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "6px" }}>
                📧 البريد الإلكتروني الجديد
              </label>
              <input
                type="email" dir="ltr" value={newEmail}
                onChange={e => { setNewEmail(e.target.value); setSavedAccount(false); }}
                placeholder="admin@example.com (اتركه فارغاً إذا لا تريد التغيير)"
                style={inputStyle}
                onFocus={e => { e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                onBlur={e => { e.currentTarget.style.borderColor = "var(--border-subtle)"; }}
              />
            </div>
            <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "16px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "6px" }}>
                🔑 كلمة السر الجديدة
              </label>
              <input
                type="password" dir="ltr" value={newPassword}
                onChange={e => { setNewPassword(e.target.value); setSavedAccount(false); }}
                placeholder="8 أحرف على الأقل (اتركه فارغاً إذا لا تريد التغيير)"
                style={inputStyle}
                onFocus={e => { e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                onBlur={e => { e.currentTarget.style.borderColor = "var(--border-subtle)"; }}
              />
            </div>
            <div>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-muted)", fontSize: "0.82rem", marginBottom: "6px" }}>
                🔑 تأكيد كلمة السر
              </label>
              <input
                type="password" dir="ltr" value={confirmPassword}
                onChange={e => { setConfirmPassword(e.target.value); setSavedAccount(false); }}
                placeholder="أعد كتابة كلمة السر"
                style={inputStyle}
                onFocus={e => { e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                onBlur={e => { e.currentTarget.style.borderColor = "var(--border-subtle)"; }}
              />
              {newPassword && confirmPassword && newPassword !== confirmPassword && (
                <p style={{ color: "#f87171", fontSize: "0.78rem", margin: "4px 0 0" }}>⚠️ كلمة السر غير متطابقة</p>
              )}
            </div>
          </motion.div>
          {errorAccount && <div style={{ padding: "12px", borderRadius: "10px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#f87171", fontSize: "0.9rem" }}>❌ {errorAccount}</div>}
          {savedAccount && savedBanner("تم تحديث حساب الأدمن بنجاح")}
          {saveBtn(handleSaveAccount, savingAccount, "💾 حفظ تغييرات الحساب")}
        </section>
      </div>
    </AdminShell>
  );
}
