import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { useInView } from "framer-motion";
import { useRef } from "react";

const steps = [
  {
    number: "01",
    icon: "🏪",
    titleKey: "howItWorks.step1Title",
    descKey: "howItWorks.step1Desc",
  },
  {
    number: "02",
    icon: "📱",
    titleKey: "howItWorks.step2Title",
    descKey: "howItWorks.step2Desc",
  },
  {
    number: "03",
    icon: "📊",
    titleKey: "howItWorks.step3Title",
    descKey: "howItWorks.step3Desc",
  },
];

export function HowItWorks() {
  const { t } = useTranslation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section id="how-it-works" ref={ref} style={{ padding: "100px 24px", maxWidth: "1100px", margin: "0 auto" }}>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.6 }}
        style={{ textAlign: "center", marginBottom: "64px" }}
      >
        <h2 className="section-heading">{t("howItWorks.title")}</h2>
        <p className="section-sub" style={{ marginTop: "16px" }}>{t("howItWorks.subtitle")}</p>
      </motion.div>

      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
        gap: "24px",
        position: "relative",
      }}>
        {steps.map((step, i) => (
          <motion.div
            key={step.number}
            initial={{ opacity: 0, y: 40 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.5, delay: i * 0.15 }}
            className="glass-card glass-card-hover"
            style={{ padding: "36px 28px", position: "relative", overflow: "hidden" }}
          >
            <div style={{
              position: "absolute", top: "16px", right: "20px",
              fontSize: "3.5rem", fontWeight: 900, lineHeight: 1,
              color: "rgba(201,152,42,0.08)",
              fontFamily: "Inter, monospace",
            }}>
              {step.number}
            </div>

            <div style={{
              width: "56px", height: "56px",
              background: "rgba(201,152,42,0.1)",
              border: "1px solid var(--border-gold)",
              borderRadius: "16px",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: "1.75rem",
              marginBottom: "20px",
            }}>
              {step.icon}
            </div>

            <h3 style={{ fontWeight: 700, fontSize: "1.2rem", marginBottom: "12px", color: "var(--text-primary)" }}>
              {t(step.titleKey)}
            </h3>
            <p style={{ color: "var(--text-secondary)", lineHeight: 1.7, fontSize: "0.95rem" }}>
              {t(step.descKey)}
            </p>

            <div style={{
              marginTop: "24px", height: "2px",
              background: `linear-gradient(90deg, var(--gold), transparent)`,
              opacity: 0.4,
            }} />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
