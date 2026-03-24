import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";
import type { Database } from "@workspace/types";
import { AppShell } from "../../components/customer/AppShell";
import { Skeleton } from "../../components/customer/Skeleton";

type QueueEntry = Database["public"]["Tables"]["queue_entries"]["Row"] & {
  salons?: { name: string; name_ar?: string | null };
};

type Appointment = Database["public"]["Tables"]["appointments"]["Row"] & {
  salons?: { name: string; name_ar?: string | null };
  services?: { name_ar: string; name_fr?: string | null; name_en?: string | null };
};

type Tab = "active" | "completed" | "cancelled";

const QUEUE_STATUS_COLORS: Record<string, string> = {
  waiting: "#F0C060",
  in_progress: "#4ade80",
  done: "#a78bfa",
  cancelled: "#f87171",
  no_show: "#9ca3af",
};

const APPT_STATUS_COLORS: Record<string, string> = {
  pending: "#F0C060",
  confirmed: "#4ade80",
  completed: "#a78bfa",
  cancelled: "#f87171",
  no_show: "#9ca3af",
};

function isQueueActive(status: string) {
  return status === "waiting" || status === "in_progress";
}
function isQueueDone(status: string) {
  return status === "done" || status === "no_show";
}
function isQueueCancelled(status: string) {
  return status === "cancelled";
}
function isApptActive(status: string) {
  return status === "pending" || status === "confirmed";
}
function isApptDone(status: string) {
  return status === "completed" || status === "no_show";
}
function isApptCancelled(status: string) {
  return status === "cancelled";
}

