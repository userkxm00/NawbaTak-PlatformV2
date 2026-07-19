import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";
import type { Database } from "@workspace/types";

type Service = Database["public"]["Tables"]["services"]["Row"];
type ServiceInsert = Database["public"]["Tables"]["services"]["Insert"];

const DEFAULT_FORM: Omit<ServiceInsert, "salon_id"> = {
  name_ar: "",
  name_fr: "",
  name_en: "",
  price: 0,
  duration_minutes: 30,
  is_active: true,
};

function Input({ label, value, onChange, type = "text", min }: { label: string; value: string | number; onChange: (v: string) => void; type?: string; min?: number }) {
  return (
    <div>
      <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>{label}</label>
      <input
        type={type}
        value={value}
        min={min}
        onChange={e => onChange(e.target.value)}
        style={{
          width: "100%", padding: "9px 12px", borderRadius: "10px",
          background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
          color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit",
          outline: "none",
        }}
      />
    </div>
  );
}

export function ServicesPage() {
  const { salonId } = useDashboard();
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState<Omit<ServiceInsert, "salon_id">>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const fetchServices = useCallback(async () => {
    if (!salonId) { setLoading(false); return; }
    const { data } = await supabase.from("services").select("*").eq("salon_id", salonId).order("created_at");
    setServices(data ?? []);
    setLoading(false);
  }, [salonId]);

  useEffect(() => { fetchServices(); }, [fetchServices]);

  const openAdd = () => { setEditing(null); setForm(DEFAULT_FORM); setModalOpen(true); };
  const openEdit = (s: Service) => {
    setEditing(s);
    setForm({ name_ar: s.name_ar, name_fr: s.name_fr ?? "", name_en: s.name_en ?? "", price: s.price, duration_minutes: s.duration_minutes, is_active: s.is_active });
    setModalOpen(true);
  };

  const save = async () => {
    if (!salonId || !form.name_ar) return;
    setSaving(true);
    if (editing) {
      await supabase.from("services").update({ 
        ...form, 
        price: Number(form.price), 
        duration_minutes: Number(form.duration_minutes),
        image_url: form.image_url || null
      }).eq("id", editing.id);
    } else {
      await supabase.from("services").insert({ 
        ...form, 
        salon_id: salonId, 
        price: Number(form.price), 
        duration_minutes: Number(form.duration_minutes),
        image_url: form.image_url || null
      });
    }
    setSaving(false);
    setModalOpen(false);
    await fetchServices();
  };

  const deleteService = async (id: string) => {
    await supabase.from("services").delete().eq("id", id);
    setDeleteConfirm(null);
    await fetchServices();
  };

  const toggleActive = async (s: Service) => {
    await supabase.from("services").update({ is_active: !s.is_active }).eq("id", s.id);
    await fetchServices();
  };

  const f = (field: keyof typeof form) => (v: string) => setForm(prev => ({ ...prev, [field]: v }));

  return (
    <DashboardShell>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
            <div>
              <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>✂️ الخدمات والأسعار</h1>
              <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
                تظهر هذه الخدمات والأسعار للزبائن عند البحث عن صالونك. يمكنك إضافة حلاقة كبار، صغار، لحية، إلخ.
              </p>
            </div>
            <button
              onClick={openAdd}
              style={{
                padding: "10px 20px", borderRadius: "12px", cursor: "pointer",
                background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
                border: "none", color: "#1A1A24", fontWeight: 700, fontSize: "0.88rem",
                fontFamily: "inherit",
              }}
            >
              + إضافة خدمة
            </button>
          </div>
        </motion.div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[1, 2, 3].map(i => <div key={i} className="glass-card" style={{ height: "72px", animation: "pulse 1.5s infinite" }} />)}
          </div>
        ) : services.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
            <div style={{ fontSize: "3rem", marginBottom: "12px" }}>✂️</div>
            <p>لم تُضف خدمات بعد</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {services.map((svc, i) => (
              <motion.div
                key={svc.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="glass-card"
                style={{ padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                  {svc.image_url ? (
                    <img src={svc.image_url} alt="" style={{ width: 40, height: 40, borderRadius: "10px", objectFit: "cover" }} />
                  ) : (
                    <div style={{
                      width: 40, height: 40, borderRadius: "10px", flexShrink: 0,
                      background: svc.is_active ? "rgba(201,152,42,0.12)" : "rgba(255,255,255,0.04)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontSize: "1.2rem",
                    }}>
                      ✂️
                    </div>
                  )}
                  <div>
                    <div style={{ fontWeight: 700, color: svc.is_active ? "var(--text-primary)" : "var(--text-muted)", marginBottom: "2px" }}>
                      {svc.name_ar}
                      {!svc.is_active && <span style={{ marginInlineStart: "8px", fontSize: "0.7rem", color: "var(--text-muted)", background: "rgba(255,255,255,0.06)", padding: "1px 6px", borderRadius: "10px" }}>معطل</span>}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", display: "flex", gap: "12px" }}>
                      <span>💰 {svc.price.toLocaleString()} د.ج</span>
                      <span>⏱ {svc.duration_minutes} دقيقة</span>
                      {svc.name_fr && <span>🇫🇷 {svc.name_fr}</span>}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
                  <button
                    onClick={() => toggleActive(svc)}
                    style={{
                      padding: "5px 10px", borderRadius: "8px", cursor: "pointer", fontFamily: "inherit",
                      background: svc.is_active ? "rgba(248,113,113,0.1)" : "rgba(74,222,128,0.1)",
                      border: `1px solid ${svc.is_active ? "rgba(248,113,113,0.2)" : "rgba(74,222,128,0.2)"}`,
                      color: svc.is_active ? "#f87171" : "#4ade80", fontSize: "0.75rem",
                    }}
                  >
                    {svc.is_active ? "تعطيل" : "تفعيل"}
                  </button>
                  <button
                    onClick={() => openEdit(svc)}
                    style={{
                      padding: "5px 10px", borderRadius: "8px", cursor: "pointer", fontFamily: "inherit",
                      background: "rgba(201,152,42,0.1)", border: "1px solid rgba(201,152,42,0.2)",
                      color: "var(--gold)", fontSize: "0.75rem",
                    }}
                  >
                    تعديل
                  </button>
                  {deleteConfirm === svc.id ? (
                    <>
                      <button
                        onClick={() => deleteService(svc.id)}
                        style={{
                          padding: "5px 10px", borderRadius: "8px", cursor: "pointer", fontFamily: "inherit",
                          background: "rgba(248,113,113,0.15)", border: "1px solid rgba(248,113,113,0.3)",
                          color: "#f87171", fontSize: "0.75rem",
                        }}
                      >
                        تأكيد الحذف
                      </button>
                      <button
                        onClick={() => setDeleteConfirm(null)}
                        style={{ padding: "5px 10px", borderRadius: "8px", cursor: "pointer", fontFamily: "inherit", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-muted)", fontSize: "0.75rem" }}
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => setDeleteConfirm(svc.id)}
                      style={{
                        padding: "5px 10px", borderRadius: "8px", cursor: "pointer", fontFamily: "inherit",
                        background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-subtle)",
                        color: "var(--text-muted)", fontSize: "0.75rem",
                      }}
                    >
                      حذف
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {modalOpen && (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setModalOpen(false)}
              style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 100 }}
            />
            <motion.div
              key="modal"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              style={{
                position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", zIndex: 101, padding: "20px",
              }}
            >
              <div className="glass-card" style={{ width: "100%", maxWidth: "480px", padding: "28px" }}>
                <h2 style={{ fontWeight: 800, fontSize: "1.1rem", marginBottom: "20px", color: "var(--gold)" }}>
                  {editing ? "✏️ تعديل الخدمة" : "✂️ إضافة خدمة جديدة"}
                </h2>

                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  <Input label="اسم الخدمة (عربي) *" value={form.name_ar ?? ""} onChange={f("name_ar")} />
                  <Input label="رابط صورة الخدمة (اختياري)" value={form.image_url ?? ""} onChange={f("image_url")} placeholder="https://..." />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                    <Input label="السعر (دج)" value={form.price ?? 0} onChange={f("price")} type="number" min={0} />
                    <Input label="المدة (دقيقة)" value={form.duration_minutes ?? 30} onChange={f("duration_minutes")} type="number" min={5} />
                  </div>
                </div>

                <div style={{ display: "flex", gap: "10px", marginTop: "24px" }}>
                  <button
                    onClick={save}
                    disabled={saving || !form.name_ar}
                    style={{
                      flex: 1, padding: "11px", borderRadius: "10px", cursor: "pointer",
                      background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
                      border: "none", color: "#1A1A24", fontWeight: 700, fontFamily: "inherit",
                      opacity: saving || !form.name_ar ? 0.6 : 1,
                    }}
                  >
                    {saving ? "⏳ حفظ..." : "💾 حفظ"}
                  </button>
                  <button
                    onClick={() => setModalOpen(false)}
                    style={{
                      padding: "11px 20px", borderRadius: "10px", cursor: "pointer",
                      background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                      color: "var(--text-muted)", fontFamily: "inherit",
                    }}
                  >
                    إلغاء
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </DashboardShell>
  );
}
