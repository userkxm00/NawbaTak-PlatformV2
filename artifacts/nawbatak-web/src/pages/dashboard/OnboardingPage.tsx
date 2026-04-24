import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";
import { DashboardProvider } from "../../contexts/DashboardContext";

type Step = 1 | 2 | 3;

function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[\u0600-\u06FF]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .slice(0, 40) || `salon-${Date.now()}`;
}

function getPendingLicenseKey(): string | null {
  return localStorage.getItem("nawbatak_pending_license_key") ?? null;
}

export function OnboardingPage() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [step, setStep] = useState<Step>(1);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [salonForm, setSalonForm] = useState({
    name: "", name_ar: "", city: "", address: "", wilaya: "",
  });
  const [barberForm, setBarberForm] = useState({ name: "", name_ar: "" });
  const [profileForm, setProfileForm] = useState({ full_name: "", phone: "" });

  const sf = (f: keyof typeof salonForm) => (v: string) => setSalonForm(p => ({ ...p, [f]: v }));
  const bf = (f: keyof typeof barberForm) => (v: string) => setBarberForm(p => ({ ...p, [f]: v }));
  const pf = (f: keyof typeof profileForm) => (v: string) => setProfileForm(p => ({ ...p, [f]: v }));

  function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
    return (
      <div>
        <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>{label}</label>
        <input
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            width: "100%", padding: "10px 14px", borderRadius: "10px",
            background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
            color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit", outline: "none",
          }}
        />
      </div>
    );
  }

  const handleSubmit = async () => {
    if (!user) return;
    if (!salonForm.name_ar || !salonForm.city) { setError("يرجى ملء الاسم والمدينة"); return; }
    setSaving(true);
    setError("");
    try {
      const pendingKey = getPendingLicenseKey();
      const slug = slugify(salonForm.name || salonForm.name_ar);

      const { data: salon, error: salonErr } = await supabase
        .from("salons")
        .insert({
          name: salonForm.name || salonForm.name_ar,
          name_ar: salonForm.name_ar,
          city: salonForm.city,
          address: salonForm.address,
          wilaya: salonForm.wilaya,
          owner_id: user.id,
          slug,
          subscription_plan: "trial",
          trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        })
        .select()
        .single();

      if (salonErr || !salon) throw salonErr ?? new Error("لم يتم إنشاء الصالون");

      if (pendingKey) {
        const { data: rpcResult, error: rpcErr } = await supabase.rpc("apply_license_to_salon", {
          p_salon_id: salon.id,
          p_key: pendingKey,
        });
        if (rpcErr || (rpcResult && !rpcResult.success)) {
          const msg = rpcResult?.error ?? rpcErr?.message ?? "حدث خطأ أثناء تطبيق مفتاح الترخيص";
          setError(`تم إنشاء الصالون لكن لم يُطبَّق مفتاح الترخيص: ${msg}`);
          setSaving(false);
          return;
        }
        localStorage.removeItem("nawbatak_pending_license_key");
      }

      const barberName = barberForm.name || barberForm.name_ar || profileForm.full_name || "الحلاق";
      const barberNameAr = barberForm.name_ar || barberForm.name || profileForm.full_name || "الحلاق";
      await supabase.from("barbers").insert({
        name: barberName,
        name_ar: barberNameAr,
        salon_id: salon.id,
        profile_id: user.id,
        is_active: true,
      });

      if (profileForm.full_name || profileForm.phone) {
        await supabase.from("profiles").update({
          full_name: profileForm.full_name || undefined,
          phone: profileForm.phone || undefined,
        }).eq("id", user.id);
      }
      await supabase.rpc("promote_self_to_barber");

      navigate("/dashboard/home");
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ، يرجى المحاولة مجدداً");
    } finally {
      setSaving(false);
    }
  };

  const STEPS = [
    { num: 1, label: "الصالون" },
    { num: 2, label: "الحلاق" },
    { num: 3, label: "ملفك الشخصي" },
  ];

  return (
    <div style={{
      minHeight: "100vh", background: "var(--bg-dark)",
      display: "flex", alignItems: "center", justifyContent: "center",
      padding: "20px",
    }}>
      <div style={{ width: "100%", maxWidth: "500px" }}>
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} style={{ textAlign: "center", marginBottom: "32px" }}>
          <div style={{ fontSize: "2.5rem", marginBottom: "8px" }}>💈</div>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--gold)" }}>أهلاً بك في نوبتك</h1>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "6px" }}>لنبدأ بإعداد صالونك في دقيقتين</p>
        </motion.div>

        <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginBottom: "28px" }}>
          {STEPS.map(s => (
            <div key={s.num} style={{ display: "flex", alignItems: "center", gap: "4px" }}>
              <div style={{
                width: 28, height: 28, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "0.78rem", fontWeight: 700,
                background: step >= s.num ? "linear-gradient(135deg, var(--gold-light), var(--gold))" : "rgba(255,255,255,0.07)",
                color: step >= s.num ? "#1A1A24" : "var(--text-muted)",
              }}>
                {step > s.num ? "✓" : s.num}
              </div>
              <span style={{ fontSize: "0.75rem", color: step >= s.num ? "var(--gold)" : "var(--text-muted)" }}>{s.label}</span>
              {s.num < 3 && <div style={{ width: 24, height: 1, background: step > s.num ? "var(--gold)" : "var(--border-subtle)" }} />}
            </div>
          ))}
        </div>

        <div className="glass-card" style={{ padding: "28px" }}>
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 style={{ fontWeight: 700, fontSize: "1.05rem", marginBottom: "18px", color: "var(--text-primary)" }}>📋 معلومات الصالون</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <Field label="اسم الصالون (عربي) *" value={salonForm.name_ar} onChange={sf("name_ar")} placeholder="مثال: صالون الأناقة" />
                  <Field label="اسم الصالون (لاتيني)" value={salonForm.name} onChange={sf("name")} placeholder="مثال: Salon Al Anaka" />
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                    <Field label="المدينة *" value={salonForm.city} onChange={sf("city")} placeholder="الجزائر" />
                    <Field label="الولاية (رقم)" value={salonForm.wilaya} onChange={sf("wilaya")} placeholder="16" />
                  </div>
                  <Field label="العنوان التفصيلي" value={salonForm.address} onChange={sf("address")} />
                </div>
              </motion.div>
            )}
            {step === 2 && (
              <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 style={{ fontWeight: 700, fontSize: "1.05rem", marginBottom: "18px", color: "var(--text-primary)" }}>✂️ معلومات الحلاق الرئيسي</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <Field label="اسمك (عربي)" value={barberForm.name_ar} onChange={bf("name_ar")} placeholder="مثال: محمد أمين" />
                  <Field label="اسمك (لاتيني)" value={barberForm.name} onChange={bf("name")} placeholder="مثال: Mohamed Amine" />
                </div>
                <p style={{ color: "var(--text-muted)", fontSize: "0.78rem", marginTop: "12px" }}>
                  يمكنك إضافة حلاقين إضافيين لاحقاً من صفحة الإعدادات
                </p>
              </motion.div>
            )}
            {step === 3 && (
              <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                <h2 style={{ fontWeight: 700, fontSize: "1.05rem", marginBottom: "18px", color: "var(--text-primary)" }}>👤 ملفك الشخصي</h2>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  <Field label="الاسم الكامل" value={profileForm.full_name} onChange={pf("full_name")} />
                  <Field label="رقم الهاتف" value={profileForm.phone} onChange={pf("phone")} placeholder="+213..." />
                </div>
                {error && <p style={{ color: "#f87171", fontSize: "0.8rem", marginTop: "12px", background: "rgba(248,113,113,0.1)", padding: "8px 12px", borderRadius: "8px" }}>{error}</p>}
              </motion.div>
            )}
          </AnimatePresence>

          <div style={{ display: "flex", gap: "10px", marginTop: "24px" }}>
            {step > 1 && (
              <button
                onClick={() => setStep(s => (s - 1) as Step)}
                style={{
                  padding: "11px 20px", borderRadius: "10px", cursor: "pointer",
                  background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                  color: "var(--text-muted)", fontFamily: "inherit",
                }}
              >
                ← رجوع
              </button>
            )}
            <button
              onClick={step === 3 ? handleSubmit : () => setStep(s => (s + 1) as Step)}
              disabled={saving || (step === 1 && (!salonForm.name_ar || !salonForm.city))}
              style={{
                flex: 1, padding: "11px", borderRadius: "10px", cursor: "pointer",
                background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
                border: "none", color: "#1A1A24", fontWeight: 700, fontFamily: "inherit",
                opacity: (saving || (step === 1 && (!salonForm.name_ar || !salonForm.city))) ? 0.6 : 1,
              }}
            >
              {saving ? "⏳ جاري الإنشاء..." : step === 3 ? "🚀 إطلاق صالوني" : "التالي →"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function OnboardingPageWithProvider() {
  return (
    <DashboardProvider>
      <OnboardingPage />
    </DashboardProvider>
  );
}
