import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { AdminShell } from "../../components/admin/AdminShell";
import { supabase } from "../../lib/supabase";

type Plan = "basic" | "pro" | "premium";

interface LicenseKey {
  id: string;
  key: string;
  plan: Plan;
  duration_days: number | null;
  is_lifetime: boolean;
  max_uses: number;
  used_count: number;
  notes: string | null;
  is_active: boolean;
  created_at: string;
}

const PLAN_LABELS: Record<Plan, string> = { basic: "أساسي 🥉", pro: "برو 🥈", premium: "مميز 🥇" };
const PLAN_COLORS: Record<Plan, string> = { basic: "#CD7F32", pro: "#A8A8A8", premium: "#FFD700" };

const DURATION_PRESETS = [
  { label: "يوم", days: 1 }, { label: "3 أيام", days: 3 }, { label: "أسبوع", days: 7 },
  { label: "شهر", days: 30 }, { label: "3 أشهر", days: 90 }, { label: "6 أشهر", days: 180 },
  { label: "سنة", days: 365 }, { label: "سنتان", days: 730 }, { label: "3 سنوات", days: 1095 },
];

function generateKey(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const seg = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `NWT-${seg()}-${seg()}-${seg()}`;
}

function CreateKeyModal({ onClose, onCreated }: { onClose: () => void; onCreated: (k: LicenseKey) => void }) {
  const [plan, setPlan] = useState<Plan>("basic");
  const [isLifetime, setIsLifetime] = useState(false);
  const [durationDays, setDurationDays] = useState(30);
  const [customDays, setCustomDays] = useState("");
  const [useCustomDays, setUseCustomDays] = useState(false);
  const [maxUses, setMaxUses] = useState(1);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async () => {
    const days = isLifetime ? null : (useCustomDays ? parseInt(customDays) || 30 : durationDays);
    if (!isLifetime && (!days || days < 1)) { setError("أدخل مدة صحيحة"); return; }
    if (maxUses < 1) { setError("الحد الأدنى للاستخدام هو 1"); return; }
    setLoading(true);
    setError(null);

    const key = generateKey();
    const { data: { session } } = await supabase.auth.getSession();

    const { data, error: dbErr } = await supabase.from("license_keys").insert({
      key,
      plan,
      duration_days: days,
      is_lifetime: isLifetime,
      max_uses: maxUses,
      notes: notes.trim() || null,
      created_by: session?.user.id ?? null,
      is_active: true,
      used_count: 0,
    }).select().single();

    if (dbErr) {
      setError(dbErr.message.includes("relation") ? "جدول license_keys غير موجود — يرجى تشغيل SQL Migration أولاً" : dbErr.message);
      setLoading(false);
      return;
    }
    onCreated(data as LicenseKey);
    setLoading(false);
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 1000,
      display: "flex", alignItems: "center", justifyContent: "center", padding: "24px",
    }} onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-card"
        style={{ width: "100%", maxWidth: "520px", padding: "32px", display: "flex", flexDirection: "column", gap: "20px", maxHeight: "90vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ color: "var(--text-primary)", fontSize: "1.2rem", fontWeight: 800 }}>🔑 إنشاء مفتاح ترخيص</h2>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", fontSize: "1.4rem" }}>×</button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <label style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>الخطة</label>
          <div style={{ display: "flex", gap: "8px" }}>
            {(["basic", "pro", "premium"] as Plan[]).map(p => (
              <button key={p} onClick={() => setPlan(p)} style={{
                flex: 1, padding: "10px", border: `2px solid ${plan === p ? PLAN_COLORS[p] : "var(--border-subtle)"}`,
                borderRadius: "10px", cursor: "pointer", fontWeight: plan === p ? 700 : 400,
                background: plan === p ? `${PLAN_COLORS[p]}18` : "transparent",
                color: plan === p ? PLAN_COLORS[p] : "var(--text-muted)", fontSize: "0.82rem",
                transition: "all 0.15s",
              }}>{PLAN_LABELS[p]}</button>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <label style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>المدة</label>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", color: "var(--text-secondary)", fontSize: "0.9rem" }}>
            <input type="checkbox" checked={isLifetime} onChange={e => setIsLifetime(e.target.checked)} style={{ width: 16, height: 16 }} />
            مدى الحياة ♾️ (لا ينتهي الاشتراك)
          </label>
          {!isLifetime && (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {DURATION_PRESETS.map(p => (
                  <button key={p.days} onClick={() => { setDurationDays(p.days); setUseCustomDays(false); }} style={{
                    padding: "6px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "0.8rem",
                    border: `1px solid ${!useCustomDays && durationDays === p.days ? "var(--gold)" : "var(--border-subtle)"}`,
                    background: !useCustomDays && durationDays === p.days ? "rgba(201,152,42,0.15)" : "transparent",
                    color: !useCustomDays && durationDays === p.days ? "var(--gold)" : "var(--text-muted)",
                    transition: "all 0.15s",
                  }}>{p.label}</button>
                ))}
              </div>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <input
                  type="number" min={1} placeholder="أيام مخصصة..."
                  value={useCustomDays ? customDays : ""}
                  onChange={e => { setCustomDays(e.target.value); setUseCustomDays(true); }}
                  onFocus={() => setUseCustomDays(true)}
                  style={{
                    flex: 1, padding: "8px 12px", background: "rgba(255,255,255,0.06)",
                    border: `1px solid ${useCustomDays ? "var(--border-gold)" : "var(--border-subtle)"}`,
                    borderRadius: "8px", color: "var(--text-primary)", fontSize: "0.88rem", outline: "none",
                  }}
                />
                <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>يوم</span>
              </div>
            </>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <label style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>عدد الاستخدامات</label>
          <input
            type="number" min={1} value={maxUses}
            onChange={e => setMaxUses(Math.max(1, parseInt(e.target.value) || 1))}
            style={{
              padding: "10px 14px", background: "rgba(255,255,255,0.06)",
              border: "1px solid var(--border-subtle)", borderRadius: "10px",
              color: "var(--text-primary)", fontSize: "0.95rem", outline: "none",
            }}
          />
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <label style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>ملاحظات (اختياري)</label>
          <input
            type="text" value={notes} onChange={e => setNotes(e.target.value)}
            placeholder="مثال: مفتاح خاص لصالون فلان..."
            style={{
              padding: "10px 14px", background: "rgba(255,255,255,0.06)",
              border: "1px solid var(--border-subtle)", borderRadius: "10px",
              color: "var(--text-primary)", fontSize: "0.88rem", outline: "none",
            }}
          />
        </div>

        {error && (
          <div style={{ padding: "10px 14px", borderRadius: "8px", background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.3)", color: "#f87171", fontSize: "0.82rem" }}>
            ❌ {error}
          </div>
        )}

        <button onClick={handleCreate} disabled={loading} className="gold-btn" style={{
          padding: "14px", fontSize: "1rem", borderRadius: "10px", fontWeight: 700, opacity: loading ? 0.7 : 1,
        }}>
          {loading ? "جاري الإنشاء..." : "✨ إنشاء المفتاح"}
        </button>
      </motion.div>
    </div>
  );
}

function KeyCard({ k, onRevoke, onRestore, onDelete, onCopy }: {
  k: LicenseKey; onRevoke: () => void; onRestore: () => void; onDelete: () => void; onCopy: () => void;
}) {
  const pct = k.max_uses > 0 ? (k.used_count / k.max_uses) * 100 : 0;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: "rgba(255,255,255,0.03)", border: `1px solid ${k.is_active ? "var(--border-subtle)" : "rgba(255,100,100,0.2)"}`,
        borderRadius: "14px", padding: "18px 20px", display: "flex", flexDirection: "column", gap: "12px",
        opacity: k.is_active ? 1 : 0.65,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "8px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
            <code style={{
              fontFamily: "monospace", fontSize: "1rem", fontWeight: 700,
              color: k.is_active ? "var(--gold)" : "var(--text-muted)", letterSpacing: "1px",
            }}>{k.key}</code>
            <button onClick={onCopy} title="نسخ" style={{
              background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)", fontSize: "0.9rem", padding: "2px",
            }}>📋</button>
          </div>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <span style={{
              padding: "2px 8px", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 600,
              background: `${PLAN_COLORS[k.plan]}22`, color: PLAN_COLORS[k.plan], border: `1px solid ${PLAN_COLORS[k.plan]}44`,
            }}>{PLAN_LABELS[k.plan]}</span>
            <span style={{
              padding: "2px 8px", borderRadius: "6px", fontSize: "0.75rem",
              background: k.is_lifetime ? "rgba(99,249,206,0.12)" : "rgba(255,255,255,0.06)",
              color: k.is_lifetime ? "#63F9CE" : "var(--text-muted)",
              border: `1px solid ${k.is_lifetime ? "rgba(99,249,206,0.25)" : "var(--border-subtle)"}`,
            }}>
              {k.is_lifetime ? "♾️ مدى الحياة" : `📅 ${k.duration_days} يوم`}
            </span>
            {!k.is_active && (
              <span style={{
                padding: "2px 8px", borderRadius: "6px", fontSize: "0.75rem",
                background: "rgba(239,68,68,0.12)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.25)",
              }}>🚫 ملغي</span>
            )}
          </div>
        </div>
        <div style={{ display: "flex", gap: "6px" }}>
          <button onClick={onCopy} style={{
            padding: "6px 10px", borderRadius: "8px", border: "1px solid var(--border-subtle)",
            background: "transparent", cursor: "pointer", color: "var(--text-muted)", fontSize: "0.75rem",
          }}>نسخ</button>
          {k.is_active ? (
            <button onClick={onRevoke} style={{
              padding: "6px 10px", borderRadius: "8px", border: "1px solid rgba(239,68,68,0.4)",
              background: "rgba(239,68,68,0.08)", cursor: "pointer", color: "#f87171", fontSize: "0.75rem",
            }}>إلغاء</button>
          ) : (
            <>
              <button onClick={onRestore} style={{
                padding: "6px 10px", borderRadius: "8px", border: "1px solid rgba(99,249,206,0.4)",
                background: "rgba(99,249,206,0.08)", cursor: "pointer", color: "#63F9CE", fontSize: "0.75rem",
              }}>استعادة</button>
              <button onClick={onDelete} style={{
                padding: "6px 10px", borderRadius: "8px", border: "1px solid rgba(239,68,68,0.3)",
                background: "rgba(239,68,68,0.06)", cursor: "pointer", color: "#f87171", fontSize: "0.75rem",
              }}>حذف</button>
            </>
          )}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>الاستخدام: {k.used_count} / {k.max_uses}</span>
          <span style={{ color: "var(--text-muted)", fontSize: "0.78rem" }}>{pct.toFixed(0)}%</span>
        </div>
        <div style={{ height: "4px", background: "rgba(255,255,255,0.08)", borderRadius: "4px", overflow: "hidden" }}>
          <div style={{
            height: "100%", borderRadius: "4px", width: `${Math.min(100, pct)}%`,
            background: pct >= 100 ? "#ef4444" : pct >= 80 ? "#f59e0b" : "var(--gold)",
            transition: "width 0.4s",
          }} />
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "4px" }}>
        {k.notes && <span style={{ color: "var(--text-muted)", fontSize: "0.78rem", fontStyle: "italic" }}>📝 {k.notes}</span>}
        <span style={{ color: "var(--text-muted)", fontSize: "0.75rem", marginRight: "auto" }}>
          {new Date(k.created_at).toLocaleDateString("ar-DZ")}
        </span>
      </div>
    </motion.div>
  );
}

