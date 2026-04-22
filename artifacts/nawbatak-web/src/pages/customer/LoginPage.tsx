import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useLocation, useSearch } from "wouter";
import { supabase } from "../../lib/supabase";

type Mode = "signin" | "signup";

export function CustomerLoginPage() {
  const { t } = useTranslation();
  const [, navigate] = useLocation();
  const search = useSearch();
  const returnTo = new URLSearchParams(search).get("returnTo");

  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAfterLogin = async (userId: string) => {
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
  };

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError(t("login.fillAll"));
      return;
    }
    if (password.length < 6) {
      setError(t("login.passShort"));
      return;
    }
    setLoading(true);

    if (mode === "signin") {
      const { data, error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setLoading(false);
      if (err) { setError(t("login.invalidCreds")); return; }
      if (data.user) await handleAfterLogin(data.user.id);
    } else {
      if (!name.trim()) { setLoading(false); setError(t("login.fillAll")); return; }
      const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
      if (err) { setLoading(false); setError(err.message); return; }
      if (data.user) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          full_name: name.trim(),
          role: "customer",
          language: "ar",
        }, { onConflict: "id" });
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

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      padding: "24px", background: "var(--bg-dark)",
    }}>
      <div style={{ width: "100%", maxWidth: "420px" }}>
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
              onClick={() => { setMode(m); setError(null); }}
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
              <div>
                <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "6px" }}>
                  {t("login.nameLabel")}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("login.namePlaceholder")}
                  style={inputStyle}
                  onFocus={(e) => { e.currentTarget.style.borderColor = "var(--border-gold)"; }}
                  onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border-subtle)"; }}
                />
              </div>
            )}

            <div>
              <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "6px" }}>
                {t("login.emailLabel")}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="example@email.com"
                dir="ltr"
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
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  dir="ltr"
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
                >
                  {showPass ? "🙈" : "👁️"}
                </button>
              </div>
            </div>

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
