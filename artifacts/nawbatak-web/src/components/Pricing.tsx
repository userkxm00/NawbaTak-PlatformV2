import { useTranslation } from "react-i18next";
import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { useAuth } from "../contexts/AuthContext";

export function Pricing({ onLoginClick }: { onLoginClick: () => void }) {
  const { t } = useTranslation();
  const { user, loading } = useAuth();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  const plans = [
    {
      key: "free",
      name: t("pricing.free"),
      duration: t("pricing.freeDuration"),
      price: t("pricing.freePrice"),
      desc: t("pricing.freeDesc"),
      features: [t("pricing.feature_queue"), t("pricing.feature_barbers1"), t("pricing.feature_14days")],
      cta: t("pricing.cta"),
      popular: false,
      highlight: false,
    },
    {
      key: "basic",
      name: t("pricing.basic"),
      price: t("pricing.basicPrice"),
      desc: t("pricing.basicDesc"),
      features: [t("pricing.feature_queue"), t("pricing.feature_barbers1"), t("pricing.feature_appt")],
      cta: t("pricing.cta"),
      popular: false,
      highlight: false,
    },
    {
      key: "pro",
      name: t("pricing.pro"),
      price: t("pricing.proPrice"),
      desc: t("pricing.proDesc"),
      features: [
        t("pricing.feature_queue"),
        t("pricing.feature_appt"),
        t("pricing.feature_barbers3"),
        t("pricing.feature_analytics"),
        t("pricing.feature_whatsapp"),
      ],
      cta: t("pricing.cta"),
      popular: true,
      highlight: true,
    },
    {
      key: "premium",
      name: t("pricing.premium"),
      price: t("pricing.premiumPrice"),
      desc: t("pricing.premiumDesc"),
      features: [
        t("pricing.feature_queue"),
        t("pricing.feature_appt"),
        t("pricing.feature_unlimited"),
        t("pricing.feature_analytics"),
        t("pricing.feature_whatsapp"),
        t("pricing.feature_api"),
        t("pricing.feature_support"),
      ],
      cta: t("pricing.cta"),
      popular: false,
      highlight: false,
    },
  ];

  return (
    <section id="pricing" ref={ref} style={{ padding: "100px 24px" }}>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          style={{ textAlign: "center", marginBottom: "64px" }}
        >
          <h2 className="section-heading">{t("pricing.title")}</h2>
          <p className="section-sub" style={{ marginTop: "16px" }}>{t("pricing.subtitle")}</p>
        </motion.div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "20px",
          alignItems: "start",
        }}>
          {plans.map((plan, i) => (
            <motion.div
              key={plan.key}
              initial={{ opacity: 0, y: 40 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              style={{
                background: plan.highlight
                  ? "linear-gradient(160deg, rgba(201,152,42,0.12) 0%, rgba(26,26,36,0.8) 100%)"
                  : "var(--glass-bg)",
                backdropFilter: "blur(20px)",
                border: plan.highlight
                  ? "1px solid rgba(201,152,42,0.6)"
                  : "1px solid var(--glass-border)",
                borderRadius: "20px",
                padding: "32px 24px",
                position: "relative",
                boxShadow: plan.highlight
                  ? "0 0 60px rgba(201,152,42,0.2), 0 0 0 1px rgba(201,152,42,0.1)"
                  : "none",
                transform: plan.highlight ? "scale(1.02)" : "none",
                transition: "transform 0.3s",
              }}
            >
              {plan.popular && (
                <div style={{
                  position: "absolute", top: "-14px", left: "50%", transform: "translateX(-50%)",
                  background: "linear-gradient(135deg, #F0C060, #C9982A)",
                  color: "#0F0F14", fontWeight: 800, fontSize: "0.75rem",
                  padding: "4px 16px", borderRadius: "100px",
                  whiteSpace: "nowrap",
                }}>
                  ⭐ {t("pricing.proPopular")}
                </div>
              )}

              <div style={{ marginBottom: "8px" }}>
                <span style={{
                  fontWeight: 800, fontSize: "1.2rem",
                  color: plan.highlight ? "var(--gold)" : "var(--text-primary)",
                }}>
                  {plan.name}
                </span>
              </div>
              {plan.duration && (
                <span style={{
                  fontSize: "0.75rem", color: "var(--text-muted)",
                  background: "rgba(201,152,42,0.1)", padding: "2px 8px",
                  borderRadius: "6px", marginBottom: "12px", display: "inline-block",
                }}>
                  {plan.duration}
                </span>
              )}

              <div style={{ margin: "16px 0 8px" }}>
                <span style={{
                  fontSize: "2rem", fontWeight: 900,
                  background: plan.highlight
                    ? "linear-gradient(135deg, #F0C060, #C9982A)"
                    : "none",
                  WebkitBackgroundClip: plan.highlight ? "text" : "unset",
                  WebkitTextFillColor: plan.highlight ? "transparent" : "var(--text-primary)",
                  backgroundClip: plan.highlight ? "text" : "unset",
                }}>
                  {plan.price}
                </span>
              </div>

              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "24px" }}>
                {plan.desc}
              </p>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "28px" }}>
                {plan.features.map((f) => (
                  <div key={f} style={{ display: "flex", gap: "10px", alignItems: "flex-start", fontSize: "0.9rem" }}>
                    <span style={{ color: "var(--accent-green)", fontWeight: 700, flexShrink: 0 }}>✓</span>
                    <span style={{ color: "var(--text-secondary)" }}>{f}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={onLoginClick}
                className={plan.highlight ? "gold-btn" : "outline-btn"}
                style={{
                  width: "100%", padding: "13px", fontSize: "0.95rem",
                  fontWeight: 700, borderRadius: "10px",
                }}
              >
                {user && !loading ? t("nav.dashboard") : plan.cta}
              </button>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
