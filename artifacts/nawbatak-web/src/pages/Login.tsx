import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";

export function LoginPage({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      background: "var(--bg-dark)",
    }}>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="glass-card"
        style={{ width: "100%", maxWidth: "420px", padding: "48px 40px" }}
      >
        <div style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{
            width: 56, height: 56,
            background: "linear-gradient(135deg, #F0C060, #C9982A)",
            borderRadius: "16px",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1.4rem", fontWeight: 900, color: "#0F0F14",
            margin: "0 auto 16px",
          }}>ن</div>
          <h1 style={{
            fontSize: "1.5rem", fontWeight: 800,
            background: "linear-gradient(135deg, #F0C060, #C9982A)",
            WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
          }}>NawbaTak</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "8px" }}>
            {t("nav.login")}
          </p>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <input
            type="tel"
            placeholder="+213 ..."
            style={{
              padding: "14px 16px",
              background: "rgba(255,255,255,0.05)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "10px",
              color: "var(--text-primary)",
              fontSize: "1rem",
              outline: "none",
              transition: "border-color 0.2s",
            }}
            onFocus={(e) => { e.target.style.borderColor = "var(--border-gold)"; }}
            onBlur={(e) => { e.target.style.borderColor = "var(--border-subtle)"; }}
          />
          <button
            className="gold-btn"
            style={{ padding: "14px", fontSize: "1rem", borderRadius: "10px", fontWeight: 700 }}
          >
            {t("nav.startFree")}
          </button>
        </div>

        <p style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "24px" }}>
          {t("pricing.noCreditCard" as any) || "لا بطاقة بنكية مطلوبة"}
        </p>

        <button
          onClick={onBack}
          style={{
            display: "block", margin: "24px auto 0",
            background: "none", border: "none", cursor: "pointer",
            color: "var(--text-muted)", fontSize: "0.85rem",
          }}
        >
          ← {t("nav.home")}
        </button>
      </motion.div>
    </div>
  );
}