export function AdminLicenseKeysPage() {
  const [keys, setKeys] = useState<LicenseKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [filter, setFilter] = useState<"all" | "active" | "revoked">("all");
  const [copied, setCopied] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    const { data, error: dbErr } = await supabase
      .from("license_keys")
      .select("*")
      .order("created_at", { ascending: false });
    if (dbErr) {
      setError(dbErr.message.includes("relation") ? "جدول license_keys غير موجود بعد — يرجى تشغيل SQL Migration" : dbErr.message);
    } else {
      setKeys(data ?? []);
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleRevoke = async (id: string) => {
    await supabase.from("license_keys").update({ is_active: false }).eq("id", id);
    setKeys(prev => prev.map(k => k.id === id ? { ...k, is_active: false } : k));
  };

  const handleRestore = async (id: string) => {
    await supabase.from("license_keys").update({ is_active: true }).eq("id", id);
    setKeys(prev => prev.map(k => k.id === id ? { ...k, is_active: true } : k));
  };

  const handleDelete = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا المفتاح نهائياً؟")) return;
    await supabase.from("license_keys").delete().eq("id", id);
    setKeys(prev => prev.filter(k => k.id !== id));
  };

  const handleCopy = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const filtered = keys.filter(k =>
    filter === "all" ? true : filter === "active" ? k.is_active : !k.is_active
  );

  return (
    <AdminShell>
      <div style={{ padding: "24px", maxWidth: "900px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px", flexWrap: "wrap", gap: "12px" }}>
          <div>
            <h1 style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>🔑 مفاتيح الترخيص</h1>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>إنشاء وإدارة مفاتيح التفعيل للصالونات</p>
          </div>
          <button onClick={() => setShowCreate(true)} className="gold-btn" style={{
            padding: "10px 20px", borderRadius: "10px", fontWeight: 700, fontSize: "0.9rem",
          }}>+ إنشاء مفتاح</button>
        </div>

        {error && (
          <div style={{
            padding: "16px 20px", borderRadius: "12px", marginBottom: "20px",
            background: "rgba(248,113,113,0.08)", border: "1px solid rgba(248,113,113,0.3)",
            color: "#f87171", fontSize: "0.88rem",
          }}>
            ⚠️ {error}
            <br /><span style={{ fontSize: "0.75rem", opacity: 0.7 }}>تأكد من تشغيل SQL Migration في Supabase Dashboard</span>
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "12px", marginBottom: "24px" }}>
          {[
            { label: "إجمالي المفاتيح", value: keys.length, icon: "🔑" },
            { label: "مفاتيح نشطة", value: keys.filter(k => k.is_active).length, icon: "✅" },
            { label: "مفاتيح ملغاة", value: keys.filter(k => !k.is_active).length, icon: "🚫" },
            { label: "إجمالي الاستخدامات", value: keys.reduce((s, k) => s + k.used_count, 0), icon: "📊" },
          ].map(s => (
            <div key={s.label} style={{
              background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-subtle)",
              borderRadius: "12px", padding: "14px 16px",
            }}>
              <div style={{ fontSize: "1.4rem", marginBottom: "4px" }}>{s.icon}</div>
              <div style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)" }}>{s.value}</div>
              <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{s.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: "8px", marginBottom: "20px" }}>
          {(["all", "active", "revoked"] as const).map(f => (
            <button key={f} onClick={() => setFilter(f)} style={{
              padding: "7px 16px", borderRadius: "8px", cursor: "pointer", fontSize: "0.82rem", fontWeight: filter === f ? 700 : 400,
              border: `1px solid ${filter === f ? "var(--gold)" : "var(--border-subtle)"}`,
              background: filter === f ? "rgba(201,152,42,0.12)" : "transparent",
              color: filter === f ? "var(--gold)" : "var(--text-muted)",
            }}>
              {f === "all" ? "الكل" : f === "active" ? "نشطة" : "ملغاة"}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "60px", color: "var(--text-muted)" }}>جاري التحميل...</div>
        ) : filtered.length === 0 && !error ? (
          <div style={{
            textAlign: "center", padding: "60px", color: "var(--text-muted)",
            background: "rgba(255,255,255,0.02)", borderRadius: "16px", border: "1px dashed var(--border-subtle)",
          }}>
            <div style={{ fontSize: "2rem", marginBottom: "12px" }}>🔑</div>
            <p>لا توجد مفاتيح ترخيص بعد</p>
            <button onClick={() => setShowCreate(true)} style={{
              marginTop: "12px", padding: "8px 20px", borderRadius: "8px",
              background: "var(--gold)", border: "none", cursor: "pointer", color: "#1A1A24", fontWeight: 700,
            }}>إنشاء أول مفتاح</button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <AnimatePresence>
              {filtered.map(k => (
                <KeyCard
                  key={k.id} k={k}
                  onRevoke={() => handleRevoke(k.id)}
                  onRestore={() => handleRestore(k.id)}
                  onDelete={() => handleDelete(k.id)}
                  onCopy={() => handleCopy(k.key)}
                />
              ))}
            </AnimatePresence>
          </div>
        )}

        {copied && (
          <div style={{
            position: "fixed", bottom: "24px", left: "50%", transform: "translateX(-50%)",
            background: "rgba(99,249,206,0.15)", border: "1px solid rgba(99,249,206,0.4)",
            borderRadius: "10px", padding: "10px 20px", color: "#63F9CE", fontWeight: 700,
            backdropFilter: "blur(10px)",
          }}>✓ تم نسخ المفتاح</div>
        )}
      </div>

      <AnimatePresence>
        {showCreate && (
          <CreateKeyModal
            onClose={() => setShowCreate(false)}
            onCreated={(k) => { setKeys(prev => [k, ...prev]); setShowCreate(false); }}
          />
        )}
      </AnimatePresence>
    </AdminShell>
  );
}