export function BookingsPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("active");
  const [queues, setQueues] = useState<QueueEntry[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [qRes, aRes] = await Promise.all([
      supabase
        .from("queue_entries")
        .select("*, salons(name, name_ar)")
        .eq("customer_id", user.id)
        .order("joined_at", { ascending: false })
        .limit(50),
      supabase
        .from("appointments")
        .select("*, salons(name, name_ar), services(name_ar, name_fr, name_en)")
        .eq("customer_id", user.id)
        .order("appointment_datetime", { ascending: false })
        .limit(50),
    ]);
    setQueues((qRes.data ?? []) as QueueEntry[]);
    setAppointments((aRes.data ?? []) as Appointment[]);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const getSalonName = (item: QueueEntry | Appointment) =>
    i18n.language === "ar" && item.salons?.name_ar ? item.salons.name_ar : (item.salons?.name ?? "");

  const getServiceName = (item: Appointment) => {
    if (i18n.language === "fr" && item.services?.name_fr) return item.services.name_fr;
    if (i18n.language === "en" && item.services?.name_en) return item.services.name_en;
    return item.services?.name_ar ?? "";
  };

  const activeQueues = queues.filter((q) => isQueueActive(q.status));
  const doneQueues = queues.filter((q) => isQueueDone(q.status));
  const cancelledQueues = queues.filter((q) => isQueueCancelled(q.status));

  const activeAppts = appointments.filter((a) => isApptActive(a.status));
  const doneAppts = appointments.filter((a) => isApptDone(a.status));
  const cancelledAppts = appointments.filter((a) => isApptCancelled(a.status));

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "active", label: t("app.tabActive"), count: activeQueues.length + activeAppts.length },
    { key: "completed", label: t("app.tabCompleted"), count: doneQueues.length + doneAppts.length },
    { key: "cancelled", label: t("app.tabCancelled"), count: cancelledQueues.length + cancelledAppts.length },
  ];

  const currentQueues = tab === "active" ? activeQueues : tab === "completed" ? doneQueues : cancelledQueues;
  const currentAppts = tab === "active" ? activeAppts : tab === "completed" ? doneAppts : cancelledAppts;
  const totalCount = currentQueues.length + currentAppts.length;

  return (
    <AppShell title={t("app.myBookings")}>
      <div style={{ padding: "16px" }}>
        <div style={{ display: "flex", marginBottom: "20px", background: "rgba(255,255,255,0.05)", borderRadius: "12px", padding: "4px", gap: "2px" }}>
          {tabs.map((tb) => (
            <button
              key={tb.key}
              onClick={() => setTab(tb.key)}
              style={{
                flex: 1, padding: "8px 4px", borderRadius: "8px", cursor: "pointer",
                border: "none", fontWeight: tab === tb.key ? 700 : 400, fontSize: "0.8rem",
                background: tab === tb.key ? "rgba(201,152,42,0.2)" : "transparent",
                color: tab === tb.key ? "var(--gold)" : "var(--text-muted)",
                transition: "all 0.2s", position: "relative",
              }}
            >
              {tb.label}
              {tb.count > 0 && (
                <span style={{
                  marginInlineStart: "4px",
                  background: tab === tb.key ? "var(--gold)" : "rgba(255,255,255,0.15)",
                  color: tab === tb.key ? "#0F0F14" : "var(--text-muted)",
                  borderRadius: "20px", padding: "1px 6px", fontSize: "0.65rem", fontWeight: 700,
                }}>{tb.count}</span>
              )}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height="90px" />)}
          </div>
        ) : totalCount === 0 ? (
          <EmptyState tab={tab} t={t} />
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {currentQueues.map((entry, i) => (
              <motion.div key={entry.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <Link href={isQueueActive(entry.status) ? `/app/queue/${entry.id}` : "#"} style={{ textDecoration: "none" }}>
                  <div className="glass-card" style={{ padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: isQueueActive(entry.status) ? "pointer" : "default" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "2px" }}>
                        <span style={{ fontSize: "0.7rem", background: "rgba(255,255,255,0.07)", borderRadius: "6px", padding: "2px 6px", color: "var(--text-muted)" }}>🚶 {t("app.queueTab")}</span>
                      </div>
                      <div style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "0.95rem" }}>{getSalonName(entry)}</div>
                      <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: "4px" }}>
                        #{entry.position} · {new Date(entry.queue_date).toLocaleDateString()}
                      </div>
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <StatusBadge color={QUEUE_STATUS_COLORS[entry.status] ?? "#F0C060"} label={t(`app.status_${entry.status}`)} />
                      {isQueueActive(entry.status) && <div style={{ fontSize: "0.7rem", color: "var(--gold)", marginTop: "4px" }}>→ {t("app.track")}</div>}
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
            {currentAppts.map((appt, i) => (
              <motion.div key={appt.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (currentQueues.length + i) * 0.04 }}>
                <div className="glass-card" style={{ padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "2px" }}>
                      <span style={{ fontSize: "0.7rem", background: "rgba(255,255,255,0.07)", borderRadius: "6px", padding: "2px 6px", color: "var(--text-muted)" }}>📅 {t("app.appointmentsTab")}</span>
                    </div>
                    <div style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "0.95rem" }}>{getSalonName(appt)}</div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "2px" }}>{getServiceName(appt)}</div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: "4px" }}>
                      {new Date(appt.appointment_datetime).toLocaleString()}
                    </div>
                  </div>
                  <div style={{ textAlign: "center" }}>
                    <StatusBadge color={APPT_STATUS_COLORS[appt.status] ?? "#F0C060"} label={t(`app.appt_${appt.status}`)} />
                    <div style={{ color: "var(--gold)", fontWeight: 700, fontSize: "0.85rem", marginTop: "4px" }}>
                      {appt.duration_minutes} {t("app.min")}
                    </div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function StatusBadge({ color, label }: { color: string; label: string }) {
  return (
    <div style={{
      padding: "4px 10px", borderRadius: "20px", fontSize: "0.72rem", fontWeight: 600,
      color, background: `${color}18`, border: `1px solid ${color}44`,
      whiteSpace: "nowrap",
    }}>{label}</div>
  );
}

function EmptyState({ tab, t }: { tab: Tab; t: (k: string) => string }) {
  const icon = tab === "active" ? "🕐" : tab === "completed" ? "📋" : "🗑";
  const msg = tab === "active" ? t("app.noActiveBookings") : tab === "completed" ? t("app.noCompletedBookings") : t("app.noCancelledBookings");
  return (
    <div style={{ textAlign: "center", padding: "60px 20px" }}>
      <div style={{ fontSize: "3rem", marginBottom: "16px" }}>{icon}</div>
      <p style={{ color: "var(--text-muted)" }}>{msg}</p>
    </div>
  );
}
