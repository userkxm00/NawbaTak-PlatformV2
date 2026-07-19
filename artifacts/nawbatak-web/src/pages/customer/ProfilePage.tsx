import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useLocation } from "wouter";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";
import { AppShell } from "../../components/customer/AppShell";

const LANG_OPTIONS = [
  { code: "ar", label: "العربية", dir: "rtl" },
  { code: "fr", label: "Français", dir: "ltr" },
  { code: "en", label: "English", dir: "ltr" },
];

export function ProfilePage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [points, setPoints] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("full_name, phone, loyalty_points").eq("id", user.id).single().then(({ data }) => {
      if (data) {
        setFullName(data.full_name ?? "");
        setPhone(data.phone ?? user.phone ?? "");
        setPoints(data.loyalty_points ?? 0);
      } else {
        setPhone(user.phone ?? "");
      }
    });
  }, [user]);

  const saveProfile = async () => {
    if (!user) return;
    setSaving(true);
    await supabase.from("profiles").upsert(
      { id: user.id, full_name: fullName, phone: phone || null },
      { onConflict: "id" }
    );
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const logout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const setLanguage = (lang: string) => {
    i18n.changeLanguage(lang);
    localStorage.setItem("nawbatak_lang", lang);
    const dir = LANG_OPTIONS.find((l) => l.code === lang)?.dir ?? "ltr";
    document.documentElement.dir = dir;
    document.documentElement.lang = lang;
  };

  return (
    <AppShell title={t("app.profile")}>
      <div style={{ padding: "24px 16px", maxWidth: "480px", margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <div style={{ textAlign: "center", marginBottom: "32px" }}>
            <div style={{
              width: "80px", height: "80px", borderRadius: "50%",
              background: "linear-gradient(135deg, #F0C060, #C9982A)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "2rem", fontWeight: 700, color: "#0F0F14",
              margin: "0 auto 12px",
              border: "3px solid rgba(201,152,42,0.3)",
            }}>
              {fullName ? fullName.charAt(0).toUpperCase() : "👤"}
            </div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              {user?.phone ?? (phone || t("app.noPhone"))}
            </p>
          </div>

          <div className="glass-card" style={{ 
            padding: "20px", 
            marginBottom: "32px", 
            background: "linear-gradient(135deg, rgba(201,152,42,0.15), rgba(15,15,20,0.4))",
            border: "1px solid rgba(201,152,42,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            position: "relative",
            overflow: "hidden"
          }}>
            <div style={{ position: "absolute", top: -20, right: -20, fontSize: "5rem", opacity: 0.05, transform: "rotate(-15deg)" }}>🎁</div>
            <div>
              <div style={{ fontSize: "0.8rem", color: "var(--gold)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px" }}>
                {t("app.loyaltyBalance") || "رصيد النقاط"}
              </div>
              <div style={{ fontSize: "1.8rem", fontWeight: 900, color: "var(--text-primary)" }}>
                {points} <span style={{ fontSize: "0.9rem", color: "var(--text-muted)", fontWeight: 400 }}>نقطة</span>
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: "1.8rem" }}>🏆</div>
              <p style={{ fontSize: "0.7rem", color: "var(--text-muted)", maxWidth: "100px", lineHeight: 1.3 }}>
                احصد النقاط واحصل على حلاقة مجانية!
              </p>
            </div>
          </div>

          <section style={{ marginBottom: "24px" }}>
            <h2 style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "12px" }}>
              {t("app.editProfile")}
            </h2>
            <div className="glass-card" style={{ padding: "16px", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "6px" }}>
                  {t("app.displayName")}
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={t("app.yourName")}
                  style={{
                    width: "100%", padding: "12px 14px",
                    background: "rgba(255,255,255,0.06)", border: "1px solid var(--border-subtle)",
                    borderRadius: "10px", color: "var(--text-primary)", fontSize: "1rem",
                    outline: "none", boxSizing: "border-box", transition: "border-color 0.2s",
                  }}
                  onFocus={(e) => { e.target.style.borderColor = "var(--border-gold)"; }}
                  onBlur={(e) => { e.target.style.borderColor = "var(--border-subtle)"; }}
                />
              </div>
              <div>
                <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "6px" }}>
                  {t("app.phoneNumber")}
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+213 5XX XXX XXX"
                  style={{
                    width: "100%", padding: "12px 14px",
                    background: "rgba(255,255,255,0.06)", border: "1px solid var(--border-subtle)",
                    borderRadius: "10px", color: "var(--text-primary)", fontSize: "1rem",
                    outline: "none", boxSizing: "border-box", transition: "border-color 0.2s",
                  }}
                  onFocus={(e) => { e.target.style.borderColor = "var(--border-gold)"; }}
                  onBlur={(e) => { e.target.style.borderColor = "var(--border-subtle)"; }}
                />
              </div>
              <button
                onClick={saveProfile}
                disabled={saving}
                style={{
                  padding: "12px", borderRadius: "10px", cursor: "pointer",
                  background: saved ? "rgba(74,222,128,0.15)" : "rgba(201,152,42,0.15)",
                  border: `1px solid ${saved ? "rgba(74,222,128,0.4)" : "var(--border-gold)"}`,
                  color: saved ? "#4ade80" : "var(--gold)", fontWeight: 700, fontSize: "0.95rem",
                  transition: "all 0.2s",
                }}
              >
                {saving ? "..." : saved ? "✓ " + t("app.saved") : t("app.save")}
              </button>
            </div>
          </section>

          <section style={{ marginBottom: "24px" }}>
            <h2 style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: "12px" }}>
              {t("app.language")}
            </h2>
            <div className="glass-card" style={{ padding: "8px" }}>
              {LANG_OPTIONS.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => setLanguage(lang.code)}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between",
                    width: "100%", padding: "12px",
                    background: i18n.language === lang.code ? "rgba(201,152,42,0.1)" : "transparent",
                    border: "none", cursor: "pointer", borderRadius: "8px",
                    color: i18n.language === lang.code ? "var(--gold)" : "var(--text-primary)",
                    fontWeight: i18n.language === lang.code ? 700 : 400,
                    transition: "all 0.2s", fontSize: "0.95rem",
                  } as React.CSSProperties}
                >
                  <span>{lang.label}</span>
                  {i18n.language === lang.code && <span style={{ color: "var(--gold)" }}>✓</span>}
                </button>
              ))}
            </div>
          </section>

          <section>
            <button
              onClick={logout}
              style={{
                width: "100%", padding: "14px", borderRadius: "12px", cursor: "pointer",
                background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.3)",
                color: "#f87171", fontWeight: 700, fontSize: "0.95rem", transition: "all 0.2s",
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(248,113,113,0.18)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "rgba(248,113,113,0.08)"; }}
            >
              🚪 {t("app.logout")}
            </button>
          </section>
        </motion.div>
      </div>
    </AppShell>
  );
}
