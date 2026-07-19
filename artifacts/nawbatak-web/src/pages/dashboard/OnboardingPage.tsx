import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";
import { DashboardProvider } from "../../contexts/DashboardContext";
import { WILAYAS, MUNICIPALITIES, Location } from "../../lib/municipalities";
import { MapPin, Navigation } from "lucide-react";

type Step = 1 | 2 | 3;

function getPendingLicense() {
  return localStorage.getItem("nawbatak_pending_license_key") ?? null;
}

function Field({ label, value, onChange, placeholder, type = "text", children }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string; children?: React.ReactNode }) {
  return (
    <div style={{ position: "relative" }}>
      <label style={{ display: "block", fontSize: "0.8rem", color: "var(--text-muted)", marginBottom: "4px" }}>{label}</label>
      {children ? children : (
        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={placeholder}
          style={{
            width: "100%", padding: "10px 14px", borderRadius: "10px",
            background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
            color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit", outline: "none",
          }}
        />
      )}
    </div>
  );
}

export function OnboardingPage() {
  const { i18n } = useTranslation();
  const lang = i18n.language === "ar" ? "ar" : "fr";
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const [step, setStep] = useState<Step>(1);
  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [error, setError] = useState("");

  const [salonForm, setSalonForm] = useState({
    name: "", name_ar: "", city: "", address: "", wilaya: "", wilaya_id: null as number | null, lat: null as number | null, lng: null as number | null
  });
  const [barberForm, setBarberForm] = useState({ name: "", name_ar: "" });
  const [profileForm, setProfileForm] = useState({ full_name: "", phone: "" });

  const sf = (f: keyof typeof salonForm) => (v: any) => setSalonForm(p => ({ ...p, [f]: v }));
  const bf = (f: keyof typeof barberForm) => (v: string) => setBarberForm(p => ({ ...p, [f]: v }));
  const pf = (f: keyof typeof profileForm) => (v: string) => setProfileForm(p => ({ ...p, [f]: v }));

  const handleGPS = () => {
    if (!navigator.geolocation) {
      setError("متصفحك لا يدعم تحديد الموقع");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setSalonForm(p => ({ ...p, lat: latitude, lng: longitude }));
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=${lang}`);
          const data = await res.json();
          if (data.display_name) {
            sf("address")(data.display_name);
          }
        } catch (e) {
          console.error("Geocoding error", e);
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        setError("تعذر تحديد الموقع. يرجى التأكد من تفعيل الـ GPS");
        setLocating(false);
      },
      { timeout: 10000 }
    );
  };

  const handleSubmit = async () => {
    if (!user) return;
    setSaving(true);
    setError("");

    try {
      // ── Prevent duplicate salons ──
      const { data: existingSalon } = await supabase
        .from("salons")
        .select("id")
        .eq("owner_id", user.id)
        .limit(1)
        .maybeSingle();

      if (existingSalon) {
        // User already has a salon — apply license key if pending and redirect
        const licenseKey = getPendingLicense();
        if (licenseKey) {
          await supabase.rpc("apply_license_to_salon", { p_key: licenseKey, p_salon_id: existingSalon.id });
          localStorage.removeItem("nawbatak_pending_license_key");
        }
        navigate("/dashboard");
        return;
      }

      const slug = (salonForm.name || salonForm.name_ar).toLowerCase().replace(/[^a-z0-9]/g, '-') + '-' + Math.random().toString(36).substring(2, 6);
      
      const { data: salon, error: sErr } = await supabase
        .from("salons")
        .insert({
          name: salonForm.name || salonForm.name_ar,
          name_ar: salonForm.name_ar,
          city: salonForm.city,
          address: salonForm.address,
          wilaya: salonForm.wilaya,
          lat: salonForm.lat,
          lng: salonForm.lng,
          owner_id: user.id,
          slug,
          subscription_plan: "trial",
          trial_ends_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
        })
        .select()
        .single();

      if (sErr) throw sErr;

      const { error: bErr } = await supabase
        .from("barbers")
        .insert({
          salon_id: salon.id,
          name: barberForm.name || profileForm.full_name,
          name_ar: barberForm.name_ar || profileForm.full_name,
          profile_id: user.id
        });

      if (bErr) throw bErr;

      const { error: pErr } = await supabase
        .from("profiles")
        .update({
          full_name: profileForm.full_name,
          phone: profileForm.phone,
          onboarded: true,
          role: "barber"
        })
        .eq("id", user.id);

      if (pErr) throw pErr;

      const licenseKey = getPendingLicense();
      if (licenseKey) {
        const { data: rpcResult, error: rpcErr } = await supabase.rpc("apply_license_to_salon", {
          p_key: licenseKey,
          p_salon_id: salon.id,
        });
        localStorage.removeItem("nawbatak_pending_license_key");

        if (rpcErr) {
          console.error("License RPC error:", rpcErr);
        } else if (rpcResult && typeof rpcResult === "object" && "success" in rpcResult) {
          const result = rpcResult as { success: boolean; plan?: string; error?: string };
          if (!result.success) {
            console.error("License activation failed:", result.error);
          } else {
            console.log("✅ License activated — plan:", result.plan);
          }
        }
      }

      navigate("/dashboard");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  const getName = (loc: Location) => lang === "ar" ? loc.name_ar : loc.name_fr;

  return (
    <DashboardProvider>
      <div style={{ minHeight: "100vh", background: "#0F0F13", color: "white", padding: "20px", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: "100%", maxWidth: "500px" }}>
          <div style={{ textAlign: "center", marginBottom: "30px" }}>
            <h1 style={{ fontSize: "1.8rem", fontWeight: "700", marginBottom: "8px", background: "linear-gradient(135deg, #fff 0%, var(--gold) 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              {step === 1 ? "معلومات الصالون" : step === 2 ? "معلومات الحلاق" : "الملف الشخصي"}
            </h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>أكمل الخطوات البسيطة لبدء استخدام نوبتك</p>
          </div>

          <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid var(--border-subtle)", borderRadius: "24px", padding: "30px", backdropFilter: "blur(10px)" }}>
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                    <Field label="اسم الصالون (عربي) *" value={salonForm.name_ar} onChange={sf("name_ar")} placeholder="مثال: صالون الأناقة" />
                    <Field label="اسم الصالون (لاتيني)" value={salonForm.name} onChange={sf("name")} placeholder="مثال: Salon Al Anaka" />
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                      <Field label="الولاية *" value={salonForm.wilaya} onChange={sf("wilaya")}>
                        <select
                          value={salonForm.wilaya_id || ""}
                          onChange={e => {
                            const id = Number(e.target.value);
                            const w = WILAYAS.find(x => x.id === id);
                            setSalonForm(p => ({ ...p, wilaya_id: id, wilaya: w ? w.name_ar : "", city: "" }));
                          }}
                          style={{
                            width: "100%", padding: "10px 14px", borderRadius: "10px",
                            background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                            color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit", outline: "none",
                            appearance: "none"
                          }}
                        >
                          <option value="">{lang === "ar" ? "اختر الولاية" : "Choisir Wilaya"}</option>
                          {WILAYAS.map(w => <option key={w.id} value={w.id}>{getName(w)}</option>)}
                        </select>
                      </Field>
                      <Field label="البلدية *" value={salonForm.city} onChange={sf("city")}>
                        <select
                          value={salonForm.city}
                          onChange={e => sf("city")(e.target.value)}
                          disabled={!salonForm.wilaya_id}
                          style={{
                            width: "100%", padding: "10px 14px", borderRadius: "10px",
                            background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                            color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit", outline: "none",
                            appearance: "none", opacity: !salonForm.wilaya_id ? 0.5 : 1
                          }}
                        >
                          <option value="">{lang === "ar" ? "اختر البلدية" : "Choisir Commune"}</option>
                          {salonForm.wilaya_id && MUNICIPALITIES[salonForm.wilaya_id]?.map(m => (
                            <option key={m.name_ar} value={m.name_ar}>{lang === "ar" ? m.name_ar : m.name_fr}</option>
                          ))}
                        </select>
                      </Field>
                    </div>
                    <Field label="العنوان التفصيلي" value={salonForm.address} onChange={sf("address")}>
                      <div style={{ position: "relative" }}>
                        <input
                          value={salonForm.address}
                          onChange={e => sf("address")(e.target.value)}
                          placeholder="الشارع، رقم المحل..."
                          style={{
                            width: "100%", padding: "10px 45px 10px 14px", borderRadius: "10px",
                            background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                            color: "var(--text-primary)", fontSize: "0.88rem", fontFamily: "inherit", outline: "none",
                          }}
                        />
                        <button
                          type="button"
                          onClick={handleGPS}
                          disabled={locating}
                          style={{
                            position: "absolute", right: "8px", top: "50%", transform: "translateY(-50%)",
                            background: "var(--gold)", border: "none", borderRadius: "8px",
                            width: "32px", height: "32px", display: "flex", alignItems: "center", justifyContent: "center",
                            cursor: "pointer", color: "#1A1A24"
                          }}
                          title="تحديد الموقع عبر GPS"
                        >
                          {locating ? <span className="animate-spin">⏳</span> : <Navigation size={16} />}
                        </button>
                      </div>
                    </Field>
                    {salonForm.lat && (
                      <p style={{ fontSize: "0.7rem", color: "var(--gold)", display: "flex", alignItems: "center", gap: "4px" }}>
                        <MapPin size={12} /> تم تحديد الإحداثيات: {salonForm.lat.toFixed(4)}, {salonForm.lng?.toFixed(4)}
                      </p>
                    )}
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
    </DashboardProvider>
  );
}

export function OnboardingPageWithProvider() {
  return (
    <DashboardProvider>
      <OnboardingPage />
    </DashboardProvider>
  );
}
