import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";

interface DayData { day: string; customers: number }
interface WeekData { week: string; earnings: number }
interface ServiceData { name: string; count: number }
interface HourData { hour: string; customers: number }

const GOLD = "#C9982A";
const GOLD_LIGHT = "#F0C060";
const COLORS = [GOLD, "#60a5fa", "#4ade80", "#f472b6", "#a78bfa", "#fb923c"];

const CHART_STYLE = {
  background: "rgba(26,26,36,0.8)",
  border: "1px solid rgba(201,152,42,0.12)",
  borderRadius: "16px",
  padding: "20px",
};

export function AnalyticsPage() {
  const { salonId } = useDashboard();
  const [loading, setLoading] = useState(true);
  const [customersPerDay, setCustomersPerDay] = useState<DayData[]>([]);
  const [earningsPerWeek, setEarningsPerWeek] = useState<WeekData[]>([]);
  const [topServices, setTopServices] = useState<ServiceData[]>([]);
  const [peakHours, setPeakHours] = useState<HourData[]>([]);

  useEffect(() => {
    if (!salonId) { setLoading(false); return; }
    (async () => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const [queueRes, apptRes] = await Promise.all([
        supabase
          .from("queue_entries")
          .select("joined_at, status")
          .eq("salon_id", salonId)
          .eq("status", "done")
          .gte("joined_at", thirtyDaysAgo.toISOString()),
        supabase
          .from("appointments")
          .select("appointment_datetime, service_id, status, duration_minutes, services(name_ar)")
          .eq("salon_id", salonId)
          .in("status", ["confirmed", "completed"])
          .gte("appointment_datetime", thirtyDaysAgo.toISOString()),
      ]);

      const queueEntries = queueRes.data ?? [];
      const apptEntries = apptRes.data ?? [];

      const dayMap: Record<string, number> = {};
      const weekMap: Record<string, number> = {};
      const hourMap: Record<number, number> = {};

      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const key = d.toLocaleDateString("ar-DZ", { weekday: "short", day: "numeric" });
        dayMap[key] = 0;
      }

      for (let i = 3; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i * 7);
        const key = `أسبوع -${i}`;
        weekMap[key] = 0;
      }

      for (let h = 8; h <= 20; h++) {
        hourMap[h] = 0;
      }

      [...queueEntries].forEach(e => {
        const d = new Date(e.joined_at);
        const key = d.toLocaleDateString("ar-DZ", { weekday: "short", day: "numeric" });
        if (dayMap[key] !== undefined) dayMap[key]++;
        const h = d.getHours();
        if (hourMap[h] !== undefined) hourMap[h]++;
      });

      [...apptEntries].forEach(e => {
        const d = new Date(e.appointment_datetime);
        const daysAgo = Math.floor((Date.now() - d.getTime()) / (7 * 24 * 60 * 60 * 1000));
        const weekIdx = Math.min(3, daysAgo);
        const weekKey = `أسبوع -${weekIdx}`;
        if (weekMap[weekKey] !== undefined) weekMap[weekKey] += 400;
        const h = d.getHours();
        if (hourMap[h] !== undefined) hourMap[h]++;
      });

      setCustomersPerDay(Object.entries(dayMap).map(([day, customers]) => ({ day, customers })));
      setEarningsPerWeek(Object.entries(weekMap).map(([week, earnings]) => ({ week, earnings })));
      setPeakHours(Object.entries(hourMap).map(([h, customers]) => ({ hour: `${h}:00`, customers })));

      const serviceMap: Record<string, { name: string; count: number }> = {};
      apptEntries.forEach(e => {
        if (e.service_id) {
          const svc = e as { service_id: string; services?: { name_ar: string } | null };
          const name = svc.services?.name_ar ?? e.service_id;
          if (!serviceMap[e.service_id]) serviceMap[e.service_id] = { name, count: 0 };
          serviceMap[e.service_id].count++;
        }
      });
      setTopServices(Object.values(serviceMap).sort((a, b) => b.count - a.count).slice(0, 6));

      setLoading(false);
    })();
  }, [salonId]);

  const tooltipStyle = {
    background: "rgba(15,15,20,0.95)",
    border: "1px solid rgba(201,152,42,0.3)",
    borderRadius: "8px",
    color: "var(--text-primary)",
    fontSize: "0.82rem",
  };

  if (loading) {
    return (
      <DashboardShell>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="glass-card" style={{ height: "280px", animation: "pulse 1.5s infinite" }} />
          ))}
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>
            📊 التحليلات
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>آخر 30 يوم</p>
        </motion.div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(460px, 1fr))", gap: "20px" }}>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} style={CHART_STYLE}>
            <h3 style={{ fontWeight: 700, marginBottom: "16px", color: "var(--text-primary)", fontSize: "0.95rem" }}>
              👤 عملاء آخر 7 أيام
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={customersPerDay}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" tick={{ fill: "#5A5A6A", fontSize: 11 }} />
                <YAxis tick={{ fill: "#5A5A6A", fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="customers" name="عملاء" fill={GOLD} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} style={CHART_STYLE}>
            <h3 style={{ fontWeight: 700, marginBottom: "16px", color: "var(--text-primary)", fontSize: "0.95rem" }}>
              💰 أرباح آخر 4 أسابيع (تقديري)
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={earningsPerWeek}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="week" tick={{ fill: "#5A5A6A", fontSize: 11 }} />
                <YAxis tick={{ fill: "#5A5A6A", fontSize: 11 }} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`${v.toLocaleString()} د.ج`, "أرباح"]} />
                <Line type="monotone" dataKey="earnings" stroke={GOLD_LIGHT} strokeWidth={2.5} dot={{ fill: GOLD, r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} style={CHART_STYLE}>
            <h3 style={{ fontWeight: 700, marginBottom: "16px", color: "var(--text-primary)", fontSize: "0.95rem" }}>
              ✂️ أكثر الخدمات طلباً
            </h3>
            {topServices.length === 0 ? (
              <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                لا توجد بيانات بعد
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={topServices} dataKey="count" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                    {topServices.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} style={CHART_STYLE}>
            <h3 style={{ fontWeight: 700, marginBottom: "16px", color: "var(--text-primary)", fontSize: "0.95rem" }}>
              🕐 أوقات الذروة
            </h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={peakHours}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="hour" tick={{ fill: "#5A5A6A", fontSize: 10 }} />
                <YAxis tick={{ fill: "#5A5A6A", fontSize: 11 }} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="customers" name="عملاء" fill="#60a5fa" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </motion.div>
        </div>
      </div>
    </DashboardShell>
  );
}
