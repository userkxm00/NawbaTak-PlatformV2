import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";

const langs = [
  { code: "ar", label: "ع", name: "العربية" },
  { code: "fr", label: "FR", name: "Français" },
  { code: "en", label: "EN", name: "English" },
];

interface NavbarProps {
  onLoginClick: () => void;
}

export function Navbar({ onLoginClick }: NavbarProps) {
  const { t, i18n } = useTranslation();
  const { user, loading } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isRTL = i18n.language === "ar";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const switchLang = (code: string) => {
    i18n.changeLanguage(code);
    localStorage.setItem("nawbatak_lang", code);
    document.documentElement.dir = code === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = code;
    setLangOpen(false);
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    setMobileOpen(false);
  };

  const currentLang = langs.find((l) => l.code === i18n.language) || langs[0];

  return (
    <motion.nav
      className="nawbatak-navbar"
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      style={{
        position: "fixed",
        top: 0, left: 0, right: 0,
        zIndex: 100,
        padding: "0 24px",
        height: "72px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        transition: "background 0.3s, backdrop-filter 0.3s",
        background: scrolled ? "rgba(15, 15, 20, 0.92)" : "transparent",
        backdropFilter: scrolled ? "blur(20px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(201,152,42,0.1)" : "none",
      }}
    >
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        style={{ background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: "10px" }}
      >
        <div style={{
          width: 36, height: 36,
          background: "linear-gradient(135deg, #F0C060, #C9982A)",
          borderRadius: "10px",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "1rem", fontWeight: 900, color: "#0F0F14",
        }}>ن</div>
        <span style={{
          fontWeight: 800, fontSize: "1.25rem", letterSpacing: "0.02em",
          background: "linear-gradient(135deg, #F0C060, #C9982A)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
        }}>
          NawbaTak
        </span>
      </button>

      <div className="desktop-nav" style={{ display: "flex", alignItems: "center", gap: "32px" }}>
        {[
          { label: t("nav.howItWorks"), id: "how-it-works" },
          { label: t("nav.features"), id: "features" },
          { label: t("nav.pricing"), id: "pricing" },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => scrollTo(item.id)}
            style={{
              background: "none", border: "none", cursor: "pointer",
              color: "var(--text-secondary)", fontSize: "0.95rem", fontWeight: 500,
              transition: "color 0.2s",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--gold)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--text-secondary)")}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div style={{ position: "relative" }}>
          <button
            onClick={() => setLangOpen(!langOpen)}
            style={{
              background: "rgba(201,152,42,0.1)", border: "1px solid var(--border-gold)",
              borderRadius: "8px", padding: "6px 12px", cursor: "pointer",
              color: "var(--gold)", fontSize: "0.8rem", fontWeight: 600,
              display: "flex", alignItems: "center", gap: "6px",
            }}
          >
            <span>{currentLang.label}</span>
            <span style={{ fontSize: "0.6rem", opacity: 0.7 }}>▼</span>
          </button>
          <AnimatePresence>
            {langOpen && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                style={{
                  position: "absolute",
                  top: "calc(100% + 8px)",
                  [isRTL ? "left" : "right"]: 0,
                  background: "var(--surface)",
                  border: "1px solid var(--border-gold)",
                  borderRadius: "12px",
                  overflow: "hidden",
                  minWidth: "140px",
                  zIndex: 200,
                  boxShadow: "0 8px 32px rgba(0,0,0,0.4)",
                }}
              >
                {langs.map((lang) => (
                  <button
                    key={lang.code}
                    onClick={() => switchLang(lang.code)}
                    style={{
                      width: "100%", padding: "10px 16px",
                      background: i18n.language === lang.code ? "rgba(201,152,42,0.15)" : "transparent",
                      border: "none", cursor: "pointer", textAlign: isRTL ? "right" : "left",
                      color: i18n.language === lang.code ? "var(--gold)" : "var(--text-secondary)",
                      fontSize: "0.9rem", fontWeight: i18n.language === lang.code ? 700 : 400,
                      transition: "background 0.2s",
                      display: "flex", gap: "8px", alignItems: "center",
                    }}
                  >
                    <span style={{ fontWeight: 700, minWidth: "24px" }}>{lang.label}</span>
                    <span>{lang.name}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <button
          onClick={onLoginClick}
          className="gold-btn"
          style={{ padding: "8px 20px", fontSize: "0.9rem", borderRadius: "8px" }}
        >
          {user && !loading ? t("nav.dashboard") : t("nav.login")}
        </button>

        <button
          className="mobile-menu-btn"
          onClick={() => setMobileOpen(!mobileOpen)}
          style={{
            background: "none", border: "none", cursor: "pointer",
            color: "var(--text-primary)", fontSize: "1.5rem", padding: "4px",
          }}
        >
          {mobileOpen ? "✕" : "☰"}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            style={{
              position: "absolute",
              top: "72px", left: 0, right: 0,
              background: "rgba(15,15,20,0.97)",
              borderBottom: "1px solid var(--border-gold)",
              backdropFilter: "blur(20px)",
              display: "flex", flexDirection: "column", padding: "16px 24px 24px",
              gap: "4px",
            }}
          >
            {[
              { label: t("nav.howItWorks"), id: "how-it-works" },
              { label: t("nav.features"), id: "features" },
              { label: t("nav.pricing"), id: "pricing" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => scrollTo(item.id)}
                style={{
                  background: "none", border: "none", cursor: "pointer",
                  color: "var(--text-secondary)", fontSize: "1.1rem", fontWeight: 500,
                  padding: "12px 0", textAlign: isRTL ? "right" : "left",
                  borderBottom: "1px solid var(--border-subtle)",
                }}
              >
                {item.label}
              </button>
            ))}
            <button
              onClick={() => { onLoginClick(); setMobileOpen(false); }}
              className="gold-btn"
              style={{ padding: "12px", fontSize: "1rem", borderRadius: "10px", marginTop: "8px" }}
            >
              {user && !loading ? t("nav.dashboard") : t("nav.login")}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @media (min-width: 768px) {
          .desktop-nav { display: flex !important; }
          .mobile-menu-btn { display: none !important; }
          .nawbatak-navbar { display: flex !important; }
        }
        @media (max-width: 767px) {
          .desktop-nav { display: none !important; }
          .nawbatak-navbar { display: none !important; }
        }
      `}</style>
    </motion.nav>
  );
}
