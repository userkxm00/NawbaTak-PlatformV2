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

type Tab = "queue" | "appointments";

const STATUS_COLORS: Record<string, string> = {
  waiting: "#F0C060", in_progress: "#4ade80",
  done: "#a78bfa", cancelled: "#f87171", no_show: "#9ca3af",
  pending: "#F0C060", confirmed: "#4ade80",
  completed: "#a78bfa",
};

export function BookingsPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>("queue");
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

  return (
    <AppShell title={t("app.myBookings")}>
      <div style={{ padding: "16px" }}>
        <div style={{ display: "flex", marginBottom: "20px", background: "rgba(255,255,255,0.05)", borderRadius: "12px", padding: "4px" }}>
          {(["queue", "appointments"] as Tab[]).map((tb) => (
            <button
              key={tb}
              onClick={() => setTab(tb)}
              style={{
                flex: 1, padding: "10px", borderRadius: "8px", cursor: "pointer",
                border: "none", fontWeight: tab === tb ? 700 : 400, fontSize: "0.9rem",
                background: tab === tb ? "rgba(201,152,42,0.2)" : "transparent",
                color: tab === tb ? "var(--gold)" : "var(--text-muted)",
                transition: "all 0.2s",
              }}
            >{t(`app.${tb}Tab`)}</button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height="90px" />)}
          </div>
        ) : tab === "queue" ? (
          queues.length === 0 ? (
            <EmptyState message={t("app.noQueues")} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {queues.map((entry, i) => {
                const isActive = entry.status === "waiting" || entry.status === "in_progress";
                return (
                  <motion.div key={entry.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                    <Link href={isActive ? `/app/queue/${entry.id}` : "#"} style={{ textDecoration: "none" }}>
                      <div className="glass-card" style={{ padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center", cursor: isActive ? "pointer" : "default" }}>
                        <div>
                          <div style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "0.95rem" }}>{getSalonName(entry)}</div>
                          <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: "4px" }}>
                            #{entry.position} · {new Date(entry.queue_date).toLocaleDateString()}
                          </div>
                        </div>
                        <div style={{ textAlign: "center" }}>
                          <div style={{
                            padding: "4px 12px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 600,
                            color: STATUS_COLORS[entry.status] ?? "#F0C060",
                            background: `${STATUS_COLORS[entry.status] ?? "#F0C060"}18`,
                            border: `1px solid ${STATUS_COLORS[entry.status] ?? "#F0C060"}44`,
                          }}>{t(`app.status_${entry.status}`)}</div>
                          {isActive && <div style={{ fontSize: "0.7rem", color: "var(--gold)", marginTop: "4px" }}>→ {t("app.track")}</div>}
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          )
        ) : (
          appointments.length === 0 ? (
            <EmptyState message={t("app.noAppointments")} />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {appointments.map((appt, i) => (
                <motion.div key={appt.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                  <div className="glass-card" style={{ padding: "16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "0.95rem" }}>{getSalonName(appt)}</div>
                      <div style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "2px" }}>{getServiceName(appt)}</div>
                      <div style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginTop: "4px" }}>
                        {new Date(appt.appointment_datetime).toLocaleString()}
                      </div>
                    </div>
                    <div style={{ textAlign: "center" }}>
                      <div style={{
                        padding: "4px 12px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 600,
                        color: STATUS_COLORS[appt.status] ?? "#F0C060",
                        background: `${STATUS_COLORS[appt.status] ?? "#F0C060"}18`,
                        border: `1px solid ${STATUS_COLORS[appt.status] ?? "#F0C060"}44`,
                      }}>{t(`app.appt_${appt.status}`)}</div>
                      <div style={{ color: "var(--gold)", fontWeight: 700, fontSize: "0.85rem", marginTop: "4px" }}>
                        {appt.duration_minutes} {t("app.min")}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )
        )}
      </div>
    </AppShell>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div style={{ textAlign: "center", padding: "60px 20px" }}>
      <div style={{ fontSize: "3rem", marginBottom: "16px" }}>📋</div>
      <p style={{ color: "var(--text-muted)" }}>{message}</p>
    </div>
  );
}
