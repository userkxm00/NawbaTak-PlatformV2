import { useTranslation } from "react-i18next";
import { motion, useInView, AnimatePresence } from "framer-motion";
import { useRef, useEffect, useState } from "react";

const testimonials = [
  {
    nameKey: "testimonials.t1Name" as const,
    roleKey: "testimonials.t1Role" as const,
    textKey: "testimonials.t1Text" as const,
    photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=96&h=96&fit=crop&crop=face",
    stars: 5,
  },
  {
    nameKey: "testimonials.t2Name" as const,
    roleKey: "testimonials.t2Role" as const,
    textKey: "testimonials.t2Text" as const,
    photo: "https://images.unsplash.com/photo-1531427186611-ecfd6d936c79?w=96&h=96&fit=crop&crop=face",
    stars: 5,
  },
  {
    nameKey: "testimonials.t3Name" as const,
    roleKey: "testimonials.t3Role" as const,
    textKey: "testimonials.t3Text" as const,
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=96&h=96&fit=crop&crop=face",
    stars: 5,
  },
  {
    nameKey: "testimonials.t4Name" as const,
    roleKey: "testimonials.t4Role" as const,
    textKey: "testimonials.t4Text" as const,
    photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=96&h=96&fit=crop&crop=face",
    stars: 5,
  },
];

export function Testimonials() {
  const { t } = useTranslation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrent((c) => (c + 1) % testimonials.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const item = testimonials[current];

  return (
    <section
      ref={ref}
      style={{
        padding: "100px 24px",
        background: "linear-gradient(180deg, transparent, rgba(201,152,42,0.02), transparent)",
      }}
    >
      <div style={{ maxWidth: "780px", margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          style={{ textAlign: "center", marginBottom: "56px" }}
        >
          <h2 className="section-heading">{t("testimonials.title")}</h2>
          <p className="section-sub" style={{ marginTop: "16px" }}>{t("testimonials.subtitle")}</p>
        </motion.div>

        <div style={{ position: "relative", minHeight: "280px" }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={current}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="glass-card"
              style={{ padding: "40px 36px", textAlign: "center", position: "absolute", width: "100%", boxSizing: "border-box" }}
            >
              <div style={{
                fontSize: "3rem", color: "var(--gold)", lineHeight: 1,
                marginBottom: "20px", opacity: 0.5,
              }}>
                "
              </div>

              <div style={{ display: "flex", gap: "4px", justifyContent: "center", marginBottom: "16px" }}>
                {Array.from({ length: item.stars }).map((_, i) => (
                  <span key={i} style={{ color: "var(--gold)", fontSize: "1rem" }}>★</span>
                ))}
              </div>

              <p style={{
                color: "var(--text-secondary)", fontSize: "1.05rem",
                lineHeight: 1.8, marginBottom: "28px", fontStyle: "italic",
              }}>
                {t(item.textKey)}
              </p>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "14px" }}>
                <img
                  src={item.photo}
                  alt={t(item.nameKey)}
                  style={{
                    width: "56px", height: "56px", borderRadius: "50%",
                    objectFit: "cover",
                    border: "2px solid var(--border-gold)",
                    boxShadow: "0 0 16px rgba(201,152,42,0.3)",
                  }}
                  onError={(e) => {
                    const el = e.currentTarget;
                    el.style.display = "none";
                    const parent = el.parentElement;
                    if (parent) {
                      const fallback = document.createElement("div");
                      fallback.style.cssText = "width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#F0C060,#C9982A);display:flex;align-items:center;justify-content:center;font-size:1.2rem;font-weight:800;color:#0F0F14;border:2px solid #C9982A";
                      fallback.textContent = t(item.nameKey).charAt(0);
                      parent.insertBefore(fallback, el);
                    }
                  }}
                />
                <div style={{ textAlign: "start" }}>
                  <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{t(item.nameKey)}</div>
                  <div style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{t(item.roleKey)}</div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div style={{
          display: "flex", gap: "8px", justifyContent: "center", marginTop: "300px",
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
