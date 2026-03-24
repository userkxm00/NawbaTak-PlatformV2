import { useTranslation } from "react-i18next";
import { useState } from "react";

type NavTab = {
  icon: string;
  label: "nav.home" | "nav.features" | "nav.pricing" | "nav.login";
  action: () => void;
};

interface BottomNavProps {
  onLoginClick: () => void;
}

export function BottomNav({ onLoginClick }: BottomNavProps) {
  const { t } = useTranslation();
  const [active, setActive] = useState(0);

  const tabs: NavTab[] = [
    {
      icon: "🏠",
      label: "nav.home",
      action: () => { setActive(0); window.scrollTo({ top: 0, behavior: "smooth" }); },
    },
    {
      icon: "✨",
      label: "nav.features",
      action: () => { setActive(1); document.getElementById("features")?.scrollIntoView({ behavior: "smooth" }); },
    },
    {
      icon: "💰",
      label: "nav.pricing",
      action: () => { setActive(2); document.getElementById("pricing")?.scrollIntoView({ behavior: "smooth" }); },
    },
    {
      icon: "👤",
      label: "nav.login",
      action: () => { setActive(3); onLoginClick(); },
    },
  ];

  return (
    <nav style={{
      position: "fixed",
      bottom: 0, left: 0, right: 0,
      height: "72px",
      background: "rgba(15,15,20,0.94)",
      backdropFilter: "blur(20px)",
      borderTop: "1px solid var(--border-gold)",
      display: "grid",
      gridTemplateColumns: `repeat(${tabs.length}, 1fr)`,
      zIndex: 100,
    }}>
      {tabs.map((tab, i) => (
        <button
          key={tab.label}
          onClick={tab.action}
          style={{
            background: "none", border: "none", cursor: "pointer",
            display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            gap: "4px", color: active === i ? "var(--gold)" : "var(--text-muted)",
            fontSize: "0.65rem", fontWeight: active === i ? 700 : 400,
            transition: "color 0.2s",
          }}
        >
          <span style={{ fontSize: "1.3rem" }}>{tab.icon}</span>
          <span>{t(tab.label)}</span>
        </button>
      ))}
    </nav>
  );
}
