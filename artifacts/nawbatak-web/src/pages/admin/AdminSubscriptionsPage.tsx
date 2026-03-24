import { useState, useEffect } from "react";
import {
  useReactTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel,
  flexRender, createColumnHelper, type SortingState,
} from "@tanstack/react-table";
import { AdminShell } from "../../components/admin/AdminShell";
import { callAdminApi } from "../../lib/adminApi";
import type { Database } from "@workspace/types";

type Subscription = Database["public"]["Tables"]["subscriptions"]["Row"] & {
  salons?: { name_ar: string | null; name: string } | null;
};
type SubStatus = Database["public"]["Enums"]["subscription_status"];

const STATUS_LABELS: Record<SubStatus, string> = { active: "نشط", expired: "منتهي", cancelled: "ملغي" };
const STATUS_COLORS: Record<SubStatus, string> = { active: "#4ade80", expired: "#9ca3af", cancelled: "#f87171" };
const PLAN_LABELS: Record<string, string> = { trial: "تجريبي", basic: "أساسي", pro: "برو", premium: "مميز" };
const CYCLE_LABELS: Record<string, string> = { monthly: "شهري", yearly: "سنوي" };

const col = createColumnHelper<Subscription>();

export function AdminSubscriptionsPage() {
  const [subs, setSubs] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sorting, setSorting] = useState<SortingState>([{ id: "started_at", desc: true }]);
  const [statusFilter, setStatusFilter] = useState<SubStatus | "all">("all");
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchSubs = async () => {
    try {
      const data = await callAdminApi<Subscription[]>("subscriptions/list");
      setSubs(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل تحميل البيانات");
    }
    setLoading(false);
  };
  useEffect(() => { fetchSubs(); }, []);

  const updateStatus = async (id: string, status: SubStatus, extendMonths?: number) => {
    setActionLoading(id);
    const sub = subs.find(s => s.id === id);
    let ends_at: string | undefined;
    if (extendMonths && sub) {
      const base = sub.ends_at ? new Date(sub.ends_at) : new Date();
      base.setMonth(base.getMonth() + extendMonths);
      ends_at = base.toISOString();
    }
    await callAdminApi("subscriptions/update", { id, status, ...(ends_at ? { ends_at } : {}) });
    await fetchSubs();
    setActionLoading(null);
  };

  const filtered = statusFilter === "all" ? subs : subs.filter(s => s.status === statusFilter);
  const totalRevenue = subs.filter(s => s.status === "active").reduce((sum, s) => sum + s.price_dzd, 0);

  const columns = [
    col.accessor(row => (row.salons as { name_ar: string | null; name: string } | null)?.name_ar ?? (row.salons as { name_ar: string | null; name: string } | null)?.name ?? "—", {
      id: "salon_name", header: "الصالون",
      cell: info => <div style={{ fontWeight: 600 }}>{info.getValue()}</div>,
    }),
    col.accessor("plan", {
      header: "الخطة",
      cell: info => <span style={{ padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem", background: "rgba(201,152,42,0.12)", color: "var(--gold)" }}>{PLAN_LABELS[info.getValue()]}</span>,
    }),
    col.accessor("billing_cycle", { header: "دورة الفوترة", cell: info => CYCLE_LABELS[info.getValue()] }),
    col.accessor("price_dzd", { header: "السعر", cell: info => <span style={{ color: "#4ade80", fontWeight: 700 }}>{info.getValue().toLocaleString()} د.ج</span> }),
    col.accessor("started_at", { header: "تاريخ البدء", cell: info => new Date(info.getValue()).toLocaleDateString("ar-DZ") }),
    col.accessor("ends_at", { header: "الانتهاء", cell: info => info.getValue() ? new Date(info.getValue()!).toLocaleDateString("ar-DZ") : "—" }),
    col.accessor("status", {
      header: "الحالة",
      cell: info => <span style={{ padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 700, background: `${STATUS_COLORS[info.getValue()]}20`, color: STATUS_COLORS[info.getValue()] }}>{STATUS_LABELS[info.getValue()]}</span>,
    }),
    col.display({
      id: "actions", header: "الإجراءات",
      cell: ({ row }) => (
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
          {row.original.status !== "active" && (
            <button onClick={() => updateStatus(row.original.id, "active")} disabled={actionLoading === row.original.id}
              style={{ padding: "4px 10px", borderRadius: "7px", border: "none", background: "rgba(74,222,128,0.12)", color: "#4ade80", cursor: "pointer", fontFamily: "inherit", fontSize: "0.75rem", opacity: actionLoading === row.original.id ? 0.5 : 1 }}>تفعيل</button>
          )}
          {row.original.status === "active" && (
            <button onClick={() => updateStatus(row.original.id, "cancelled")} disabled={actionLoading === row.original.id}
              style={{ padding: "4px 10px", borderRadius: "7px", border: "none", background: "rgba(248,113,113,0.12)", color: "#f87171", cursor: "pointer", fontFamily: "inherit", fontSize: "0.75rem", opacity: actionLoading === row.original.id ? 0.5 : 1 }}>إلغاء</button>
          )}
          <button onClick={() => updateStatus(row.original.id, "active", 1)} disabled={actionLoading === row.original.id}
            style={{ padding: "4px 10px", borderRadius: "7px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--gold)", cursor: "pointer", fontFamily: "inherit", fontSize: "0.75rem", opacity: actionLoading === row.original.id ? 0.5 : 1 }}>+شهر</button>
        </div>
      ),
    }),
  ];

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });

  if (loading) return <AdminShell><div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}><div style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid rgba(255,107,107,0.3)", borderTopColor: "#ff6b6b", animation: "spin 0.8s linear infinite" }} /></div></AdminShell>;

  return (
    <AdminShell>
      <div style={{ maxWidth: "1100px" }}>
        <div style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>الاشتراكات ({filtered.length})</h1>
          <p style={{ color: "var(--text-muted)", margin: "4px 0 0", fontSize: "0.9rem" }}>
            إيرادات الاشتراكات النشطة: <span style={{ color: "#4ade80", fontWeight: 700 }}>{totalRevenue.toLocaleString()} د.ج</span>
          </p>
          {error && <div style={{ color: "#f87171", fontSize: "0.85rem", marginTop: "8px" }}>{error}</div>}
        </div>

        <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap" }}>
          {(["all", "active", "expired", "cancelled"] as const).map(s => (
            <button key={s} onClick={() => { setStatusFilter(s); table.setPageIndex(0); }}
              style={{ padding: "8px 14px", borderRadius: "10px", border: `1px solid ${statusFilter === s ? "var(--gold)" : "var(--border-subtle)"}`, background: statusFilter === s ? "rgba(201,152,42,0.12)" : "transparent", color: statusFilter === s ? "var(--gold)" : "var(--text-muted)", cursor: "pointer", fontFamily: "inherit", fontSize: "0.8rem" }}>
              {s === "all" ? "الكل" : STATUS_LABELS[s as SubStatus]}
            </button>
          ))}
        </div>

        <div className="glass-card" style={{ overflow: "hidden", padding: 0 }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.85rem" }}>
              <thead>
                {table.getHeaderGroups().map(hg => (
                  <tr key={hg.id} style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                    {hg.headers.map(header => (
                      <th key={header.id} onClick={header.column.getToggleSortingHandler()} style={{ padding: "12px 16px", textAlign: "start", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.78rem", cursor: header.column.getCanSort() ? "pointer" : "default", userSelect: "none", whiteSpace: "nowrap" }}>
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        {header.column.getCanSort() && ({ asc: " ↑", desc: " ↓" }[header.column.getIsSorted() as string] ?? " ⇅")}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map(row => (
                  <tr key={row.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.025)")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                    {row.getVisibleCells().map(cell => (
                      <td key={cell.id} style={{ padding: "12px 16px" }}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
                {table.getRowModel().rows.length === 0 && (
                  <tr><td colSpan={8} style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>لا توجد اشتراكات</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginTop: "16px", alignItems: "center" }}>
          <button onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} style={{ padding: "6px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--text-secondary)", cursor: table.getCanPreviousPage() ? "pointer" : "not-allowed", opacity: table.getCanPreviousPage() ? 1 : 0.4 }}>‹ السابق</button>
          <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{table.getState().pagination.pageIndex + 1} / {table.getPageCount()}</span>
          <button onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} style={{ padding: "6px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--text-secondary)", cursor: table.getCanNextPage() ? "pointer" : "not-allowed", opacity: table.getCanNextPage() ? 1 : 0.4 }}>التالي ›</button>
        </div>
      </div>
    </AdminShell>
  );
}
