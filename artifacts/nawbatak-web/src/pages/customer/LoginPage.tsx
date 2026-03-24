import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useLocation, useSearch } from "wouter";
import { supabase } from "../../lib/supabase";

type Step = "phone" | "otp";

export function CustomerLoginPage() {
  const { t } = useTranslation();
  const [, navigate] = useLocation();
  const search = useSearch();
  const returnTo = new URLSearchParams(search).get("returnTo");
  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatPhone = (raw: string) => {
    const digits = raw.replace(/\D/g, "");
    if (digits.startsWith("0")) return "+213" + digits.slice(1);
    if (digits.startsWith("213")) return "+" + digits;
    if (!digits.startsWith("+")) return "+213" + digits;
    return raw;
  };

  const sendOtp = async () => {
    setLoading(true);
    setError(null);
    const formatted = formatPhone(phone);
    const { error: err } = await supabase.auth.signInWithOtp({ phone: formatted });
    setLoading(false);
    if (err) { setError(err.message); return; }
    setStep("otp");
  };

  const verifyOtp = async () => {
    setLoading(true);
    setError(null);
    const formatted = formatPhone(phone);
    const { data, error: err } = await supabase.auth.verifyOtp({
      phone: formatted,
      token: otp,
      type: "sms",
    });
    if (err) { setLoading(false); setError(err.message); return; }
    if (data.user) {
      if (returnTo) {
        navigate(returnTo);
      } else {
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
        const role = profile?.role ?? "customer";
        if (role === "barber" || role === "admin") {
          const { data: barberRec } = await supabase.from("barbers").select("id").eq("profile_id", data.user.id).single();
          const { data: ownedSalon } = await supabase.from("salons").select("id").eq("owner_id", data.user.id).single();
          if (!barberRec && !ownedSalon) {
            navigate("/dashboard/onboarding");
          } else {
            navigate("/dashboard/home");
          }
        } else {
          navigate("/app");
        }
      }
    } else {
      navigate(returnTo ?? "/app");
    }
    setLoading(false);
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      padding: "24px", background: "var(--bg-dark)",
    }}>
      <div style={{ width: "100%", maxWidth: "400px" }}>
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
          <p style={{ color: "var(--text-muted)", marginTop: "8px" }}>
            {step === "phone" ? t("login.enterPhone") : t("login.enterOtp")}
          </p>
        </motion.div>

        <AnimatePresence mode="wait">
          {step === "phone" ? (
            <motion.div
              key="phone"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="glass-card"
              style={{ padding: "32px 28px", display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <label style={{ color: "var(--text-secondary)", fontSize: "0.85rem" }}>
                {t("login.phoneLabel")}
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+213 5XX XXX XXX"
                dir="ltr"
                style={{
                  padding: "14px 16px", background: "rgba(255,255,255,0.06)",
                  border: "1px solid var(--border-subtle)", borderRadius: "10px",
                  color: "var(--text-primary)", fontSize: "1rem", outline: "none",
                  transition: "border-color 0.2s",
                }}
                onFocus={(e) => { e.target.style.borderColor = "var(--border-gold)"; }}
                onBlur={(e) => { e.target.style.borderColor = "var(--border-subtle)"; }}
                onKeyDown={(e) => { if (e.key === "Enter" && phone) sendOtp(); }}
              />
              {error && <p style={{ color: "#f87171", fontSize: "0.8rem" }}>{error}</p>}
              <button
                onClick={sendOtp}
                disabled={loading || !phone}
                className="gold-btn"
                style={{ padding: "14px", fontSize: "1rem", borderRadius: "10px", fontWeight: 700, opacity: loading ? 0.7 : 1 }}
              >
                {loading ? "..." : t("login.sendOtp")}
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="otp"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="glass-card"
              style={{ padding: "32px 28px", display: "flex", flexDirection: "column", gap: "16px" }}
            >
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                {t("login.otpSentTo")} <strong style={{ color: "var(--text-primary)" }}>{phone}</strong>
              </p>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                placeholder="000000"
                dir="ltr"
                style={{
                  padding: "16px", background: "rgba(255,255,255,0.06)",
                  border: "1px solid var(--border-subtle)", borderRadius: "10px",
                  color: "var(--text-primary)", fontSize: "1.5rem",
                  textAlign: "center", letterSpacing: "0.4em",
                  outline: "none", transition: "border-color 0.2s",
                }}
                onFocus={(e) => { e.target.style.borderColor = "var(--border-gold)"; }}
                onBlur={(e) => { e.target.style.borderColor = "var(--border-subtle)"; }}
                onKeyDown={(e) => { if (e.key === "Enter" && otp.length === 6) verifyOtp(); }}
              />
              {error && <p style={{ color: "#f87171", fontSize: "0.8rem" }}>{error}</p>}
              <button
                onClick={verifyOtp}
                disabled={loading || otp.length < 6}
                className="gold-btn"
                style={{ padding: "14px", fontSize: "1rem", borderRadius: "10px", fontWeight: 700, opacity: loading ? 0.7 : 1 }}
              >
                {loading ? "..." : t("login.verify")}
              </button>
              <button
                onClick={() => { setStep("phone"); setOtp(""); setError(null); }}
                style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", fontSize: "0.85rem" }}
              >
                {t("login.changePhone")}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
