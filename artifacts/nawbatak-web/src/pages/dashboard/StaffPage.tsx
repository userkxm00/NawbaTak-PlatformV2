import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";
import type { Database } from "@workspace/types";

type Barber = Database["public"]["Tables"]["barbers"]["Row"];

export function StaffPage() {
  const { salonId } = useDashboard();
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ name: "", name_ar: "", commission_rate: 0, monthly_fee: 0 });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchBarbers();
  }, [salonId]);

  const fetchBarbers = async () => {
    if (!salonId) return;
    const { data } = await supabase.from("barbers").select("*").eq("salon_id", salonId).order("created_at", { ascending: false });
    setBarbers(data ?? []);
    setLoading(false);
  };

  const addBarber = async () => {
    if (!salonId || !form.name) return;
    setSaving(true);
    await supabase.from("barbers").insert([{ ...form, salon_id: salonId, is_active: true }]);
    setForm({ name: "", name_ar: "", commission_rate: 0, monthly_fee: 0 });
    setShowAdd(false);
    setSaving(false);
    fetchBarbers();
  };

  const updateField = async (id: string, field: string, value: number) => {
    await supabase.from("barbers").update({ [field]: value }).eq("id", id);
    fetchBarbers();
  };

  const toggleBarber = async (id: string, active: boolean) => {
    await supabase.from("barbers").update({ is_active: !active }).eq("id", id);
    fetchBarbers();
  };

  return (
    <DashboardShell>
      <div style={{ maxWidth: "1000px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
          <div>
            <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>👨‍👨‍👦 إدارة الطاقم</h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>إدارة الحلاقين، العمولات، أو الإيجار الشهري</p>
          </div>
          <button
            onClick={() => setShowAdd(true)}
            style={{
              padding: "10px 20px", borderRadius: "12px", cursor: "pointer",
              background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
              border: "none", color: "#1A1A24", fontWeight: 700, fontSize: "0.88rem",
            }}
          >
            + إضافة حلاق
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>جاري التحميل...</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: "20px" }}>
            {barbers.map(barber => (
              <motion.div key={barber.id} layout className="glass-card" style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                  <div style={{ width: 50, height: 50, borderRadius: "50%", background: "linear-gradient(135deg, var(--gold-light), var(--gold))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.2rem", fontWeight: 800, color: "#1A1A24" }}>
                    {barber.name.charAt(0)}
                  </div>
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontWeight: 700, fontSize: "1rem" }}>{barber.name_ar || barber.name}</h3>
                    <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{barber.is_active ? "🟢 نشط" : "🔴 معطل"}</div>
                  </div>
                  <button
                    onClick={() => toggleBarber(barber.id, barber.is_active)}
                    style={{
                      padding: "6px 12px", borderRadius: "8px", cursor: "pointer",
                      background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                      color: "var(--text-muted)", fontSize: "0.7rem",
                    }}
                  >
                    {barber.is_active ? "تعطيل" : "تفعيل"}
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", background: "rgba(255,255,255,0.02)", padding: "12px", borderRadius: "10px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.7rem", color: "var(--text-muted)", marginBottom: "4px" }}>نسبة العمولة (%)</label>
                    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <input
                        type="number"
                        value={barber.commission_rate || 0}
                        onChange={e => updateField(barber.id, "commission_rate", parseInt(e.target.value) || 0)}
                        style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", borderRadius: "6px", padding: "4px 8px", color: "white", fontSize: "0.85rem" }}
                      />
                    </div>
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.7rem", color: "var(--text-muted)", marginBottom: "4px" }}>مبلغ ثابت (د.ج/شهر)</label>
                    <input
                      type="number"
                      value={barber.monthly_fee || 0}
                      onChange={e => updateField(barber.id, "monthly_fee", parseInt(e.target.value) || 0)}
                      style={{ width: "100%", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", borderRadius: "6px", padding: "4px 8px", color: "white", fontSize: "0.85rem" }}
                    />
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        <AnimatePresence>
          {showAdd && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: "20px" }}>
              <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="glass-card" style={{ width: "100%", maxWidth: "400px", padding: "24px" }}>
                <h2 style={{ fontWeight: 800, marginBottom: "20px" }}>👤 إضافة حلاق جديد</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>الاسم (عربي)</label>
                    <input value={form.name_ar} onChange={e => setForm({ ...form, name_ar: e.target.value })} style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "white" }} />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>الاسم (English)</label>
                    <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "white" }} />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <div>
                      <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>نسبة العمولة (%)</label>
                      <input type="number" value={form.commission_rate} onChange={e => setForm({ ...form, commission_rate: parseInt(e.target.value) || 0 })} style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "white" }} />
                    </div>
                    <div>
                      <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>مبلغ شهري (د.ج)</label>
                      <input type="number" value={form.monthly_fee} onChange={e => setForm({ ...form, monthly_fee: parseInt(e.target.value) || 0 })} style={{ width: "100%", padding: "10px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "white" }} />
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "10px", marginTop: "10px" }}>
                    <button onClick={addBarber} disabled={saving} style={{ flex: 1, padding: "12px", borderRadius: "10px", background: "var(--gold)", color: "black", fontWeight: 700, border: "none", cursor: "pointer" }}>{saving ? "جاري الحفظ..." : "حفظ البيانات"}</button>
                    <button onClick={() => setShowAdd(false)} style={{ flex: 1, padding: "12px", borderRadius: "10px", background: "rgba(255,255,255,0.1)", color: "white", border: "none", cursor: "pointer" }}>إلغاء</button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
        <div style={{ marginTop: "48px" }}>
          <h2 style={{ fontSize: "1.2rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "20px" }}>💰 تسوية العمولات والإيجارات</h2>
          <div className="glass-card" style={{ padding: "0", overflow: "hidden" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "right" }}>
              <thead>
                <tr style={{ background: "rgba(255,255,255,0.03)", borderBottom: "1px solid var(--border-subtle)" }}>
                  <th style={{ padding: "16px", fontSize: "0.85rem", color: "var(--text-muted)" }}>الحلاق</th>
                  <th style={{ padding: "16px", fontSize: "0.85rem", color: "var(--text-muted)" }}>نظام الدفع</th>
                  <th style={{ padding: "16px", fontSize: "0.85rem", color: "var(--text-muted)" }}>المستحقات (د.ج)</th>
                  <th style={{ padding: "16px", fontSize: "0.85rem", color: "var(--text-muted)" }}>الإجراء</th>
                </tr>
              </thead>
              <tbody>
                {barbers.map(barber => (
                  <tr key={barber.id} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    <td style={{ padding: "16px", fontWeight: 600 }}>{barber.name_ar || barber.name}</td>
                    <td style={{ padding: "16px", fontSize: "0.85rem" }}>
                      {barber.monthly_fee > 0 ? `إيجار: ${barber.monthly_fee} د.ج` : `عمولة: ${barber.commission_rate}%`}
                    </td>
                    <td style={{ padding: "16px", color: "var(--gold)", fontWeight: 800 }}>
                      {barber.monthly_fee > 0 ? barber.monthly_fee : "قيد الحساب..."}
                    </td>
                    <td style={{ padding: "16px" }}>
                      <button 
                        style={{ padding: "6px 12px", borderRadius: "8px", background: "rgba(201,152,42,0.1)", border: "1px solid var(--gold)", color: "var(--gold)", fontSize: "0.75rem", cursor: "pointer" }}
                        onClick={() => alert("سيتم تصفير حساب هذا الحلاق وتسجيل الدفعة.")}
                      >
                        تسوية الحساب
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
