import { useTranslation } from "react-i18next";
import { motion, useInView } from "framer-motion";
import { useRef } from "react";

const features = [
  { icon: "⚡", titleKey: "features.f1Title", descKey: "features.f1Desc", color: "#FFD700" },
  { icon: "📅", titleKey: "features.f2Title", descKey: "features.f2Desc", color: "#4ECDC4" },
  { icon: "📊", titleKey: "features.f3Title", descKey: "features.f3Desc", color: "#A8E6CF" },
  { icon: "💬", titleKey: "features.f4Title", descKey: "features.f4Desc", color: "#25D366" },
  { icon: "👥", titleKey: "features.f5Title", descKey: "features.f5Desc", color: "#C9982A" },
  { icon: "⭐", titleKey: "features.f6Title", descKey: "features.f6Desc", color: "#FF8B94" },
];

export function Features() {
  const { t } = useTranslation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section
      id="features"
      ref={ref}
      style={{
        padding: "100px 24px",
        background: "linear-gradient(180deg, transparent, rgba(201,152,42,0.03), transparent)",
      }}
    >
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          style={{ textAlign: "center", marginBottom: "64px" }}
        >
          <h2 className="section-heading">{t("features.title")}</h2>
          <p className="section-sub" style={{ marginTop: "16px" }}>{t("features.subtitle")}</p>
        </motion.div>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
          gap: "20px",
        }}>
          {features.map((f, i) => (
            <motion.div
              key={f.titleKey}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={inView ? { opacity: 1, scale: 1 } : {}}
              transition={{ duration: 0.5, delay: i * 0.08 }}
              className="glass-card glass-card-hover"
              style={{ padding: "28px 24px" }}
            >
              <div style={{
                width: "48px", height: "48px",
                background: `${f.color}18`,
                border: `1px solid ${f.color}40`,
                borderRadius: "12px",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "1.5rem",
                marginBottom: "16px",
              }}>
                {f.icon}
              </div>
              <h3 style={{ fontWeight: 700, fontSize: "1.05rem", marginBottom: "10px", color: "var(--text-primary)" }}>
                {t(f.titleKey)}
              </h3>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: 1.7 }}>
                {t(f.descKey)}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
