import { useTranslation } from "react-i18next";
import { motion, useInView } from "framer-motion";
import { useRef, useEffect, useState } from "react";

export function Testimonials() {
  const { t } = useTranslation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });
  const [current, setCurrent] = useState(0);

  const testimonials = [
    { nameKey: "testimonials.t1Name", roleKey: "testimonials.t1Role", textKey: "testimonials.t1Text", avatar: "ك" },
    { nameKey: "testimonials.t2Name", roleKey: "testimonials.t2Role", textKey: "testimonials.t2Text", avatar: "ي" },
    { nameKey: "testimonials.t3Name", roleKey: "testimonials.t3Role", textKey: "testimonials.t3Text", avatar: "ر" },
    { nameKey: "testimonials.t4Name", roleKey: "testimonials.t4Role", textKey: "testimonials.t4Text", avatar: "ع" },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % testimonials.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [testimonials.length]);

  return (
    <section
      ref={ref}
      style={{
        padding: "100px 24px",
        background: "linear-gradient(180deg, transparent, rgba(201,152,42,0.02), transparent)",
      }}
    >
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          style={{ textAlign: "center", marginBottom: "56px" }}
        >
          <h2 className="section-heading">{t("testimonials.title")}</h2>
          <p className="section-sub" style={{ marginTop: "16px" }}>{t("testimonials.subtitle")}</p>
        </motion.div>

        <div style={{ position: "relative", minHeight: "220px" }}>
          {testimonials.map((item, i) => (
            <motion.div
              key={item.nameKey}
              animate={{
                opacity: i === current ? 1 : 0,
                y: i === current ? 0 : 20,
                position: "absolute",
              }}
              transition={{ duration: 0.5 }}
              style={{
                width: "100%",
                inset: 0,
                pointerEvents: i === current ? "auto" : "none",
              }}
            >
              <div
                className="glass-card"
                style={{ padding: "36px 32px", textAlign: "center", position: "relative" }}
              >
                <div style={{
                  fontSize: "3rem", color: "var(--gold)", lineHeight: 1,
                  marginBottom: "20px", opacity: 0.5,
                }}>
                  "
                </div>
                <p style={{
                  color: "var(--text-secondary)", fontSize: "1.05rem",
                  lineHeight: 1.8, marginBottom: "28px", fontStyle: "italic",
                }}>
                  {t(item.textKey)}
                </p>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "14px" }}>
                  <div style={{
                    width: "48px", height: "48px",
                    background: "linear-gradient(135deg, #F0C060, #C9982A)",
                    borderRadius: "50%",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "1.2rem", fontWeight: 800, color: "#0F0F14",
                  }}>
                    {item.avatar}
                  </div>
                  <div style={{ textAlign: "start" }}>
                    <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{t(item.nameKey)}</div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{t(item.roleKey)}</div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        <div style={{
          display: "flex", gap: "8px", justifyContent: "center", marginTop: "240px",
        }}>
          {testimonials.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              style={{
                width: i === current ? "24px" : "8px",
                height: "8px",
                borderRadius: "4px",
                background: i === current ? "var(--gold)" : "var(--border-subtle)",
                border: "none", cursor: "pointer",
                transition: "all 0.3s ease",
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
