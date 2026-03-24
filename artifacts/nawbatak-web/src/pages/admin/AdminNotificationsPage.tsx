import { useState } from "react";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { AdminShell } from "../../components/admin/AdminShell";
import type { Database } from "@workspace/types";

type Audience = "all" | "barbers" | "customers" | "wilaya";
type NotifType = Database["public"]["Enums"]["notification_type"];

const WILAYAS = [
  "أدرار","الشلف","الأغواط","أم البواقي","باتنة","بجاية","بسكرة","بشار","البليدة","البويرة",
  "تمنراست","تبسة","تلمسان","تيارت","تيزي وزو","الجزائر","الجلفة","جيجل","سطيف","سعيدة",
  "سكيكدة","سيدي بلعباس","عنابة","قالمة","قسنطينة","المدية","مستغانم","المسيلة","معسكر","ورقلة",
  "وهران","البيض","إليزي","برج بوعريريج","بومرداس","الطارف","تيندوف","تيسمسيلت","الوادي","خنشلة",
  "سوق أهراس","تيبازة","ميلة","عين الدفلة","النعامة","عين تموشنت","غرداية","غليزان",
];

export function AdminNotificationsPage() {
  const [audience, setAudience] = useState<Audience>("all");
  const [wilaya, setWilaya] = useState("");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [notifType, setNotifType] = useState<NotifType>("promo");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ count: number; error?: string } | null>(null);

  const handleSend = async () => {
    if (!title.trim() || !message.trim()) return;
    setSending(true);
    setResult(null);

    try {
      let query = supabase.from("profiles").select("id");
      if (audience === "barbers") query = query.eq("role", "barber");
      else if (audience === "customers") query = query.eq("role", "customer");

      const { data: targetUsers, error: fetchErr } = await query;
      if (fetchErr) throw fetchErr;

      if (!targetUsers || targetUsers.length === 0) {
        setResult({ count: 0, error: "لم يتم العثور على مستخدمين لهذه الفئة" });
        setSending(false);
        return;
      }

      let users = targetUsers;
      if (audience === "wilaya" && wilaya) {
        const { data: salonUsers } = await supabase
          .from("salons")
          .select("owner_id")
          .eq("wilaya", wilaya);
        const ownerIds = new Set((salonUsers ?? []).map(s => s.owner_id));
        users = targetUsers.filter(u => ownerIds.has(u.id));
      }

      if (users.length === 0) {
        setResult({ count: 0, error: "لا يوجد مستخدمون في هذه الولاية" });
        setSending(false);
        return;
      }

      const BATCH = 50;
      let total = 0;
      for (let i = 0; i < users.length; i += BATCH) {
        const batch = users.slice(i, i + BATCH);
        const { error: insertErr } = await supabase.from("notifications").insert(
          batch.map(u => ({
            user_id: u.id,
            title: title.trim(),
            message: message.trim(),
            type: notifType,
            channel: "in_app" as const,
          }))
        );
        if (!insertErr) total += batch.length;
      }

      setResult({ count: total });
      setTitle("");
      setMessage("");
    } catch (e) {
      setResult({ count: 0, error: e instanceof Error ? e.message : "حدث خطأ" });
    }
    setSending(false);
  };

  return (
    <AdminShell>
      <div style={{ maxWidth: "680px" }}>
        <div style={{ marginBottom: "28px" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>إرسال إشعار جماعي</h1>
          <p style={{ color: "var(--text-muted)", margin: "4px 0 0", fontSize: "0.9rem" }}>أرسل إشعارات داخلية لفئات المستخدمين</p>
        </div>

        <div className="glass-card" style={{ padding: "24px", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div>
            <label style={{ display: "block", fontWeight: 600, marginBottom: "10px", fontSize: "0.9rem" }}>الجمهور المستهدف</label>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {[
                { value: "all", label: "🌍 جميع المستخدمين" },
                { value: "barbers", label: "✂️ الحلاقون فقط" },
                { value: "customers", label: "👤 الزبائن فقط" },
                { value: "wilaya", label: "📍 ولاية محددة" },
              ].map(({ value, label }) => (
                <button key={value} onClick={() => setAudience(value as Audience)}
                  style={{
                    padding: "8px 16px", borderRadius: "10px", cursor: "pointer", fontFamily: "inherit", fontSize: "0.85rem",
                    border: `1px solid ${audience === value ? "#ff6b6b" : "var(--border-subtle)"}`,
                    background: audience === value ? "rgba(255,107,107,0.12)" : "transparent",
                    color: audience === value ? "#ff6b6b" : "var(--text-secondary)",
                  }}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          {audience === "wilaya" && (
            <div>
              <label style={{ display: "block", fontWeight: 600, marginBottom: "8px", fontSize: "0.9rem" }}>اختر الولاية</label>
              <select value={wilaya} onChange={e => setWilaya(e.target.value)}
                style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.9rem" }}>
                <option value="">-- اختر الولاية --</option>
                {WILAYAS.map(w => <option key={w} value={w}>{w}</option>)}
              </select>
            </div>
          )}

          <div>
            <label style={{ display: "block", fontWeight: 600, marginBottom: "8px", fontSize: "0.9rem" }}>نوع الإشعار</label>
            <select value={notifType} onChange={e => setNotifType(e.target.value as NotifType)}
              style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.9rem" }}>
              <option value="promo">ترويجي</option>
              <option value="booking_confirmed">تأكيد حجز</option>
              <option value="appointment_reminder">تذكير موعد</option>
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontWeight: 600, marginBottom: "8px", fontSize: "0.9rem" }}>عنوان الإشعار</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="أدخل عنوان الإشعار..."
              style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.9rem", outline: "none", boxSizing: "border-box" }} />
          </div>

          <div>
            <label style={{ display: "block", fontWeight: 600, marginBottom: "8px", fontSize: "0.9rem" }}>نص الرسالة</label>
            <textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="اكتب محتوى الإشعار هنا..." rows={4}
              style={{ width: "100%", padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.9rem", outline: "none", resize: "vertical", boxSizing: "border-box" }} />
          </div>

          {result && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
              style={{
                padding: "14px 18px", borderRadius: "12px",
                background: result.error ? "rgba(248,113,113,0.1)" : "rgba(74,222,128,0.1)",
                border: `1px solid ${result.error ? "rgba(248,113,113,0.3)" : "rgba(74,222,128,0.3)"}`,
                color: result.error ? "#f87171" : "#4ade80",
                fontSize: "0.9rem", fontWeight: 600,
              }}>
              {result.error ? `❌ ${result.error}` : `✅ تم الإرسال لـ ${result.count.toLocaleString()} مستخدم بنجاح`}
            </motion.div>
          )}

          <button
            onClick={handleSend}
            disabled={sending || !title.trim() || !message.trim() || (audience === "wilaya" && !wilaya)}
            style={{
              padding: "14px", borderRadius: "12px", border: "none", cursor: "pointer",
              background: "linear-gradient(135deg, #ff6b6b, #e74c3c)",
              color: "white", fontFamily: "inherit", fontWeight: 700, fontSize: "1rem",
              opacity: (sending || !title.trim() || !message.trim()) ? 0.5 : 1,
            }}
          >
            {sending ? "جارٍ الإرسال..." : "📢 إرسال الإشعار"}
          </button>
        </div>
      </div>
    </AdminShell>
  );
}
