import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";
import type { Database } from "@workspace/types";

type Appointment = Database["public"]["Tables"]["appointments"]["Row"] & {
  services?: { name_ar: string; price: number } | null;
  profiles?: { full_name: string | null; phone: string | null } | null;
  barbers?: { profiles: { full_name: string | null } | null } | null;
};

type AppStatus = Database["public"]["Enums"]["appointment_status"];

const STATUS_LABEL: Record<AppStatus, string> = {
  pending: "بانتظار التأكيد",
  confirmed: "مؤكد",
  completed: "مكتمل",
  cancelled: "ملغي",
  no_show: "لم يحضر",
};
const STATUS_COLOR: Record<AppStatus, string> = {
  pending: "#F0C060",
  confirmed: "#4ade80",
  completed: "#a78bfa",
  cancelled: "#f87171",
  no_show: "#9ca3af",
};

function getWeekDays(baseDate: Date): Date[] {
  const day = baseDate.getDay();
  const diff = baseDate.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(baseDate);
  monday.setDate(diff);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

export function AppointmentsPage() {
  const { salonId } = useDashboard();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<"week" | "day">("week");
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const weekDays = getWeekDays(selectedDate);

  const fetchAppointments = useCallback(async () => {
    if (!salonId) { setLoading(false); return; }
    const start = viewMode === "week"
      ? weekDays[0].toISOString()
      : new Date(selectedDate.setHours(0, 0, 0, 0)).toISOString();
    const end = viewMode === "week"
      ? new Date(weekDays[6].setHours(23, 59, 59)).toISOString()
      : new Date(selectedDate.setHours(23, 59, 59)).toISOString();

    const { data } = await supabase
      .from("appointments")
      .select("*, services(name_ar, price), profiles!appointments_customer_id_fkey(full_name, phone), barbers(profiles(full_name))")
      .eq("salon_id", salonId)
      .gte("appointment_datetime", start)
      .lte("appointment_datetime", end)
      .order("appointment_datetime", { ascending: true });
    setAppointments((data as Appointment[]) ?? []);
    setLoading(false);
  }, [salonId, viewMode, selectedDate]);

  useEffect(() => { fetchAppointments(); }, [fetchAppointments]);

  const updateStatus = async (id: string, status: AppStatus) => {
    setActionLoading(id);

    // Loyalty Points Logic
    if (status === "completed") {
      const { data: entry } = await supabase
        .from("appointments")
        .select("salon_id, customer_id")
        .eq("id", id)
        .single();

      if (entry?.customer_id) {
        const { data: salon } = await supabase
          .from("salons")
          .select("loyalty_enabled, points_per_service")
          .eq("id", entry.salon_id)
          .single();

        if (salon?.loyalty_enabled) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("loyalty_points")
            .eq("id", entry.customer_id)
            .single();

          const newPoints = (profile?.loyalty_points || 0) + (salon.points_per_service || 1);
          await supabase.from("profiles").update({ loyalty_points: newPoints }).eq("id", entry.customer_id);
        }
      }
    }

    await supabase.from("appointments").update({ status }).eq("id", id);
    setActionLoading(null);
    await fetchAppointments();
  };

  const apptForDay = (day: Date) =>
    appointments.filter(a => new Date(a.appointment_datetime).toDateString() === day.toDateString());

  const DAY_NAMES = ["الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت", "الأحد"];

  return (
    <DashboardShell>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>
                📅 المواعيد
              </h1>
              <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>{appointments.length} موعد</p>
            </div>

            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
              <button
                onClick={() => {
                  const d = new Date(selectedDate);
                  d.setDate(d.getDate() - (viewMode === "week" ? 7 : 1));
                  setSelectedDate(d);
                }}
                style={{ background: "rgba(255,255,255,0.06)", border: "none", borderRadius: "8px", padding: "6px 12px", cursor: "pointer", color: "var(--text-secondary)", fontSize: "1rem" }}
              >←</button>
              <span style={{ fontSize: "0.85rem", color: "var(--text-primary)", fontWeight: 600 }}>
                {viewMode === "week"
                  ? `${weekDays[0].toLocaleDateString("ar-DZ", { month: "short", day: "numeric" })} – ${weekDays[6].toLocaleDateString("ar-DZ", { month: "short", day: "numeric" })}`
                  : selectedDate.toLocaleDateString("ar-DZ", { weekday: "long", month: "long", day: "numeric" })}
              </span>
              <button
                onClick={() => {
                  const d = new Date(selectedDate);
                  d.setDate(d.getDate() + (viewMode === "week" ? 7 : 1));
                  setSelectedDate(d);
                }}
                style={{ background: "rgba(255,255,255,0.06)", border: "none", borderRadius: "8px", padding: "6px 12px", cursor: "pointer", color: "var(--text-secondary)", fontSize: "1rem" }}
              >→</button>

              <div style={{ display: "flex", background: "rgba(255,255,255,0.05)", borderRadius: "8px", padding: "2px" }}>
                {(["week", "day"] as const).map(m => (
                  <button key={m} onClick={() => setViewMode(m)} style={{
                    padding: "5px 12px", borderRadius: "6px", border: "none", cursor: "pointer",
                    fontFamily: "inherit", fontSize: "0.8rem",
                    background: viewMode === m ? "rgba(201,152,42,0.15)" : "transparent",
                    color: viewMode === m ? "var(--gold)" : "var(--text-muted)",
                  }}>
                    {m === "week" ? "أسبوع" : "يوم"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.div>

        {loading ? (
          <div className="glass-card" style={{ height: "300px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--text-muted)" }}>
            ⏳ جار التحميل...
          </div>
        ) : viewMode === "week" ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: "8px", overflowX: "auto" }}>
            {weekDays.map((day, i) => {
              const dayAppts = apptForDay(day);
              const isToday = day.toDateString() === new Date().toDateString();
              return (
                <div key={i} style={{
                  minWidth: "120px", borderRadius: "12px",
                  background: isToday ? "rgba(201,152,42,0.06)" : "rgba(255,255,255,0.02)",
                  border: `1px solid ${isToday ? "rgba(201,152,42,0.25)" : "var(--border-subtle)"}`,
                  padding: "10px 8px",
                }}>
                  <div style={{ textAlign: "center", marginBottom: "8px" }}>
                    <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{DAY_NAMES[i]}</div>
                    <div style={{
                      fontSize: "1.1rem", fontWeight: 700,
                      color: isToday ? "var(--gold)" : "var(--text-primary)",
                    }}>{day.getDate()}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    {dayAppts.map(a => (
                      <div key={a.id} style={{
                        padding: "4px 6px", borderRadius: "6px", fontSize: "0.7rem",
                        background: `${STATUS_COLOR[a.status]}18`,
                        border: `1px solid ${STATUS_COLOR[a.status]}30`,
                        color: STATUS_COLOR[a.status],
                      }}>
                        {new Date(a.appointment_datetime).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" })}
                        <br />
                        {(a.profiles as { full_name: string | null } | null)?.full_name?.split(" ")[0] ?? "زبون"}
                      </div>
                    ))}
                    {dayAppts.length === 0 && (
                      <div style={{ fontSize: "0.65rem", color: "var(--text-muted)", textAlign: "center", padding: "4px 0" }}>—</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {apptForDay(selectedDate).length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
                <div style={{ fontSize: "3rem", marginBottom: "12px" }}>📅</div>
                لا توجد مواعيد في هذا اليوم
              </div>
            ) : apptForDay(selectedDate).map((appt) => (
              <motion.div
                key={appt.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="glass-card"
                style={{ padding: "16px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}
              >
                <div style={{ display: "flex", gap: "16px", alignItems: "center" }}>
                  <div style={{
                    fontWeight: 800, fontSize: "1.1rem", color: "var(--gold)",
                    minWidth: "60px", textAlign: "center",
                  }}>
                    {new Date(appt.appointment_datetime).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" })}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700 }}>
                      {(appt.profiles as { full_name: string | null } | null)?.full_name ?? "زبون"}
                    </div>
                    <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                      {(appt.services as { name_ar: string; price: number } | null)?.name_ar ?? "—"} ·{" "}
                      {(appt.services as { name_ar: string; price: number } | null)?.price ?? 0} د.ج
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "2px" }}>
                      ✂ {(appt.barbers as { profiles: { full_name: string | null } | null } | null)?.profiles?.full_name ?? "حلاق"}
                    </div>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginTop: "2px" }}>
                      📱 {(appt.profiles as { full_name: string | null; phone: string | null } | null)?.phone ?? "—"}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                  <div style={{
                    padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem",
                    background: `${STATUS_COLOR[appt.status]}22`, color: STATUS_COLOR[appt.status],
                  }}>
                    {STATUS_LABEL[appt.status]}
                  </div>
                  {(appt.status === "pending" || appt.status === "confirmed") && (
                    <>
                      {appt.status === "pending" && (
                        <button
                          onClick={() => updateStatus(appt.id, "confirmed")}
                          disabled={actionLoading === appt.id}
                          style={{
                            padding: "5px 10px", borderRadius: "8px", cursor: "pointer",
                            background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.25)",
                            color: "#4ade80", fontFamily: "inherit", fontSize: "0.75rem",
                          }}
                        >
                          تأكيد
                        </button>
                      )}
                      {appt.status === "confirmed" && (
                        <button
                          onClick={() => updateStatus(appt.id, "completed")}
                          disabled={actionLoading === appt.id}
                          style={{
                            padding: "5px 10px", borderRadius: "8px", cursor: "pointer",
                            background: "rgba(167,139,250,0.12)", border: "1px solid rgba(167,139,250,0.25)",
                            color: "#a78bfa", fontFamily: "inherit", fontSize: "0.75rem",
                          }}
                        >
                          اكتمل
                        </button>
                      )}
                      <button
                        onClick={() => updateStatus(appt.id, "cancelled")}
                        disabled={actionLoading === appt.id}
                        style={{
                          padding: "5px 10px", borderRadius: "8px", cursor: "pointer",
                          background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.2)",
                          color: "#f87171", fontFamily: "inherit", fontSize: "0.75rem",
                        }}
                      >
                        إلغاء
                      </button>
                    </>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
