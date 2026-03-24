import { useState, useEffect, useMemo } from "react";
import { supabase } from "../../lib/supabase";
import { AdminShell } from "../../components/admin/AdminShell";
import type { Database } from "@workspace/types";

type Subscription = Database["public"]["Tables"]["subscriptions"]["Row"] & {
  salons?: { name_ar: string | null; name: string } | null;
};
type SubStatus = Database["public"]["Enums"]["subscription_status"];
type SortKey = "plan" | "status" | "billing_cycle" | "started_at" | "ends_at" | "price_dzd";
type SortDir = "asc" | "desc";

const STATUS_LABELS: Record<SubStatus, string> = { active: "نشط", expired: "منتهي", cancelled: "ملغي" };
const STATUS_COLORS: Record<SubStatus, string> = { active: "#4ade80", expired: "#9ca3af", cancelled: "#f87171" };
const PLAN_LABELS: Record<string, string> = { trial: "تجريبي", basic: "أساسي", pro: "برو", premium: "مميز" };
const CYCLE_LABELS: Record<string, string> = { monthly: "شهري", yearly: "سنوي" };
const PAGE_SIZE = 20;

export function AdminSubscriptionsPage() {
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<SubStatus | "all">("all");
  const [sortKey, setSortKey] = useState<SortKey>("started_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchSubs = async () => {
    const { data } = await supabase
      .from("subscriptions")
      .select("*, salons(name_ar, name)")
      .order("started_at", { ascending: false });
    setSubs((data as Subscription[]) ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchSubs(); }, []);

  const updateStatus = async (id: string, status: SubStatus, extendMonths?: number) => {
    setActionLoading(id);
    const update: Database["public"]["Tables"]["subscriptions"]["Update"] = { status };
    if (extendMonths) {
      const sub = subs.find(s => s.id === id);
      const base = sub?.ends_at ? new Date(sub.ends_at) : new Date();
      base.setMonth(base.getMonth() + extendMonths);
      update.ends_at = base.toISOString();
    }
    await supabase.from("subscriptions").update(update).eq("id", id);
    await fetchSubs();
    setActionLoading(null);
  };

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
    setPage(0);
  };

  const filtered = useMemo(() => {
    let list = [...subs];
    if (statusFilter !== "all") list = list.filter(s => s.status === statusFilter);
    list.sort((a, b) => {
      const av = (a[sortKey] ?? "") as string;
      const bv = (b[sortKey] ?? "") as string;
      return sortDir === "asc" ? av.toString().localeCompare(bv.toString()) : bv.toString().localeCompare(av.toString());
    });
    return list;
  }, [subs, statusFilter, sortKey, sortDir]);

  const pageCount = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const SortArrow = ({ k }: { k: SortKey }) => sortKey === k ? (sortDir === "asc" ? " ↑" : " ↓") : " ⇅";

  const totalRevenue = subs.filter(s => s.status === "active").reduce((sum, s) => sum + s.price_dzd, 0);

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
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>الاشتراكات ({filtered.length})</h1>
          <p style={{ color: "var(--text-muted)", margin: "4px 0 0", fontSize: "0.9rem" }}>
            إيرادات الاشتراكات النشطة: <span style={{ color: "#4ade80", fontWeight: 700 }}>{totalRevenue.toLocaleString()} د.ج</span>
          </p>
        </div>

        <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: "8px" }}>
            {(["all", "active", "expired", "cancelled"] as const).map(s => (
              <button key={s} onClick={() => { setStatusFilter(s); setPage(0); }}
                style={{
                  padding: "8px 14px", borderRadius: "10px", border: `1px solid ${statusFilter === s ? "var(--gold)" : "var(--border-subtle)"}`,
                  background: statusFilter === s ? "rgba(201,152,42,0.12)" : "transparent",
                  color: statusFilter === s ? "var(--gold)" : "var(--text-muted)",
                  cursor: "pointer", fontFamily: "inherit", fontSize: "0.8rem",
                }}>
                {s === "all" ? "الكل" : STATUS_LABELS[s as SubStatus]}
              </button>
            ))}
          </div>
        </div>

        <div className="glass-card" style={{ overflow: "hidden", padding: 0 }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                  <th style={{ padding: "12px 16px", textAlign: "start", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.78rem" }}>الصالون</th>
                  {[
                    { label: "الخطة", key: "plan" as SortKey },
                    { label: "دورة الفوترة", key: "billing_cycle" as SortKey },
                    { label: "السعر", key: "price_dzd" as SortKey },
                    { label: "تاريخ البدء", key: "started_at" as SortKey },
                    { label: "تاريخ الانتهاء", key: "ends_at" as SortKey },
                    { label: "الحالة", key: "status" as SortKey },
                  ].map(({ label, key }) => (
                    <th key={label} onClick={() => toggleSort(key)}
                      style={{ padding: "12px 16px", textAlign: "start", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.78rem", cursor: "pointer", userSelect: "none", whiteSpace: "nowrap" }}>
                      {label}<SortArrow k={key} />
                    </th>
                  ))}
                  <th style={{ padding: "12px 16px", textAlign: "start", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.78rem" }}>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((sub) => (
                  <tr key={sub.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.025)")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                  >
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ fontWeight: 600 }}>
                        {(sub.salons as { name_ar: string | null; name: string } | null)?.name_ar ?? (sub.salons as { name_ar: string | null; name: string } | null)?.name ?? "—"}
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{ padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem", background: "rgba(201,152,42,0.12)", color: "var(--gold)" }}>
                        {PLAN_LABELS[sub.plan]}
                      </span>
                    </td>
                    <td style={{ padding: "12px 16px", color: "var(--text-secondary)", fontSize: "0.8rem" }}>{CYCLE_LABELS[sub.billing_cycle]}</td>
                    <td style={{ padding: "12px 16px", color: "#4ade80", fontWeight: 700 }}>{sub.price_dzd.toLocaleString()} د.ج</td>
                    <td style={{ padding: "12px 16px", color: "var(--text-muted)", fontSize: "0.8rem" }}>
                      {new Date(sub.started_at).toLocaleDateString("ar-DZ")}
                    </td>
                    <td style={{ padding: "12px 16px", color: "var(--text-muted)", fontSize: "0.8rem" }}>
                      {sub.ends_at ? new Date(sub.ends_at).toLocaleDateString("ar-DZ") : "—"}
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{
                        padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 700,
                        background: `${STATUS_COLORS[sub.status]}20`, color: STATUS_COLORS[sub.status],
                      }}>{STATUS_LABELS[sub.status]}</span>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                        {sub.status !== "active" && (
                          <button onClick={() => updateStatus(sub.id, "active")} disabled={actionLoading === sub.id}
                            style={{ padding: "4px 10px", borderRadius: "7px", border: "none", background: "rgba(74,222,128,0.12)", color: "#4ade80", cursor: "pointer", fontFamily: "inherit", fontSize: "0.75rem", opacity: actionLoading === sub.id ? 0.5 : 1 }}>
                            تفعيل
                          </button>
                        )}
                        {sub.status === "active" && (
                          <button onClick={() => updateStatus(sub.id, "cancelled")} disabled={actionLoading === sub.id}
                            style={{ padding: "4px 10px", borderRadius: "7px", border: "none", background: "rgba(248,113,113,0.12)", color: "#f87171", cursor: "pointer", fontFamily: "inherit", fontSize: "0.75rem", opacity: actionLoading === sub.id ? 0.5 : 1 }}>
                            إلغاء
                          </button>
                        )}
                        <button onClick={() => updateStatus(sub.id, "active", 1)} disabled={actionLoading === sub.id}
                          style={{ padding: "4px 10px", borderRadius: "7px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--gold)", cursor: "pointer", fontFamily: "inherit", fontSize: "0.75rem", opacity: actionLoading === sub.id ? 0.5 : 1 }}>
                          +شهر
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {paged.length === 0 && (
                  <tr><td colSpan={8} style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>لا توجد اشتراكات</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {pageCount > 1 && (
          <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginTop: "16px" }}>
            <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
              style={{ padding: "6px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--text-secondary)", cursor: page === 0 ? "not-allowed" : "pointer", opacity: page === 0 ? 0.4 : 1 }}>
              ‹ السابق
            </button>
            <span style={{ padding: "6px 12px", color: "var(--text-muted)", fontSize: "0.85rem" }}>{page + 1} / {pageCount}</span>
            <button onClick={() => setPage(p => Math.min(pageCount - 1, p + 1))} disabled={page === pageCount - 1}
              style={{ padding: "6px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--text-secondary)", cursor: page === pageCount - 1 ? "not-allowed" : "pointer", opacity: page === pageCount - 1 ? 0.4 : 1 }}>
              التالي ›
            </button>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
