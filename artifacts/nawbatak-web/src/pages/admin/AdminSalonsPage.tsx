import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { AdminShell } from "../../components/admin/AdminShell";
import type { Database } from "@workspace/types";

type Salon = Database["public"]["Tables"]["salons"]["Row"];
type Plan = Database["public"]["Enums"]["subscription_plan"] | "all";

const PLAN_LABELS: Record<string, string> = { trial: "تجريبي", basic: "أساسي", pro: "برو", premium: "مميز", all: "الكل" };
const PAGE_SIZE = 15;

function SalonDrawer({ salon, onClose, onToggle }: { salon: Salon; onClose: () => void; onToggle: (id: string, active: boolean) => void }) {
  const [toggling, setToggling] = useState(false);

  const handleToggle = async () => {
    setToggling(true);
    await onToggle(salon.id, !salon.is_active);
    setToggling(false);
  };

  return (
    <motion.div
      initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
      transition={{ type: "spring", damping: 30, stiffness: 300 }}
      style={{
        position: "fixed", insetInlineEnd: 0, top: 0, bottom: 0, width: "360px", zIndex: 60,
        background: "rgba(15,15,20,0.98)", backdropFilter: "blur(20px)",
        borderInlineStart: "1px solid var(--border-subtle)",
        display: "flex", flexDirection: "column",
        boxShadow: "-8px 0 32px rgba(0,0,0,0.4)",
      }}
    >
      <div style={{ padding: "20px", borderBottom: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontWeight: 700, color: "var(--text-primary)" }}>تفاصيل الصالون</div>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "1.4rem" }}>✕</button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {salon.cover_image && (
          <img src={salon.cover_image} alt={salon.name_ar ?? salon.name} style={{ width: "100%", height: "160px", objectFit: "cover", borderRadius: "12px" }} />
        )}

        <div className="glass-card" style={{ padding: "16px" }}>
          <div style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "4px" }}>{salon.name_ar ?? salon.name}</div>
          {salon.name && salon.name_ar && <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>{salon.name}</div>}
        </div>

        {[
          { label: "المدينة / الولاية", value: `${salon.city ?? "—"} / ${salon.wilaya ?? "—"}` },
          { label: "العنوان", value: salon.address ?? "—" },
          { label: "خطة الاشتراك", value: PLAN_LABELS[salon.subscription_plan] ?? salon.subscription_plan },
          { label: "تاريخ الإنشاء", value: new Date(salon.created_at).toLocaleDateString("ar-DZ") },
          { label: "التقييم", value: salon.rating > 0 ? `⭐ ${salon.rating.toFixed(1)} (${salon.total_reviews} تقييم)` : "لا تقييمات بعد" },
          { label: "الرابط المختصر", value: salon.slug },
        ].map(({ label, value }) => (
          <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--border-subtle)" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{label}</span>
            <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{value}</span>
          </div>
        ))}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0" }}>
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>الحالة</span>
          <span style={{
            padding: "4px 12px", borderRadius: "20px", fontSize: "0.8rem", fontWeight: 700,
            background: salon.is_active ? "rgba(74,222,128,0.15)" : "rgba(248,113,113,0.15)",
            color: salon.is_active ? "#4ade80" : "#f87171",
          }}>
            {salon.is_active ? "نشط" : "معطّل"}
          </span>
        </div>
      </div>

      <div style={{ padding: "16px", borderTop: "1px solid var(--border-subtle)" }}>
        <button
          onClick={handleToggle}
          disabled={toggling}
          style={{
            width: "100%", padding: "12px", borderRadius: "12px", cursor: "pointer",
            border: "none", fontFamily: "inherit", fontWeight: 700, fontSize: "0.9rem",
            background: salon.is_active ? "rgba(248,113,113,0.15)" : "rgba(74,222,128,0.15)",
            color: salon.is_active ? "#f87171" : "#4ade80",
            opacity: toggling ? 0.6 : 1,
          }}
        >
          {toggling ? "جارٍ التحديث..." : salon.is_active ? "⛔ تعطيل الصالون" : "✅ تفعيل الصالون"}
        </button>
      </div>
    </motion.div>
  );
}

type SortKey = "name_ar" | "city" | "subscription_plan" | "created_at" | "rating";
type SortDir = "asc" | "desc";

