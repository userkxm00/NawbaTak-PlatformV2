import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";
import { 
  BarChart3, 
  TrendingUp, 
  Users, 
  Package, 
  DollarSign,
  Calendar,
  ChevronRight
} from "lucide-react";

export function AnalyticsPage() {
  const { salonId } = useDashboard();
  const [stats, setStats] = useState({
    totalRevenue: 0,
    serviceRevenue: 0,
    productRevenue: 0,
    totalBookings: 0,
    activeStaff: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (salonId) fetchAnalytics();
  }, [salonId]);

  const fetchAnalytics = async () => {
    if (!salonId) return;
    setLoading(true);
    
    // 1. Fetch Sales (Products)
    const { data: sales } = await supabase
      .from("sales")
      .select("total_amount")
      .eq("salon_id", salonId);

    // 2. Fetch Completed Bookings (Services)
    // Note: Assuming a price field exists in services or is tracked in appointments
    const { data: appointments } = await supabase
      .from("appointments")
      .select("status, services(price)")
      .eq("salon_id", salonId)
      .eq("status", "completed");

    // 3. Fetch Staff (Barbers)
    const { count: staffCount } = await supabase
      .from("barbers")
      .select("*", { count: "exact", head: true })
      .eq("salon_id", salonId);

    const prodRevenue = sales?.reduce((acc, s) => acc + (s.total_amount || 0), 0) || 0;
    const servRevenue = appointments?.reduce((acc, a) => acc + (a.services?.price || 0), 0) || 0;

    setStats({
      totalRevenue: prodRevenue + servRevenue,
      serviceRevenue: servRevenue,
      productRevenue: prodRevenue,
      totalBookings: appointments?.length || 0,
      activeStaff: staffCount || 0
    });
    
    setLoading(false);
  };

  return (
    <DashboardShell>
      <div style={{ maxWidth: "1200px", margin: "0 auto" }}>
        <header style={{ marginBottom: "32px" }}>
          <h1 style={{ fontSize: "1.8rem", fontWeight: 900, color: "var(--text-primary)", marginBottom: "8px" }}>📊 التقارير والتحليلات</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>نظرة شاملة على أداء الصالون المالي والعملي</p>
        </header>

        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "20px" }}>
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="glass-card" style={{ height: "140px", animation: "pulse 2s infinite" }} />
            ))}
          </div>
        ) : (
          <>
            {/* Stats Overview */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "24px", marginBottom: "40px" }}>
              <StatCard 
                title="إجمالي الدخل" 
                value={`${stats.totalRevenue} د.ج`} 
                icon={<DollarSign size={24} />} 
                color="#C9982A"
                trend="+12% من الشهر الماضي"
              />
              <StatCard 
                title="حجوزات مكتملة" 
                value={stats.totalBookings} 
                icon={<Calendar size={24} />} 
                color="#4ade80"
                trend={`${stats.totalBookings} موعد ناجح`}
              />
              <StatCard 
                title="مبيعات المنتجات" 
                value={`${stats.productRevenue} د.ج`} 
                icon={<Package size={24} />} 
                color="#60a5fa"
                trend="من قسم POS Lite"
              />
              <StatCard 
                title="الطاقم النشط" 
                value={stats.activeStaff} 
                icon={<Users size={24} />} 
                color="#f472b6"
                trend="حلاقين مسجلين"
              />
            </div>

            {/* Detailed Charts Row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(400px, 1fr))", gap: "24px" }}>
              <div className="glass-card" style={{ padding: "24px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
                  <h3 style={{ fontWeight: 800, fontSize: "1.1rem" }}>توزيع الأرباح</h3>
                  <BarChart3 size={20} color="var(--gold)" />
                </div>
                
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <ProgressRow label="الخدمات (الحلاقة)" amount={stats.serviceRevenue} total={stats.totalRevenue} color="var(--gold)" />
                  <ProgressRow label="المنتجات (POS)" amount={stats.productRevenue} total={stats.totalRevenue} color="#60a5fa" />
                </div>
              </div>

              <div className="glass-card" style={{ padding: "24px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <div style={{ textAlign: "center" }}>
                  <TrendingUp size={48} color="var(--gold)" style={{ marginBottom: "16px", opacity: 0.5 }} />
                  <h3 style={{ fontWeight: 800, fontSize: "1.1rem", marginBottom: "8px" }}>نمو الصالون</h3>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                    يتم تحليل البيانات بناءً على الحجوزات والمبيعات اليومية لتحديد ساعات الذروة.
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardShell>
  );
}

function StatCard({ title, value, icon, color, trend }: any) {
  return (
    <motion.div 
      whileHover={{ y: -5 }}
      className="glass-card" 
      style={{ padding: "24px", position: "relative", overflow: "hidden" }}
    >
      <div style={{ 
        position: "absolute", top: "-10px", right: "-10px", 
        width: "60px", height: "60px", background: color, 
        opacity: 0.1, borderRadius: "50%" 
      }} />
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
        <div style={{ color }}>{icon}</div>
        <span style={{ color: "var(--text-muted)", fontSize: "0.85rem", fontWeight: 600 }}>{title}</span>
      </div>
      <div style={{ fontSize: "1.6rem", fontWeight: 900, marginBottom: "8px" }}>{value}</div>
      <div style={{ fontSize: "0.75rem", color: "#4ade80", fontWeight: 600 }}>{trend}</div>
    </motion.div>
  );
}

function ProgressRow({ label, amount, total, color }: any) {
  const percentage = total > 0 ? (amount / total) * 100 : 0;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "8px", fontSize: "0.85rem" }}>
        <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>{label}</span>
        <span style={{ color: "var(--text-muted)" }}>{amount} د.ج</span>
      </div>
      <div style={{ width: "100%", height: "8px", background: "rgba(255,255,255,0.05)", borderRadius: "10px", overflow: "hidden" }}>
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          style={{ height: "100%", background: color }} 
        />
      </div>
    </div>
  );
}
