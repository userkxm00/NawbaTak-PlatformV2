import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";

const langs = [
  { code: "ar", label: "ع" },
  { code: "fr", label: "FR" },
  { code: "en", label: "EN" },
] as const;

export function MobileLangSwitcher() {
  const { i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const current = langs.find((l) => l.code === i18n.language) ?? langs[0];

  const switchLang = (code: string) => {
    i18n.changeLanguage(code);
    localStorage.setItem("nawbatak_lang", code);
    document.documentElement.dir = code === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = code;
    setOpen(false);
  };

  return (
    <div
      style={{
        position: "fixed",
        bottom: "84px",
        right: "16px",
        zIndex: 110,
      }}
    >
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 10 }}
            style={{
              position: "absolute",
              bottom: "52px",
              right: 0,
              background: "var(--surface)",
              border: "1px solid var(--border-gold)",
              borderRadius: "12px",
              overflow: "hidden",
              boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
            }}
          >
            {langs.map((lang) => (
              <button
                key={lang.code}
                onClick={() => switchLang(lang.code)}
                style={{
                  display: "block", width: "100%", padding: "10px 20px",
                  background: i18n.language === lang.code ? "rgba(201,152,42,0.15)" : "transparent",
                  border: "none", cursor: "pointer",
                  color: i18n.language === lang.code ? "var(--gold)" : "var(--text-secondary)",
                  fontWeight: i18n.language === lang.code ? 700 : 400,
                  fontSize: "0.9rem", textAlign: "center",
                  whiteSpace: "nowrap",
                }}
              >
                {lang.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: "44px", height: "44px",
          borderRadius: "50%",
          background: "rgba(201,152,42,0.15)",
          border: "1px solid var(--border-gold)",
          color: "var(--gold)",
          fontSize: "0.85rem", fontWeight: 700,
          cursor: "pointer",
          backdropFilter: "blur(12px)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}
      >
        {current.label}
      </button>
    </div>
  );
}
