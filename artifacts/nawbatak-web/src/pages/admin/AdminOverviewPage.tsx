import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { AdminShell } from "../../components/admin/AdminShell";

interface Stats {
  totalSalons: number;
  activeSalons: number;
  totalUsers: number;
  totalBarbers: number;
  totalBookings: number;
  totalQueueToday: number;
  monthlyRevenue: number;
  activeSubscriptions: number;
}

function StatCard({ icon, label, value, sub, color = "var(--gold)" }: {
  icon: string; label: string; value: string | number; sub?: string; color?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-card"
      style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "8px" }}
    >
      <div style={{ fontSize: "1.8rem" }}>{icon}</div>
      <div style={{ fontSize: "1.8rem", fontWeight: 800, color }}>{value.toLocaleString()}</div>
      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-primary)" }}>{label}</div>
      {sub && <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{sub}</div>}
    </motion.div>
  );
}

export function AdminOverviewPage() {
  const [stats, setStats] = useState<Stats>({
    totalSalons: 0, activeSalons: 0, totalUsers: 0, totalBarbers: 0,
    totalBookings: 0, totalQueueToday: 0, monthlyRevenue: 0, activeSubscriptions: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      const today = new Date().toISOString().split("T")[0];
      const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString();

      const [
        { count: totalSalons },
        { count: activeSalons },
        { count: totalUsers },
        { count: totalBarbers },
        { count: totalBookings },
        { count: totalQueueToday },
        { count: activeSubscriptions },
        { data: revData },
      ] = await Promise.all([
        supabase.from("salons").select("id", { count: "exact", head: true }),
        supabase.from("salons").select("id", { count: "exact", head: true }).eq("is_active", true),
        supabase.from("profiles").select("id", { count: "exact", head: true }),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "barber"),
        supabase.from("appointments").select("id", { count: "exact", head: true }),
        supabase.from("queue_entries").select("id", { count: "exact", head: true }).eq("queue_date", today),
        supabase.from("subscriptions").select("id", { count: "exact", head: true }).eq("status", "active"),
        supabase.from("subscriptions").select("price_dzd").eq("status", "active").gte("started_at", monthStart),
      ]);

      const monthlyRevenue = revData?.reduce((sum, r) => sum + (r.price_dzd ?? 0), 0) ?? 0;

      setStats({
        totalSalons: totalSalons ?? 0,
        activeSalons: activeSalons ?? 0,
        totalUsers: totalUsers ?? 0,
        totalBarbers: totalBarbers ?? 0,
        totalBookings: totalBookings ?? 0,
        totalQueueToday: totalQueueToday ?? 0,
        monthlyRevenue,
        activeSubscriptions: activeSubscriptions ?? 0,
      });
      setLoading(false);
    };
    fetchStats();
  }, []);

  if (loading) return (
    <AdminShell>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
        <div style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid rgba(255,107,107,0.3)", borderTopColor: "#ff6b6b", animation: "spin 0.8s linear infinite" }} />
      </div>
    </AdminShell>
  );

  return (
    <AdminShell>
      <div style={{ maxWidth: "1100px" }}>
        <div style={{ marginBottom: "28px" }}>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>نظرة عامة على المنصة</h1>
          <p style={{ color: "var(--text-muted)", margin: "4px 0 0", fontSize: "0.9rem" }}>إحصائيات فورية لجميع بيانات المنصة</p>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "16px", marginBottom: "32px" }}>
          <StatCard icon="✂️" label="إجمالي الصالونات" value={stats.totalSalons} sub={`${stats.activeSalons} مفعّل`} />
          <StatCard icon="👥" label="إجمالي المستخدمين" value={stats.totalUsers} sub={`${stats.totalBarbers} حلاق`} />
          <StatCard icon="📅" label="إجمالي الحجوزات" value={stats.totalBookings} />
          <StatCard icon="🔄" label="طابور اليوم" value={stats.totalQueueToday} />
          <StatCard icon="💎" label="اشتراكات نشطة" value={stats.activeSubscriptions} color="#a78bfa" />
          <StatCard icon="💰" label="إيرادات الشهر" value={`${stats.monthlyRevenue.toLocaleString()} د.ج`} color="#4ade80" />
        </div>

        <div className="glass-card" style={{ padding: "20px" }}>
          <div style={{ fontWeight: 700, marginBottom: "16px", color: "var(--gold)" }}>معلومات النظام</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            {[
              { label: "نسبة الصالونات النشطة", value: stats.totalSalons ? `${Math.round((stats.activeSalons / stats.totalSalons) * 100)}%` : "—" },
              { label: "نسبة الحلاقين", value: stats.totalUsers ? `${Math.round((stats.totalBarbers / stats.totalUsers) * 100)}%` : "—" },
              { label: "إيرادات اليوم تقديري", value: `${Math.round(stats.monthlyRevenue / 30).toLocaleString()} د.ج` },
              { label: "طلبات الطابور اليوم", value: stats.totalQueueToday.toLocaleString() },
            ].map(({ label, value }) => (
              <div key={label} style={{ background: "rgba(255,255,255,0.03)", padding: "12px 16px", borderRadius: "10px" }}>
                <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: "4px" }}>{label}</div>
                <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>{value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
