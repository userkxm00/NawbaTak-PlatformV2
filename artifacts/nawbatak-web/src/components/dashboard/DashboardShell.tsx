import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";

type NavItem = {
  path: string;
  icon: string;
  label: string;
};

const NAV_ITEMS: NavItem[] = [
  { path: "/dashboard/home", icon: "🏠", label: "الرئيسية" },
  { path: "/dashboard/queue", icon: "👥", label: "إدارة الطابور" },
  { path: "/dashboard/appointments", icon: "📅", label: "المواعيد" },
  { path: "/dashboard/analytics", icon: "📊", label: "التحليلات" },
  { path: "/dashboard/services", icon: "✂️", label: "الخدمات" },
  { path: "/dashboard/staff", icon: "👨‍👨‍👦", label: "إدارة الطاقم" },
  { path: "/dashboard/inventory", icon: "🛍️", label: "المتجر والمخزون" },
  { path: "/dashboard/reviews", icon: "⭐", label: "التقييمات" },
  { path: "/dashboard/settings", icon: "⚙️", label: "إعدادات الصالون" },
  { path: "/dashboard/subscription", icon: "💎", label: "الاشتراك" },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { salon, profile } = useDashboard();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  const sidebarContent = (
    <div style={{
      width: "240px", minHeight: "100vh", background: "rgba(15,15,20,0.98)",
      borderInlineEnd: "1px solid var(--border-subtle)",
      display: "flex", flexDirection: "column",
      padding: "20px 0",
      backdropFilter: "blur(20px)",
    }}>
      <div style={{ padding: "0 16px 20px", borderBottom: "1px solid var(--border-subtle)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1.1rem", fontWeight: 700, color: "#1A1A24", flexShrink: 0,
          }}>
            ✂️
          </div>
          <div style={{ overflow: "hidden" }}>
            <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--gold)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {salon?.name_ar ?? salon?.name ?? "صالونك"}
            </div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
              {profile?.full_name ?? "الحلاق"}
            </div>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: "2px" }}>
        {NAV_ITEMS.map((item) => {
          const active = location === item.path || (item.path === "/dashboard/home" && location === "/dashboard");
          return (
            <Link key={item.path} href={item.path} onClick={() => setSidebarOpen(false)}>
              <div style={{
                display: "flex", alignItems: "center", gap: "10px",
                padding: "10px 12px", borderRadius: "10px", cursor: "pointer",
                background: active ? "rgba(201,152,42,0.12)" : "transparent",
                border: `1px solid ${active ? "rgba(201,152,42,0.25)" : "transparent"}`,
                color: active ? "var(--gold)" : "var(--text-secondary)",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => { if (!active) { (e.currentTarget as HTMLDivElement).style.background = "rgba(255,255,255,0.04)"; (e.currentTarget as HTMLDivElement).style.color = "var(--text-primary)"; }}}
              onMouseLeave={(e) => { if (!active) { (e.currentTarget as HTMLDivElement).style.background = "transparent"; (e.currentTarget as HTMLDivElement).style.color = "var(--text-secondary)"; }}}
              >
                <span style={{ fontSize: "1rem", width: "20px", textAlign: "center" }}>{item.icon}</span>
                <span style={{ fontSize: "0.85rem", fontWeight: active ? 700 : 400 }}>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: "12px 8px", borderTop: "1px solid var(--border-subtle)" }}>
        <Link href="/">
          <div style={{
            display: "flex", alignItems: "center", gap: "10px",
            padding: "9px 12px", borderRadius: "10px", cursor: "pointer",
            color: "var(--text-muted)", fontSize: "0.82rem",
          }}>
            <span>🌐</span><span>العودة للموقع</span>
          </div>
        </Link>
        <button
          onClick={handleSignOut}
          style={{
            width: "100%", display: "flex", alignItems: "center", gap: "10px",
            padding: "9px 12px", borderRadius: "10px", cursor: "pointer",
            background: "transparent", border: "none",
            color: "var(--accent-red)", fontSize: "0.82rem",
            fontFamily: "inherit", textAlign: "start",
          }}
        >
          <span>🚪</span><span>تسجيل الخروج</span>
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg-dark)", direction: "rtl" }}>
      <div style={{ display: "none" }} className="dash-sidebar-desktop">
        {sidebarContent}
      </div>

      <aside style={{ width: "240px", flexShrink: 0, display: "flex", flexDirection: "column" }} className="dash-sidebar">
        {sidebarContent}
      </aside>

      <AnimatePresence>
        {sidebarOpen && (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setSidebarOpen(false)}
              style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 40 }}
            />
            <motion.div
              key="mobile-sidebar"
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              style={{ position: "fixed", top: 0, insetInlineEnd: 0, bottom: 0, zIndex: 50, width: "240px" }}
            >
              {sidebarContent}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <main style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, overflowX: "hidden" }}>
        <header style={{
          height: "56px", borderBottom: "1px solid var(--border-subtle)",
          background: "rgba(15,15,20,0.9)", backdropFilter: "blur(10px)",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "0 20px", position: "sticky", top: 0, zIndex: 30,
        }}>
          <button
            onClick={() => setSidebarOpen(true)}
            style={{
              background: "none", border: "1px solid var(--border-subtle)",
              borderRadius: "8px", padding: "6px 10px", cursor: "pointer",
              color: "var(--text-secondary)", fontSize: "1rem",
            }}
            className="dash-hamburger"
          >
            ☰
          </button>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div style={{
              width: 8, height: 8, borderRadius: "50%",
              background: "var(--accent-green)",
              boxShadow: "0 0 6px rgba(29,158,117,0.6)",
            }} />
            <span style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>مباشر</span>
          </div>

          <div style={{ fontWeight: 700, color: "var(--gold)", fontSize: "1rem" }}>
            نوبتك 💈
          </div>
        </header>

        <div style={{ flex: 1, padding: "24px", overflowY: "auto" }}>
          {children}
        </div>
      </main>

      <style>{`
        @media (min-width: 768px) {
          .dash-hamburger { display: none !important; }
        }
        @media (max-width: 767px) {
          .dash-sidebar { display: none !important; }
        }
      `}</style>
    </div>
  );
}