export function AdminSalonsPage() {
  const [salons, setSalons] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [planFilter, setPlanFilter] = useState<Plan>("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);
  const [selectedSalon, setSelectedSalon] = useState<Salon | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchSalons = async () => {
    const { data } = await supabase.from("salons").select("*").order("created_at", { ascending: false });
    setSalons(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchSalons(); }, []);

  const toggleActive = async (id: string, active: boolean) => {
    setActionLoading(id);
    await supabase.from("salons").update({ is_active: active }).eq("id", id);
    setSalons(prev => prev.map(s => s.id === id ? { ...s, is_active: active } : s));
    if (selectedSalon?.id === id) setSelectedSalon(prev => prev ? { ...prev, is_active: active } : null);
    setActionLoading(null);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
    setPage(0);
  };

  const filtered = useMemo(() => {
    let list = [...salons];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(s => (s.name_ar ?? "").toLowerCase().includes(q) || (s.name ?? "").toLowerCase().includes(q) || (s.city ?? "").toLowerCase().includes(q));
    }
    if (statusFilter === "active") list = list.filter(s => s.is_active);
    if (statusFilter === "inactive") list = list.filter(s => !s.is_active);
    if (planFilter !== "all") list = list.filter(s => s.subscription_plan === planFilter);
    list.sort((a, b) => {
      const av = (a[sortKey] ?? "") as string;
      const bv = (b[sortKey] ?? "") as string;
      return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    });
    return list;
  }, [salons, search, statusFilter, planFilter, sortKey, sortDir]);

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const SortArrow = ({ k }: { k: SortKey }) => sortKey === k ? (sortDir === "asc" ? " ↑" : " ↓") : " ⇅";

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
        <div style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>الصالونات ({filtered.length})</h1>
        </div>

        <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }}
            placeholder="🔍 ابحث بالاسم أو المدينة..."
            style={{
              flex: "1 1 200px", padding: "10px 14px", borderRadius: "10px",
              background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
              color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.85rem", outline: "none",
            }}
          />
          <select
            value={statusFilter}
            onChange={e => { setStatusFilter(e.target.value as typeof statusFilter); setPage(0); }}
            style={{ padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", cursor: "pointer" }}
          >
            <option value="all">كل الحالات</option>
            <option value="active">نشط</option>
            <option value="inactive">معطّل</option>
          </select>
          <select
            value={planFilter}
            onChange={e => { setPlanFilter(e.target.value as Plan); setPage(0); }}
            style={{ padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", cursor: "pointer" }}
          >
            <option value="all">كل الخطط</option>
            <option value="trial">تجريبي</option>
            <option value="basic">أساسي</option>
            <option value="pro">برو</option>
            <option value="premium">مميز</option>
          </select>
        </div>

        <div className="glass-card" style={{ overflow: "hidden", padding: 0 }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                  {[
                    { label: "الاسم", key: "name_ar" as SortKey },
                    { label: "المدينة", key: "city" as SortKey },
                    { label: "الخطة", key: "subscription_plan" as SortKey },
                    { label: "التقييم", key: "rating" as SortKey },
                    { label: "الحالة", key: null },
                    { label: "الإجراءات", key: null },
                  ].map(({ label, key }) => (
                    <th
                      key={label}
                      onClick={key ? () => toggleSort(key) : undefined}
                      style={{
                        padding: "12px 16px", textAlign: "start", color: "var(--text-muted)",
                        fontWeight: 600, fontSize: "0.78rem", cursor: key ? "pointer" : "default",
                        userSelect: "none", whiteSpace: "nowrap",
                      }}
                    >
                      {label}{key ? <SortArrow k={key} /> : ""}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paged.map((salon) => (
                  <tr key={salon.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.025)")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                  >
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ fontWeight: 700 }}>{salon.name_ar ?? salon.name}</div>
                      {salon.name_ar && salon.name && <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{salon.name}</div>}
                    </td>
                    <td style={{ padding: "12px 16px", color: "var(--text-secondary)" }}>{salon.city ?? "—"} / {salon.wilaya ?? "—"}</td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{
                        padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem",
                        background: "rgba(201,152,42,0.12)", color: "var(--gold)",
                      }}>{PLAN_LABELS[salon.subscription_plan]}</span>
                    </td>
                    <td style={{ padding: "12px 16px", color: "var(--text-secondary)" }}>
                      {salon.rating > 0 ? `⭐ ${salon.rating.toFixed(1)}` : "—"}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{
                        padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem",
                        background: salon.is_active ? "rgba(74,222,128,0.12)" : "rgba(248,113,113,0.12)",
                        color: salon.is_active ? "#4ade80" : "#f87171",
                      }}>{salon.is_active ? "نشط" : "معطّل"}</span>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button
                          onClick={() => setSelectedSalon(salon)}
                          style={{ padding: "5px 12px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--text-secondary)", cursor: "pointer", fontFamily: "inherit", fontSize: "0.78rem" }}
                        >عرض</button>
                        <button
                          onClick={() => toggleActive(salon.id, !salon.is_active)}
                          disabled={actionLoading === salon.id}
                          style={{
                            padding: "5px 12px", borderRadius: "8px", border: "none", cursor: "pointer",
                            background: salon.is_active ? "rgba(248,113,113,0.12)" : "rgba(74,222,128,0.12)",
                            color: salon.is_active ? "#f87171" : "#4ade80",
                            fontFamily: "inherit", fontSize: "0.78rem",
                            opacity: actionLoading === salon.id ? 0.5 : 1,
                          }}
                        >
                          {salon.is_active ? "تعطيل" : "تفعيل"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {paged.length === 0 && (
                  <tr><td colSpan={6} style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>لا توجد نتائج</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {pageCount > 1 && (
          <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginTop: "16px", flexWrap: "wrap" }}>
            <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
              style={{ padding: "6px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--text-secondary)", cursor: page === 0 ? "not-allowed" : "pointer", opacity: page === 0 ? 0.4 : 1 }}>
              ‹ السابق
            </button>
            {Array.from({ length: pageCount }, (_, i) => (
              <button key={i} onClick={() => setPage(i)}
                style={{ padding: "6px 12px", borderRadius: "8px", border: `1px solid ${page === i ? "var(--gold)" : "var(--border-subtle)"}`, background: page === i ? "rgba(201,152,42,0.15)" : "transparent", color: page === i ? "var(--gold)" : "var(--text-secondary)", cursor: "pointer" }}>
                {i + 1}
              </button>
            ))}
            <button onClick={() => setPage(p => Math.min(pageCount - 1, p + 1))} disabled={page === pageCount - 1}
              style={{ padding: "6px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--text-secondary)", cursor: page === pageCount - 1 ? "not-allowed" : "pointer", opacity: page === pageCount - 1 ? 0.4 : 1 }}>
              التالي ›
            </button>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedSalon && (
          <>
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 50 }} onClick={() => setSelectedSalon(null)} />
            <SalonDrawer salon={selectedSalon} onClose={() => setSelectedSalon(null)} onToggle={toggleActive} />
          </>
        )}
      </AnimatePresence>
    </AdminShell>
  );
}
