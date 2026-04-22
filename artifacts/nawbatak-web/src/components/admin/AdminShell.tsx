import { useState } from "react";
import { Link, useLocation } from "wouter";
import { supabase } from "../../lib/supabase";

type NavItem = { path: string; icon: string; label: string };

const NAV_ITEMS: NavItem[] = [
  { path: "/admin/overview", icon: "📊", label: "نظرة عامة" },
  { path: "/admin/salons", icon: "✂️", label: "الصالونات" },
  { path: "/admin/users", icon: "👥", label: "المستخدمون" },
  { path: "/admin/license-keys", icon: "🔑", label: "مفاتيح الترخيص" },
  { path: "/admin/subscriptions", icon: "💎", label: "الاشتراكات" },
  { path: "/admin/notifications", icon: "📢", label: "الإشعارات" },
  { path: "/admin/settings", icon: "⚙️", label: "الإعدادات" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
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
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{
            width: 36, height: 36, borderRadius: "50%",
            background: "linear-gradient(135deg, #ff6b6b, #e74c3c)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: "1.1rem", flexShrink: 0,
          }}>🛡️</div>
          <div>
            <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "#ff6b6b" }}>Super Admin</div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>نوبتك — لوحة التحكم</div>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: "12px 8px", display: "flex", flexDirection: "column", gap: "2px" }}>
        {NAV_ITEMS.map((item) => {
          const active = location.startsWith(item.path);
          return (
            <Link key={item.path} href={item.path} onClick={() => setSidebarOpen(false)}>
              <div style={{
                display: "flex", alignItems: "center", gap: "10px",
                padding: "10px 12px", borderRadius: "10px", cursor: "pointer",
                background: active ? "rgba(255,107,107,0.12)" : "transparent",
                border: `1px solid ${active ? "rgba(255,107,107,0.25)" : "transparent"}`,
                color: active ? "#ff6b6b" : "var(--text-secondary)",
                transition: "all 0.15s",
              }}
              onMouseEnter={(e) => { if (!active) { (e.currentTarget as HTMLDivElement).style.background = "rgba(255,255,255,0.04)"; }}}
              onMouseLeave={(e) => { if (!active) { (e.currentTarget as HTMLDivElement).style.background = "transparent"; }}}
              >
                <span style={{ fontSize: "1rem", width: "20px", textAlign: "center" }}>{item.icon}</span>
                <span style={{ fontSize: "0.85rem", fontWeight: active ? 700 : 400 }}>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border-subtle)" }}>
        <Link href="/dashboard/home">
          <div style={{
            display: "flex", alignItems: "center", gap: "8px", padding: "8px 10px",
            borderRadius: "8px", cursor: "pointer", color: "var(--text-muted)", fontSize: "0.8rem",
          }}>
            ↩ لوحة الحلاق
          </div>
        </Link>
        <button onClick={handleSignOut} style={{
          width: "100%", display: "flex", alignItems: "center", gap: "8px",
          padding: "8px 10px", borderRadius: "8px", cursor: "pointer",
          background: "transparent", border: "none", color: "#f87171", fontSize: "0.8rem",
          fontFamily: "inherit", textAlign: "start",
        }}>
          🚪 تسجيل الخروج
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg-dark)", direction: "rtl" }}>
      <div className="desktop-sidebar" style={{ display: "none" }}>
        {sidebarContent}
      </div>
      <style>{`@media(min-width:768px){.desktop-sidebar{display:block !important}}.mobile-menu-btn{display:none}@media(max-width:767px){.mobile-menu-btn{display:flex !important}}`}</style>

      {sidebarOpen && (
        <div
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 40 }}
          onClick={() => setSidebarOpen(false)}
        />
      )}
      {sidebarOpen && (
        <div style={{ position: "fixed", insetInlineStart: 0, top: 0, zIndex: 50 }}>
          {sidebarContent}
        </div>
      )}

      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div className="mobile-menu-btn" style={{
          padding: "12px 16px", background: "rgba(15,15,20,0.95)",
          borderBottom: "1px solid var(--border-subtle)",
          alignItems: "center", gap: "12px",
        }}>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            style={{ background: "none", border: "none", color: "var(--text-primary)", cursor: "pointer", fontSize: "1.3rem" }}
          >☰</button>
          <span style={{ fontWeight: 700, color: "#ff6b6b", fontSize: "0.9rem" }}>🛡️ Super Admin</span>
        </div>

        <div style={{ flex: 1, padding: "24px", overflowY: "auto" }}>
          {children}
        </div>
      </div>
    </div>
  );
}
