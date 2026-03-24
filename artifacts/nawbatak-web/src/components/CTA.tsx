import { useTranslation } from "react-i18next";
import { motion, useInView } from "framer-motion";
import { useRef, useCallback } from "react";
import confetti from "canvas-confetti";

export function CTA() {
  const { t } = useTranslation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  const handleConfetti = useCallback(() => {
    const colors = ["#C9982A", "#F0C060", "#EAEAEA", "#8B6914"];
    confetti({
      particleCount: 120,
      spread: 100,
      origin: { y: 0.6 },
      colors,
      gravity: 0.9,
      scalar: 1.1,
    });
    setTimeout(() => {
      confetti({
        particleCount: 60,
        angle: 60,
        spread: 60,
        origin: { x: 0, y: 0.7 },
        colors,
      });
      confetti({
        particleCount: 60,
        angle: 120,
        spread: 60,
        origin: { x: 1, y: 0.7 },
        colors,
      });
    }, 300);
  }, []);

  return (
    <section
      ref={ref}
      style={{ padding: "100px 24px" }}
    >
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={inView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.7 }}
        style={{
          maxWidth: "750px",
          margin: "0 auto",
          textAlign: "center",
        }}
      >
        <div
          className="glass-card animate-pulse-gold"
          style={{
            padding: "64px 40px",
            background: "linear-gradient(160deg, rgba(201,152,42,0.1) 0%, rgba(26,26,36,0.8) 100%)",
            border: "1px solid rgba(201,152,42,0.35)",
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div style={{
            position: "absolute", inset: 0, zIndex: 0,
            background: "radial-gradient(ellipse 60% 40% at 50% 100%, rgba(201,152,42,0.08) 0%, transparent 70%)",
          }} />

          <div style={{ position: "relative", zIndex: 1 }}>
            <div style={{ fontSize: "3rem", marginBottom: "16px" }}>✂️</div>
            <h2
              className="section-heading"
              style={{ marginBottom: "16px" }}
            >
              {t("cta.title")}
            </h2>
            <p style={{
              color: "var(--text-secondary)", marginBottom: "40px",
              fontSize: "1.05rem", maxWidth: "500px", margin: "0 auto 40px",
            }}>
              {t("cta.subtitle")}
            </p>

            <div style={{ display: "flex", gap: "16px", justifyContent: "center", flexWrap: "wrap" }}>
              <button
                className="gold-btn"
                onClick={handleConfetti}
                style={{ padding: "16px 36px", fontSize: "1.05rem", borderRadius: "12px", fontWeight: 800 }}
              >
                🎉 {t("cta.button")}
              </button>
            </div>

            <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "20px" }}>
              {t("cta.noCreditCard")}
            </p>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
