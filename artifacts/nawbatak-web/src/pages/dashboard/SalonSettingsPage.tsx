import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { ALGERIA_WILAYAS } from "../../lib/constants";
import { MUNICIPALITIES } from "../../lib/municipalities";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";

const DAYS_AR = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

type DaySchedule = { open: boolean; from: string; to: string };
type WorkingHours = Record<string, DaySchedule>;

const DEFAULT_HOURS: WorkingHours = Object.fromEntries(
  DAY_KEYS.map(d => [d, { open: d !== "fri", from: "09:00", to: "18:00" }])
);

function TextInput({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div>
      <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>{label}</label>
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        style={{
          width: "100%", padding: "9px 12px", borderRadius: "10px",
          background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
          color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit", outline: "none",
        }}
      />
    </div>
  );
}

export function SalonSettingsPage() {
  const { salon, salonId, refetchSalon } = useDashboard();
  const [form, setForm] = useState({
    name: "", name_ar: "", name_fr: "",
    description: "", city: "", address: "", wilaya: "", baladiya: "",
    loyalty_enabled: false, points_per_service: 1, points_for_free_haircut: 10,
    lat: 36.7538, lng: 3.0588,
  });
  const [workingHours, setWorkingHours] = useState<WorkingHours>(DEFAULT_HOURS);
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!salon) return;
    setForm({
      name: salon.name ?? "",
      name_ar: salon.name_ar ?? "",
      name_fr: salon.name_fr ?? "",
      description: salon.description ?? "",
      city: salon.city ?? "",
      address: salon.address ?? "",
      wilaya: salon.wilaya ?? "",
      baladiya: salon.baladiya ?? "",
      loyalty_enabled: salon.loyalty_enabled ?? false,
      points_per_service: salon.points_per_service ?? 1,
      points_for_free_haircut: salon.points_for_free_haircut ?? 10,
      lat: Number(salon.lat) || 36.7538, // default to Algiers if missing
      lng: Number(salon.lng) || 3.0588,
    });
    setCoverUrl(salon.cover_image ?? null);
    if (salon.working_hours) {
      setWorkingHours(salon.working_hours as WorkingHours);
    }
  }, [salon]);

  const f = (field: keyof typeof form) => (v: string) => setForm(prev => ({ ...prev, [field]: v }));

  const save = async () => {
    if (!salonId) return;
    setSaving(true);
    await supabase.from("salons").update({
      ...form,
      working_hours: workingHours,
    }).eq("id", salonId);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    await refetchSalon();
  };

  const uploadPhoto = async (file: File) => {
    if (!salonId) return;
    setPhotoUploading(true);
    const ext = file.name.split(".").pop();
    const path = `${salonId}/cover.${ext}`;
    const { data, error } = await supabase.storage.from("salon-photos").upload(path, file, { upsert: true });
    if (!error && data) {
      const { data: urlData } = supabase.storage.from("salon-photos").getPublicUrl(data.path);
      const publicUrl = urlData.publicUrl;
      await supabase.from("salons").update({ cover_image: publicUrl }).eq("id", salonId);
      setCoverUrl(publicUrl);
    }
    setPhotoUploading(false);
  };

  const toggleDay = (key: string) => {
    setWorkingHours(prev => ({
      ...prev,
      [key]: { ...prev[key], open: !prev[key].open },
    }));
  };

  const setHour = (key: string, field: "from" | "to", val: string) => {
    setWorkingHours(prev => ({
      ...prev,
      [key]: { ...prev[key], [field]: val },
    }));
  };

  return (
    <DashboardShell>
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
            <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)" }}>⚙️ إعدادات الصالون</h1>
            <button
              onClick={save}
              disabled={saving}
              style={{
                padding: "10px 24px", borderRadius: "12px", cursor: "pointer",
                background: saved ? "rgba(29,158,117,0.2)" : "linear-gradient(135deg, var(--gold-light), var(--gold))",
                border: saved ? "1px solid rgba(29,158,117,0.4)" : "none",
                color: saved ? "#4ade80" : "#1A1A24",
                fontWeight: 700, fontSize: "0.88rem", fontFamily: "inherit",
                opacity: saving ? 0.6 : 1,
              }}
            >
              {saving ? "⏳ جاري الحفظ..." : saved ? "✓ تم الحفظ" : "💾 حفظ التغييرات"}
            </button>
          </div>
        </motion.div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="glass-card" style={{ padding: "24px" }}>
            <h2 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "16px", color: "var(--gold)" }}>📸 صورة الغلاف</h2>
            <div style={{ display: "flex", gap: "20px", alignItems: "center", flexWrap: "wrap" }}>
              <div style={{
                width: 120, height: 80, borderRadius: "12px", overflow: "hidden",
                background: "rgba(255,255,255,0.04)", border: "2px dashed var(--border-gold)",
                display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
              }}>
                {coverUrl ? (
                  <img src={coverUrl} alt="cover" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                ) : (
                  <span style={{ color: "var(--text-muted)", fontSize: "2rem" }}>📷</span>
                )}
              </div>
              <div>
                <button
                  onClick={() => fileRef.current?.click()}
                  disabled={photoUploading}
                  style={{
                    padding: "8px 18px", borderRadius: "10px", cursor: "pointer",
                    background: "rgba(201,152,42,0.1)", border: "1px solid rgba(201,152,42,0.25)",
                    color: "var(--gold)", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600,
                  }}
                >
                  {photoUploading ? "⏳ جاري الرفع..." : "📤 رفع صورة جديدة"}
                </button>
                <p style={{ color: "var(--text-muted)", fontSize: "0.72rem", marginTop: "6px" }}>JPG أو PNG، بحد أقصى 5MB</p>
                <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={e => { if (e.target.files?.[0]) uploadPhoto(e.target.files[0]); }} />
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: "24px" }}>
            <h2 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "16px", color: "var(--gold)" }}>📋 معلومات الصالون</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                <TextInput label="الاسم (عربي)" value={form.name_ar} onChange={f("name_ar")} />
                <TextInput label="Nom (français)" value={form.name_fr} onChange={f("name_fr")} />
                <TextInput label="Name (English)" value={form.name} onChange={f("name")} />
              </div>
              <div>
                <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>وصف الصالون</label>
                <textarea
                  value={form.description}
                  onChange={e => f("description")(e.target.value)}
                  rows={3}
                  style={{
                    width: "100%", padding: "9px 12px", borderRadius: "10px",
                    background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                    color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit",
                    resize: "vertical", outline: "none",
                  }}
                />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px" }}>
                <TextInput label="المدينة" value={form.city} onChange={f("city")} placeholder="الجزائر العاصمة" />
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>الولاية</label>
                  <select
                    value={form.wilaya}
                    onChange={e => setForm(prev => ({ ...prev, wilaya: e.target.value, baladiya: "" }))}
                    style={{
                      width: "100%", padding: "9px 12px", borderRadius: "10px",
                      background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                      color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit", outline: "none",
                    }}
                  >
                    <option value="">اختر الولاية</option>
                    {ALGERIA_WILAYAS.map(w => <option key={w} value={w}>{w}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>البلدية</label>
                  <select
                    value={form.baladiya}
                    onChange={e => f("baladiya")(e.target.value)}
                    disabled={!form.wilaya}
                    style={{
                      width: "100%", padding: "9px 12px", borderRadius: "10px",
                      background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                      color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit", outline: "none",
                      opacity: form.wilaya ? 1 : 0.5, cursor: form.wilaya ? "pointer" : "not-allowed"
                    }}
                  >
                    <option value="">اختر البلدية</option>
                    {form.wilaya && MUNICIPALITIES[form.wilaya]?.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <TextInput label="خط العرض (Latitude)" value={form.lat.toString()} onChange={v => setForm(p => ({ ...p, lat: parseFloat(v) || 0 }))} />
                <TextInput label="خط الطول (Longitude)" value={form.lng.toString()} onChange={v => setForm(p => ({ ...p, lng: parseFloat(v) || 0 }))} />
              </div>
              <div style={{ display: "flex", gap: "10px", alignItems: "flex-end" }}>
                <div style={{ flex: 1 }}>
                  <TextInput label="العنوان الكامل" value={form.address} onChange={f("address")} placeholder="شارع الأمير عبد القادر، رقم 15..." />
                </div>
                <button
                  onClick={async () => {
                    if (!navigator.geolocation) return alert("متصفحك لا يدعم تحديد الموقع");
                    navigator.geolocation.getCurrentPosition(async (pos) => {
                      const { latitude, longitude } = pos.coords;
                      setForm(p => ({ ...p, lat: latitude, lng: longitude }));
                      // Optional: reverse geocode if needed
                      alert(`تم جلب الموقع: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
                    }, (err) => alert("فشل جلب الموقع: " + err.message));
                  }}
                  style={{
                    padding: "9px 15px", borderRadius: "10px", cursor: "pointer",
                    background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)",
                    color: "#4ade80", fontSize: "0.85rem", fontWeight: 600, fontFamily: "inherit"
                  }}
                >
                  📍 جلب GPS
                </button>
              </div>
            </div>
          </div>

          <div className="glass-card" style={{ padding: "24px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h2 style={{ fontWeight: 700, fontSize: "1rem", color: "var(--gold)" }}>🎁 نظام نقاط الولاء</h2>
              <button
                onClick={() => setForm(prev => ({ ...prev, loyalty_enabled: !prev.loyalty_enabled }))}
                style={{
                  width: 44, height: 24, borderRadius: "12px", cursor: "pointer",
                  border: "none", background: form.loyalty_enabled ? "var(--gold)" : "rgba(255,255,255,0.1)",
                  position: "relative", transition: "background 0.2s",
                }}
              >
                <div style={{
                  position: "absolute", top: "2px",
                  insetInlineStart: form.loyalty_enabled ? "22px" : "2px",
                  width: 20, height: 20, borderRadius: "50%", background: "white",
                  transition: "inset-inline-start 0.2s",
                }} />
              </button>
            </div>
            
            <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "20px" }}>
              فعل هذا النظام لتشجيع الزبائن على العودة. سيحصل الزبون على نقاط عند كل حلاقة، وعند وصوله لعدد معين يحصل على حلاقة مجانية.
            </p>

            {form.loyalty_enabled && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>النقاط المكتسبة لكل حلاقة</label>
                  <input
                    type="number"
                    value={form.points_per_service}
                    onChange={e => setForm(prev => ({ ...prev, points_per_service: parseInt(e.target.value) || 0 }))}
                    style={{
                      width: "100%", padding: "9px 12px", borderRadius: "10px",
                      background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                      color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit", outline: "none",
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>النقاط المطلوبة لحلاقة مجانية</label>
                  <input
                    type="number"
                    value={form.points_for_free_haircut}
                    onChange={e => setForm(prev => ({ ...prev, points_for_free_haircut: parseInt(e.target.value) || 0 }))}
                    style={{
                      width: "100%", padding: "9px 12px", borderRadius: "10px",
                      background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                      color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit", outline: "none",
                    }}
                  />
                </div>
              </motion.div>
            )}
          </div>

          <div className="glass-card" style={{ padding: "24px" }}>
            <h2 style={{ fontWeight: 700, fontSize: "1rem", marginBottom: "16px", color: "var(--gold)" }}>🕐 ساعات العمل</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {DAY_KEYS.map((key, i) => {
                const day = workingHours[key] ?? { open: true, from: "09:00", to: "18:00" };
                return (
                  <div key={key} style={{
                    display: "flex", alignItems: "center", gap: "16px",
                    padding: "10px 14px", borderRadius: "10px",
                    background: day.open ? "rgba(201,152,42,0.05)" : "rgba(255,255,255,0.02)",
                    border: `1px solid ${day.open ? "rgba(201,152,42,0.15)" : "var(--border-subtle)"}`,
                  }}>
                    <button
                      onClick={() => toggleDay(key)}
                      style={{
                        width: 36, height: 20, borderRadius: "10px", cursor: "pointer",
                        border: "none", flexShrink: 0,
                        background: day.open ? "var(--gold)" : "rgba(255,255,255,0.1)",
                        position: "relative", transition: "background 0.2s",
                      }}
                    >
                      <div style={{
                        position: "absolute", top: "2px",
                        insetInlineStart: day.open ? "18px" : "2px",
                        width: 16, height: 16, borderRadius: "50%", background: "white",
                        transition: "inset-inline-start 0.2s",
                      }} />
                    </button>
                    <span style={{ width: "70px", fontSize: "0.85rem", fontWeight: 600, color: day.open ? "var(--text-primary)" : "var(--text-muted)" }}>
                      {DAYS_AR[i]}
                    </span>
                    {day.open ? (
                      <>
                        <input type="time" value={day.from} onChange={e => setHour(key, "from", e.target.value)}
                          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", borderRadius: "8px", padding: "4px 8px", color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.82rem" }} />
                        <span style={{ color: "var(--text-muted)" }}>—</span>
                        <input type="time" value={day.to} onChange={e => setHour(key, "to", e.target.value)}
                          style={{ background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", borderRadius: "8px", padding: "4px 8px", color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.82rem" }} />
                      </>
                    ) : (
                      <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>مغلق</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
