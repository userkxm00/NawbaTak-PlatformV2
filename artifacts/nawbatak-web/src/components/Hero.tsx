import { useTranslation } from "react-i18next";
import { motion, type Variants } from "framer-motion";
import { useAuth } from "../contexts/AuthContext";

const particles = Array.from({ length: 20 }, (_, i) => ({
  id: i,
  x: Math.random() * 100,
  y: Math.random() * 100,
  size: Math.random() * 3 + 1,
  duration: Math.random() * 8 + 4,
  delay: Math.random() * 4,
}));

const wordVariants: Variants = {
  hidden: { opacity: 0, y: 40 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay: i * 0.12, ease: "easeOut" as const },
  }),
};

export function Hero({ onLoginClick, onBarberClick }: { onLoginClick: () => void; onBarberClick?: () => void }) {
  const { t, i18n } = useTranslation();
  const { user, loading } = useAuth();
  const isRTL = i18n.language === "ar";

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const headingText: string = t("hero.heading");
  const words = headingText.split(" ");

  return (
    <section
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        position: "relative",
        overflow: "hidden",
        padding: "120px 24px 80px",
      }}
    >
      <div style={{
        position: "absolute", inset: 0, zIndex: 0,
        background: "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(201,152,42,0.08) 0%, transparent 70%)",
      }} />

      {particles.map((p) => (
        <motion.div
          key={p.id}
          style={{
            position: "absolute",
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            borderRadius: "50%",
            background: "rgba(201,152,42,0.4)",
            zIndex: 0,
          }}
          animate={{ y: [0, -30, 0], opacity: [0.2, 0.7, 0.2] }}
          transition={{ duration: p.duration, delay: p.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}

      <div style={{ position: "absolute", inset: 0, zIndex: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <BarberIllustration />
      </div>

      <div style={{ position: "relative", zIndex: 1, maxWidth: "800px", width: "100%", textAlign: "center" }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          style={{
            display: "inline-flex", alignItems: "center", gap: "8px",
            background: "rgba(201,152,42,0.1)", border: "1px solid var(--border-gold)",
            borderRadius: "100px", padding: "6px 18px",
            marginBottom: "24px", fontSize: "0.8rem", color: "var(--gold)",
            fontWeight: 600,
          }}
        >
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--gold)", display: "inline-block" }} />
          {t("hero.badge")}
        </motion.div>

        <h1
          style={{
            fontSize: "clamp(2.5rem, 8vw, 5.5rem)",
            fontWeight: 900,
            lineHeight: 1.1,
            marginBottom: "24px",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "center",
            gap: isRTL ? "0.3em" : "0.25em",
          }}
        >
          {words.map((word, i) => (
            <motion.span
              key={i}
              custom={i}
              variants={wordVariants}
              initial="hidden"
              animate="visible"
              style={{
                background: "linear-gradient(135deg, #F0C060 0%, #C9982A 50%, #EAEAEA 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                display: "inline-block",
              }}
            >
              {word}
            </motion.span>
          ))}
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.25 }}
          style={{
            color: "var(--text-secondary)",
            fontSize: "clamp(1rem, 2.5vw, 1.2rem)",
            marginBottom: "40px",
            lineHeight: 1.7,
            maxWidth: "600px",
            margin: "0 auto 40px",
          }}
        >
          {t("hero.subheading")}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.4 }}
          style={{ display: "flex", gap: "16px", justifyContent: "center", flexWrap: "wrap" }}
        >
          <button
            className="gold-btn"
            onClick={onBarberClick ?? onLoginClick}
            style={{ padding: "14px 32px", fontSize: "1rem", borderRadius: "12px", fontWeight: 700 }}
          >
            {user && !loading ? `🚀 ${t("nav.dashboard")}` : `✂ ${t("hero.ctaBarber")}`}
          </button>
          <button
            className="outline-btn"
            onClick={() => scrollTo("how-it-works")}
            style={{ padding: "14px 32px", fontSize: "1rem", borderRadius: "12px" }}
          >
            {t("hero.ctaCustomer")} ←
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7, duration: 0.6 }}
          style={{
            display: "flex", gap: "48px", justifyContent: "center",
            marginTop: "64px", flexWrap: "wrap",
          }}
        >
          {[
            { num: "1000+", label: t("hero.stat1Label") },
            { num: "50K+", label: t("hero.stat2Label") },
            { num: "120K+", label: t("hero.stat3Label") },
          ].map((stat) => (
            <div key={stat.label} style={{ textAlign: "center" }}>
              <div style={{
                fontSize: "2rem", fontWeight: 900,
                background: "linear-gradient(135deg, #F0C060, #C9982A)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
              }}>
                {stat.num}
              </div>
              <div style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginTop: "4px" }}>
                {stat.label}
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}

function BarberIllustration() {
  return (
    <motion.div
      animate={{ rotate: [0, 360] }}
      transition={{ duration: 60, repeat: Infinity, ease: "linear" }}
      style={{ width: "500px", height: "500px", opacity: 0.04, position: "absolute" }}
    >
      <svg viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="100" cy="100" r="90" stroke="#C9982A" strokeWidth="0.5" strokeDasharray="4 8" />
        <circle cx="100" cy="100" r="70" stroke="#C9982A" strokeWidth="0.5" strokeDasharray="2 6" />
        <circle cx="100" cy="100" r="50" stroke="#C9982A" strokeWidth="0.5" />
        <path d="M100 20 L100 180 M20 100 L180 100" stroke="#C9982A" strokeWidth="0.5" />
        <path d="M30 30 L170 170 M170 30 L30 170" stroke="#C9982A" strokeWidth="0.3" />
      </svg>
    </motion.div>
  );
}
