import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { Link } from "wouter";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";
import type { Database } from "@workspace/types";

type QueueEntry = Database["public"]["Tables"]["queue_entries"]["Row"] & {
  profiles?: { full_name: string | null; phone: string | null } | null;
};

interface Stats {
  customersToday: number;
  earningsToday: number;
  avgRating: number;
  avgWaitMinutes: number;
}

function StatCard({ icon, label, value, color }: { icon: string; label: string; value: string | number; color?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card"
      style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "8px" }}
    >
      <div style={{ fontSize: "1.8rem" }}>{icon}</div>
      <div style={{ fontSize: "1.6rem", fontWeight: 800, color: color ?? "var(--text-primary)" }}>
        {value}
      </div>
      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{label}</div>
    </motion.div>
  );
}

export function DashboardHomePage() {
  const { salonId, salon, refetchSalon } = useDashboard();
  const [stats, setStats] = useState<Stats>({ customersToday: 0, earningsToday: 0, avgRating: 0, avgWaitMinutes: 0 });
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [appointments, setAppointments] = useState<(Database["public"]["Tables"]["appointments"]["Row"] & { services?: { name_ar: string } | null; profiles?: { full_name: string | null } | null })[]>([]);
  const [toggling, setToggling] = useState(false);

  const toggleOpenStatus = async () => {
    if (!salonId || !salon) return;
    setToggling(true);
    try {
      const { error } = await supabase
        .from("salons")
        .update({ is_open_manual: !salon.is_open_manual })
        .eq("id", salonId);
      if (error) throw error;
      await refetchSalon();
    } catch (err) {
      console.error("Failed to toggle open status", err);
    } finally {
      setToggling(false);
    }
  };

  const fetchStats = useCallback(async () => {
    if (!salonId) return;
    const today = new Date().toISOString().split("T")[0];

    const [queueRes, reviewsRes, salonsRes] = await Promise.all([
      supabase.from("queue_entries").select("*").eq("salon_id", salonId).eq("queue_date", today),
      supabase.from("reviews").select("rating").eq("salon_id", salonId),
      supabase.from("salons").select("rating").eq("id", salonId).single(),
    ]);

    const entries = queueRes.data ?? [];
    const doneEntries = entries.filter(e => e.status === "done" && e.completed_at);
    const avgWait = doneEntries.length > 0
      ? Math.round(
          doneEntries.reduce((sum, e) => {
            const waited = (new Date(e.completed_at!).getTime() - new Date(e.joined_at).getTime()) / 60000;
            return sum + waited;
          }, 0) / doneEntries.length
        )
      : 0;
    setStats({
      customersToday: entries.filter(e => e.status === "done" || e.status === "in_progress").length,
      earningsToday: entries.filter(e => e.status === "done").length * 400,
      avgRating: salonsRes.data?.rating ?? 0,
      avgWaitMinutes: avgWait,
    });

    setQueue(
      entries
        .filter(e => e.status === "waiting" || e.status === "in_progress")
        .sort((a, b) => a.position - b.position)
        .slice(0, 5)
    );

    const apptRes = await supabase
      .from("appointments")
      .select("*, services(name_ar), profiles!appointments_customer_id_fkey(full_name)")
      .eq("salon_id", salonId)
      .gte("appointment_datetime", new Date().toISOString())
      .in("status", ["pending", "confirmed"])
      .order("appointment_datetime", { ascending: true })
      .limit(5);
    setAppointments((apptRes.data as typeof appointments) ?? []);
  }, [salonId]);

  useEffect(() => {
    fetchStats();
    if (!salonId) return;
    const channel = supabase
      .channel(`queue:${salonId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "queue_entries", filter: `salon_id=eq.${salonId}` }, () => { fetchStats(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [salonId, fetchStats]);

  const STATUS_COLORS: Record<string, string> = {
    waiting: "#F0C060",
    in_progress: "#4ade80",
    done: "#a78bfa",
  };

  const isOpen = salon?.is_open_manual ?? true;

  return (
    <DashboardShell>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "24px" }}>
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
            <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--gold)", marginBottom: "4px" }}>
              مرحباً 👋
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
              {new Date().toLocaleDateString("ar-DZ", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
            </p>
          </motion.div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={toggleOpenStatus}
            disabled={toggling}
            style={{
              padding: "10px 20px", borderRadius: "12px", border: "none", cursor: "pointer",
              background: isOpen ? "rgba(74,222,128,0.15)" : "rgba(248,113,113,0.15)",
              border: `1px solid ${isOpen ? "rgba(74,222,128,0.3)" : "rgba(248,113,113,0.3)"}`,
              color: isOpen ? "#4ade80" : "#f87171",
              display: "flex", alignItems: "center", gap: "8px", fontWeight: 700,
              fontFamily: "inherit", transition: "all 0.2s"
            }}
          >
            <span style={{ 
              width: "10px", height: "10px", borderRadius: "50%", 
              background: isOpen ? "#4ade80" : "#f87171",
              boxShadow: `0 0 10px ${isOpen ? "#4ade80" : "#f87171"}`
            }} />
            {isOpen ? "الصالون مفتوح" : "الصالون مغلق"}
          </motion.button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "16px", marginBottom: "28px" }}>
          <StatCard icon="👤" label="عملاء اليوم" value={stats.customersToday} color="var(--gold)" />
          <StatCard icon="💰" label="أرباح اليوم (تقديري)" value={`${stats.earningsToday.toLocaleString()} د.ج`} color="#4ade80" />
          <StatCard icon="⭐" label="متوسط التقييم" value={stats.avgRating.toFixed(1)} color="#F0C060" />
          <StatCard icon="⏱" label="متوسط وقت الانتظار" value={stats.avgWaitMinutes > 0 ? `${stats.avgWaitMinutes} دق` : "—"} color="#60a5fa" />
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          <div className="glass-card" style={{ padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2 style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "1rem" }}>
                👥 الطابور المباشر
                <span style={{
                  marginInlineStart: "8px", background: "rgba(29,158,117,0.15)",
                  color: "#4ade80", padding: "2px 8px", borderRadius: "20px", fontSize: "0.72rem",
                }}>مباشر</span>
              </h2>
              <Link href="/dashboard/queue" style={{ textDecoration: "none", color: "var(--gold)", fontSize: "0.78rem" }}>
                إدارة الكل ←
              </Link>
            </div>

            {queue.length === 0 ? (
              <div style={{ textAlign: "center", padding: "30px 0", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                لا يوجد عملاء في الطابور حالياً
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {queue.map((entry, i) => (
                  <div key={entry.id} style={{
                    display: "flex", alignItems: "center", gap: "12px",
                    padding: "10px 12px", borderRadius: "10px",
                    background: i === 0 ? "rgba(201,152,42,0.1)" : "rgba(255,255,255,0.03)",
                    border: `1px solid ${i === 0 ? "rgba(201,152,42,0.3)" : "var(--border-subtle)"}`,
                  }}>
                    <div style={{
                      width: 28, height: 28, borderRadius: "50%",
                      background: i === 0 ? "linear-gradient(135deg, var(--gold-light), var(--gold))" : "rgba(255,255,255,0.06)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "0.8rem", fontWeight: 700,
                      color: i === 0 ? "#1A1A24" : "var(--text-muted)",
                    }}>
                      {entry.position}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                        {entry.customer_name ?? "زبون"}
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                        {entry.customer_phone}
                      </div>
                    </div>
                    <div style={{
                      fontSize: "0.7rem", padding: "2px 8px", borderRadius: "20px",
                      background: `${STATUS_COLORS[entry.status] ?? "#9ca3af"}22`,
                      color: STATUS_COLORS[entry.status] ?? "#9ca3af",
                    }}>
                      {entry.status === "waiting" ? "ينتظر" : entry.status === "in_progress" ? "جارٍ" : entry.status}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="glass-card" style={{ padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2 style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "1rem" }}>📅 المواعيد القادمة</h2>
              <Link href="/dashboard/appointments" style={{ textDecoration: "none", color: "var(--gold)", fontSize: "0.78rem" }}>
                عرض الكل ←
              </Link>
            </div>

            {appointments.length === 0 ? (
              <div style={{ textAlign: "center", padding: "30px 0", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                لا توجد مواعيد قادمة
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {appointments.map((appt) => {
                  const dt = new Date(appt.appointment_datetime);
                  return (
                    <div key={appt.id} style={{
                      padding: "10px 12px", borderRadius: "10px",
                      background: "rgba(255,255,255,0.03)",
                      border: "1px solid var(--border-subtle)",
                      display: "flex", justifyContent: "space-between", alignItems: "center",
                    }}>
                      <div>
                        <div style={{ fontSize: "0.85rem", fontWeight: 600 }}>
                          {(appt.profiles as { full_name: string | null } | null)?.full_name ?? "زبون"}
                        </div>
                        <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                          {(appt.services as { name_ar: string } | null)?.name_ar ?? "خدمة"}
                        </div>
                      </div>
                      <div style={{ textAlign: "end" }}>
                        <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--gold)" }}>
                          {dt.toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" })}
                        </div>
                        <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                          {dt.toLocaleDateString("ar-DZ", { month: "short", day: "numeric" })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
