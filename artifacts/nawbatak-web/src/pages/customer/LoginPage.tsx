import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useLocation, useSearch } from "wouter";
import { supabase } from "../../lib/supabase";
import { callPublicAdminApi } from "../../lib/adminApi";

type Mode = "signin" | "signup";
type Role = "customer" | "barber";

interface LicenseValidationResult {
  valid: boolean;
  reason?: string;
  plan?: string;
  is_lifetime?: boolean;
  duration_days?: number;
}

interface ContactInfo {
  telegram?: string;
  whatsapp?: string;
  instagram?: string;
}

async function redirectByRole(userId: string, navigate: (to: string) => void, returnTo?: string | null) {
  if (returnTo) { navigate(returnTo); return; }
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", userId).single();
  const role = profile?.role ?? "customer";
  if (role === "admin") {
    navigate("/admin");
  } else if (role === "barber") {
    const { data: barberRec } = await supabase.from("barbers").select("id").eq("profile_id", userId).single();
    const { data: ownedSalon } = await supabase.from("salons").select("id").eq("owner_id", userId).single();
    navigate(!barberRec && !ownedSalon ? "/dashboard/onboarding" : "/dashboard/home");
  } else {
    navigate("/app");
  }
}

export function CustomerLoginPage() {
  const { t } = useTranslation();
  const [, navigate] = useLocation();
  const search = useSearch();
  const returnTo = new URLSearchParams(search).get("returnTo");

  const [mode, setMode] = useState<Mode>("signin");
  const [role, setRole] = useState<Role>("customer");

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        redirectByRole(data.session.user.id, navigate, returnTo);
      }
    });
  }, []);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [licenseKey, setLicenseKey] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contacts, setContacts] = useState<ContactInfo>({});
  const [keyValidating, setKeyValidating] = useState(false);
  const [keyStatus, setKeyStatus] = useState<"idle" | "valid" | "invalid">("idle");
  const [keyInfo, setKeyInfo] = useState<LicenseValidationResult | null>(null);

  useEffect(() => {
    callPublicAdminApi<ContactInfo>("settings/get-contacts").then(setContacts).catch(() => {});
  }, []);

  const handleAfterLogin = (userId: string) => redirectByRole(userId, navigate, returnTo);

  const validateKey = async (key: string) => {
    if (key.length < 16) { setKeyStatus("idle"); setKeyInfo(null); return; }
    setKeyValidating(true);
    try {
      const res = await callPublicAdminApi<LicenseValidationResult>("license-keys/validate", { key: key.trim() });
      setKeyInfo(res);
      setKeyStatus(res.valid ? "valid" : "invalid");
    } catch {
      setKeyStatus("invalid");
      setKeyInfo(null);
    }
    setKeyValidating(false);
  };

  const handleLicenseKeyChange = (val: string) => {
    const formatted = val.toUpperCase().replace(/[^A-Z0-9-]/g, "");
    setLicenseKey(formatted);
    setKeyStatus("idle");
    setKeyInfo(null);
  };

  const handleKeyBlur = () => {
    if (licenseKey.trim()) validateKey(licenseKey.trim());
  };

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password.trim()) { setError(t("login.fillAll")); return; }
    if (password.length < 6) { setError(t("login.passShort")); return; }
    setLoading(true);

    if (mode === "signin") {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setLoading(false);
      if (err) { setError(t("login.invalidCreds")); return; }
      if (data.user) await handleAfterLogin(data.user.id);
    } else {
      if (!name.trim()) { setLoading(false); setError(t("login.fillAll")); return; }
      if (role === "barber") {
        if (!licenseKey.trim()) { setLoading(false); setError("يجب إدخال مفتاح الترخيص للتسجيل كصالون"); return; }
        if (keyStatus !== "valid") {
          setLoading(false);
          if (keyStatus === "idle") {
            const res = await callPublicAdminApi<LicenseValidationResult>("license-keys/validate", { key: licenseKey.trim() });
            if (!res.valid) { setError("مفتاح الترخيص غير صحيح أو منتهي"); setKeyStatus("invalid"); return; }
            setKeyStatus("valid");
            setKeyInfo(res);
          } else {
            setError("مفتاح الترخيص غير صحيح أو منتهي"); return;
          }
        }
      }

      const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
      if (err) { setLoading(false); setError(err.message); return; }
      if (data.user) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          full_name: name.trim(),
          role: role === "barber" ? "barber" : "customer",
          language: "ar",
        }, { onConflict: "id" });

        if (role === "barber") {
          try {
            await callPublicAdminApi("license-keys/activate", { key: licenseKey.trim(), profile_id: data.user.id });
          } catch {
            // profile already created, just redirect
          }
        }
        await handleAfterLogin(data.user.id);
      }
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    padding: "13px 16px",
    background: "rgba(255,255,255,0.06)",
    border: "1px solid var(--border-subtle)",
    borderRadius: "10px",
    color: "var(--text-primary)",
    fontSize: "0.95rem",
    outline: "none",
    width: "100%",
    boxSizing: "border-box",
    fontFamily: "inherit",
    transition: "border-color 0.2s",
  };

  const planLabels: Record<string, string> = { basic: "أساسي 🥉", pro: "برو 🥈", premium: "مميز 🥇" };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      padding: "24px", background: "var(--bg-dark)",
    }}>
      <div style={{ width: "100%", maxWidth: "440px" }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ textAlign: "center", marginBottom: "32px" }}
        >
          <div style={{
            width: 64, height: 64,
            background: "linear-gradient(135deg, #F0C060, #C9982A)",
            borderRadius: "20px",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1.8rem", fontWeight: 900, color: "#0F0F14",
            margin: "0 auto 16px",
          }}>ن</div>
          <h1 style={{
            fontSize: "1.8rem", fontWeight: 800,
            background: "linear-gradient(135deg, #F0C060, #C9982A)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
          }}>NawbaTak</h1>
        </motion.div>

        <div style={{
          display: "flex", background: "rgba(255,255,255,0.04)",
          borderRadius: "14px", padding: "4px", marginBottom: "20px",
          border: "1px solid var(--border-subtle)",
        }}>
          {(["signin", "signup"] as Mode[]).map((m) => (
            <button
              key={m}
              onClick={() => { setMode(m); setError(null); setKeyStatus("idle"); }}
              style={{
                flex: 1, padding: "10px", border: "none", cursor: "pointer",
                borderRadius: "11px", fontSize: "0.9rem", fontWeight: 700,
                fontFamily: "inherit", transition: "all 0.2s",
                background: mode === m ? "var(--gold)" : "transparent",
                color: mode === m ? "#0F0F14" : "var(--text-muted)",
              }}
            >
              {m === "signin" ? t("login.signIn") : t("login.signUp")}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={mode}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="glass-card"
            style={{ padding: "28px 24px", display: "flex", flexDirection: "column", gap: "14px" }}
          >
            {mode === "signup" && (
              <>
                <div>
                  <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "8px" }}>
                    أريد التسجيل كـ
                  </label>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                    {([
                      { value: "customer" as Role, icon: "🧑‍💼", label: "زبون", desc: "حجز وتتبع نوبة" },
                      { value: "barber" as Role, icon: "✂️", label: "صالون / حلاق", desc: "إدارة صالوني" },
                    ]).map(r => (
                      <button
                        key={r.value}
                        onClick={() => { setRole(r.value); setError(null); setKeyStatus("idle"); setLicenseKey(""); }}
                        style={{
                          padding: "12px 8px", border: `2px solid ${role === r.value ? "var(--gold)" : "var(--border-subtle)"}`,
                          borderRadius: "12px", cursor: "pointer", textAlign: "center",
                          background: role === r.value ? "rgba(201,152,42,0.12)" : "rgba(255,255,255,0.03)",
                          transition: "all 0.2s",
                        }}
                      >
                        <div style={{ fontSize: "1.5rem", marginBottom: "4px" }}>{r.icon}</div>
                        <div style={{ fontSize: "0.85rem", fontWeight: 700, color: role === r.value ? "var(--gold)" : "var(--text-secondary)" }}>{r.label}</div>
                        <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{r.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "6px" }}>
                    {t("login.nameLabel")}
                  </label>
                  <input
                    type="text" value={name} onChange={(e) => setName(e.target.value)}
                    placeholder={t("login.namePlaceholder")}
                    style={inputStyle}
                    onFocus={(e) => { e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                    onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border-subtle)"; }}
                  />
                </div>
              </>
            )}

            <div>
              <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "6px" }}>
                {t("login.emailLabel")}
              </label>
              <input
                type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com" dir="ltr"
                style={inputStyle}
                onFocus={(e) => { e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border-subtle)"; }}
                onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
              />
            </div>

            <div>
              <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "6px" }}>
                {t("login.passwordLabel")}
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPass ? "text" : "password"} value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••" dir="ltr"
                  style={{ ...inputStyle, paddingRight: "44px" }}
                  onFocus={(e) => { e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border-subtle)"; }}
                  onKeyDown={(e) => { if (e.key === "Enter") handleSubmit(); }}
                />
                <button
                  onClick={() => setShowPass(!showPass)}
                  style={{
                    position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)",
                    background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)",
                    padding: "4px", display: "flex", alignItems: "center",
                  }}
                >{showPass ? "🙈" : "👁️"}</button>
              </div>
            </div>

            {mode === "signup" && role === "barber" && (
              <div>
                <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "6px" }}>
                  🔑 مفتاح الترخيص <span style={{ color: "#ef4444" }}>*</span>
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    type="text" value={licenseKey}
                    onChange={(e) => handleLicenseKeyChange(e.target.value)}
                    onBlur={handleKeyBlur}
                    placeholder="NWT-XXXX-XXXX-XXXX"
                    dir="ltr"
                    style={{
                      ...inputStyle,
                      fontFamily: "monospace", letterSpacing: "1px",
                      borderColor: keyStatus === "valid" ? "#4ade80" : keyStatus === "invalid" ? "#f87171" : "var(--border-subtle)",
                      paddingLeft: "44px",
                    }}
                    onFocus={(e) => { if (keyStatus === "idle") e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                  />
                  <span style={{
                    position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)",
                    fontSize: "1rem",
                  }}>
                    {keyValidating ? "⏳" : keyStatus === "valid" ? "✅" : keyStatus === "invalid" ? "❌" : "🔑"}
                  </span>
                </div>
                <AnimatePresence>
                  {keyStatus === "valid" && keyInfo && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                      style={{
                        marginTop: "6px", padding: "8px 12px", borderRadius: "8px",
                        background: "rgba(74,222,128,0.08)", border: "1px solid rgba(74,222,128,0.25)",
                        color: "#4ade80", fontSize: "0.78rem",
                      }}
                    >
                      ✅ مفتاح صحيح — خطة {planLabels[keyInfo.plan ?? "basic"]} •{" "}
                      {keyInfo.is_lifetime ? "مدى الحياة ♾️" : `${keyInfo.duration_days} يوم`}
                    </motion.div>
                  )}
                  {keyStatus === "invalid" && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                      style={{
                        marginTop: "6px", padding: "8px 12px", borderRadius: "8px",
                        background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)",
                        color: "#f87171", fontSize: "0.78rem",
                      }}
                    >
                      ❌ مفتاح غير صحيح أو منتهي الاستخدام
                    </motion.div>
                  )}
                </AnimatePresence>

                {(contacts.telegram || contacts.whatsapp || contacts.instagram) && (
                  <div style={{
                    marginTop: "10px", padding: "10px 12px", borderRadius: "10px",
                    background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-subtle)",
                  }}>
                    <p style={{ color: "var(--text-muted)", fontSize: "0.78rem", margin: "0 0 8px" }}>
                      ليس لديك مفتاح؟ تواصل معنا للحصول على ترخيص:
                    </p>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                      {contacts.telegram && (
                        <a href={contacts.telegram} target="_blank" rel="noreferrer" style={{
                          display: "flex", alignItems: "center", gap: "5px",
                          padding: "5px 10px", borderRadius: "8px", textDecoration: "none",
                          background: "rgba(37,211,102,0.08)", border: "1px solid rgba(37,211,102,0.25)",
                          color: "#25D366", fontSize: "0.75rem",
                        }}>
                          ✈️ تيليغرام
                        </a>
                      )}
                      {contacts.whatsapp && (
                        <a href={`https://wa.me/${contacts.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" style={{
                          display: "flex", alignItems: "center", gap: "5px",
                          padding: "5px 10px", borderRadius: "8px", textDecoration: "none",
                          background: "rgba(37,211,102,0.08)", border: "1px solid rgba(37,211,102,0.25)",
                          color: "#25D366", fontSize: "0.75rem",
                        }}>
                          📱 واتساب
                        </a>
                      )}
                      {contacts.instagram && (
                        <a href={contacts.instagram} target="_blank" rel="noreferrer" style={{
                          display: "flex", alignItems: "center", gap: "5px",
                          padding: "5px 10px", borderRadius: "8px", textDecoration: "none",
                          background: "rgba(225,48,108,0.08)", border: "1px solid rgba(225,48,108,0.25)",
                          color: "#E1306C", fontSize: "0.75rem",
                        }}>
                          📸 إنستغرام
                        </a>
                      )}
                    </div>
                    <a href="/buy-license" style={{
                      display: "block", marginTop: "8px", textAlign: "center",
                      padding: "7px", borderRadius: "8px",
                      background: "rgba(201,152,42,0.1)", border: "1px solid var(--border-gold)",
                      color: "var(--gold)", fontSize: "0.78rem", textDecoration: "none", fontWeight: 700,
                    }}>
                      💳 أو اشترِ مفتاح ترخيص أونلاين
                    </a>
                  </div>
                )}
              </div>
            )}

            {error && (
              <p style={{ color: "#f87171", fontSize: "0.82rem", margin: 0, textAlign: "right" }}>{error}</p>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="gold-btn"
              style={{ padding: "14px", fontSize: "1rem", borderRadius: "10px", fontWeight: 700, opacity: loading ? 0.7 : 1 }}
            >
              {loading ? "..." : mode === "signin" ? t("login.signIn") : t("login.createAccount")}
            </button>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
