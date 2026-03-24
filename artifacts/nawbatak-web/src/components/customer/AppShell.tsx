import { type ReactNode } from "react";
import { useLocation, Link } from "wouter";
import { useTranslation } from "react-i18next";
import { useAuth } from "../../contexts/AuthContext";
import { useNotificationCount } from "../../hooks/useNotificationCount";

interface AppShellProps {
  children: ReactNode;
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
}

export function AppShell({ children, title, showBack, onBack }: AppShellProps) {
  const [location, navigate] = useLocation();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const unread = useNotificationCount();
  const isRTL = i18n.language === "ar";

  const tabs = [
    { path: "/app", icon: "🏠", label: t("app.home") },
    { path: "/app/bookings", icon: "📋", label: t("app.bookings") },
    { path: "/app/notifications", icon: "🔔", label: t("app.notifications"), badge: unread },
    { path: "/app/profile", icon: "👤", label: t("app.profile") },
  ];

  const activeTab = tabs.find(t => location === t.path || (t.path !== "/app" && location.startsWith(t.path)));

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-dark)", display: "flex", flexDirection: "column" }}>
      <header style={{
        position: "sticky", top: 0, zIndex: 50,
        background: "rgba(15,15,20,0.94)", backdropFilter: "blur(20px)",
        borderBottom: "1px solid var(--border-subtle)",
        padding: "0 16px", height: "60px",
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {showBack && (
            <button
              onClick={onBack ?? (() => history.back())}
              style={{ background: "none", border: "none", cursor: "pointer", color: "var(--gold)", fontSize: "1.2rem", padding: "4px" }}
            >
              {isRTL ? "→" : "←"}
            </button>
          )}
          {title ? (
            <h1 style={{ fontWeight: 700, fontSize: "1rem", color: "var(--text-primary)", margin: 0 }}>{title}</h1>
          ) : (
            <Link href="/app" style={{ textDecoration: "none" }}>
              <span style={{
                fontWeight: 800, fontSize: "1.1rem",
                background: "linear-gradient(135deg, #F0C060, #C9982A)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
              }}>NawbaTak</span>
            </Link>
          )}
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
          <Link href="/app/notifications" style={{ textDecoration: "none", position: "relative" }}>
            <span style={{ fontSize: "1.3rem" }}>🔔</span>
            {unread > 0 && (
              <span style={{
                position: "absolute", top: "-4px", right: "-4px",
                background: "var(--gold)", color: "#0F0F14",
                borderRadius: "50%", width: "16px", height: "16px",
                fontSize: "0.6rem", fontWeight: 700,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>{unread > 9 ? "9+" : unread}</span>
            )}
          </Link>
        </div>
      </header>

      <main style={{ flex: 1, paddingBottom: "72px" }}>
        {children}
      </main>

      <nav style={{
        position: "fixed", bottom: 0, left: 0, right: 0,
        height: "72px",
        background: "rgba(15,15,20,0.94)", backdropFilter: "blur(20px)",
        borderTop: "1px solid var(--border-gold)",
        display: "grid", gridTemplateColumns: `repeat(${tabs.length}, 1fr)`,
        zIndex: 100,
      }}>
        {tabs.map((tab) => {
          const isActive = location === tab.path || (tab.path !== "/app" && location.startsWith(tab.path));
          return (
            <Link key={tab.path} href={tab.path} style={{ textDecoration: "none" }}>
              <button style={{
                width: "100%", height: "100%",
                background: "none", border: "none", cursor: "pointer",
                display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
                gap: "4px", color: isActive ? "var(--gold)" : "var(--text-muted)",
                fontSize: "0.6rem", fontWeight: isActive ? 700 : 400,
                position: "relative",
              }}>
                <span style={{ fontSize: "1.3rem" }}>{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.badge != null && tab.badge > 0 && !isActive && (
                  <span style={{
                    position: "absolute", top: "10px", right: "calc(50% - 12px)",
                    background: "var(--gold)", color: "#0F0F14",
                    borderRadius: "50%", width: "14px", height: "14px",
                    fontSize: "0.55rem", fontWeight: 700,
                    display: "flex", alignItems: "center", justifyContent: "center",
                  }}>{tab.badge > 9 ? "9+" : tab.badge}</span>
                )}
              </button>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
