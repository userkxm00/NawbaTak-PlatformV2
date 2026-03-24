import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";
import type { Database } from "@workspace/types";
import { AppShell } from "../../components/customer/AppShell";
import { Skeleton } from "../../components/customer/Skeleton";

type Notification = Database["public"]["Tables"]["notifications"]["Row"];

const TYPE_ICONS: Record<string, string> = {
  queue_called: "📢",
  queue_update: "🔄",
  appointment_confirmed: "✅",
  appointment_reminder: "⏰",
  appointment_cancelled: "❌",
  system: "ℹ️",
};

export function NotificationsPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("sent_at", { ascending: false })
      .limit(50);
    setNotifications(data ?? []);
    setLoading(false);

    const unread = (data ?? []).filter((n) => !n.is_read).map((n) => n.id);
    if (unread.length > 0) {
      await supabase.from("notifications").update({ is_read: true }).in("id", unread);
    }
  }, [user]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  return (
    <AppShell title={t("app.notifications")}>
      <div style={{ padding: "16px" }}>
        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} height="70px" />)}
          </div>
        ) : notifications.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <div style={{ fontSize: "3rem", marginBottom: "16px" }}>🔔</div>
            <p style={{ color: "var(--text-muted)" }}>{t("app.noNotifications")}</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {notifications.map((notif, i) => (
              <motion.div
                key={notif.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.03 }}
              >
                <div
                  className="glass-card"
                  style={{
                    padding: "14px 16px",
                    borderColor: notif.is_read ? "var(--border-subtle)" : "var(--border-gold)",
                    background: notif.is_read ? "rgba(255,255,255,0.02)" : "rgba(201,152,42,0.06)",
                    display: "flex", gap: "12px", alignItems: "flex-start",
                  }}
                >
                  <span style={{ fontSize: "1.4rem", flexShrink: 0, marginTop: "2px" }}>
                    {TYPE_ICONS[notif.type] ?? "🔔"}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: notif.is_read ? 400 : 700, color: "var(--text-primary)", fontSize: "0.9rem", marginBottom: "4px" }}>
                      {notif.title}
                    </div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.8rem", lineHeight: 1.5 }}>
                      {notif.message}
                    </div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.7rem", marginTop: "6px" }}>
                      {new Date(notif.sent_at).toLocaleString()}
                    </div>
                  </div>
                  {!notif.is_read && (
                    <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--gold)", flexShrink: 0, marginTop: "6px" }} />
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
