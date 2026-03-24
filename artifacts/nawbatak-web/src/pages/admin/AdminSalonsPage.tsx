import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useReactTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel, getFilteredRowModel,
  flexRender, createColumnHelper, type SortingState, type ColumnFiltersState,
} from "@tanstack/react-table";
import { AdminShell } from "../../components/admin/AdminShell";
import { callAdminApi } from "../../lib/adminApi";
import type { Database } from "@workspace/types";

type Salon = Database["public"]["Tables"]["salons"]["Row"];
type Plan = Database["public"]["Enums"]["subscription_plan"];

const PLAN_LABELS: Record<string, string> = { trial: "تجريبي", basic: "أساسي", pro: "برو", premium: "مميز" };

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
      style={{ position: "fixed", insetInlineEnd: 0, top: 0, bottom: 0, width: "360px", zIndex: 60, background: "rgba(15,15,20,0.98)", backdropFilter: "blur(20px)", borderInlineStart: "1px solid var(--border-subtle)", display: "flex", flexDirection: "column", boxShadow: "-8px 0 32px rgba(0,0,0,0.4)" }}
    >
      <div style={{ padding: "20px", borderBottom: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontWeight: 700 }}>تفاصيل الصالون</div>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "1.4rem" }}>✕</button>
      </div>
      <div style={{ flex: 1, overflowY: "auto", padding: "20px", display: "flex", flexDirection: "column", gap: "16px" }}>
        {salon.cover_image && <img src={salon.cover_image} alt={salon.name} style={{ width: "100%", height: "160px", objectFit: "cover", borderRadius: "12px" }} />}
        <div className="glass-card" style={{ padding: "16px" }}>
          <div style={{ fontSize: "1.1rem", fontWeight: 800, marginBottom: "4px" }}>{salon.name_ar ?? salon.name}</div>
          {salon.name_ar && <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>{salon.name}</div>}
        </div>
        {[
          { label: "المدينة / الولاية", value: `${salon.city ?? "—"} / ${salon.wilaya ?? "—"}` },
          { label: "العنوان", value: salon.address ?? "—" },
          { label: "خطة الاشتراك", value: PLAN_LABELS[salon.subscription_plan] ?? salon.subscription_plan },
          { label: "تاريخ الإنشاء", value: new Date(salon.created_at).toLocaleDateString("ar-DZ") },
          { label: "التقييم", value: salon.rating > 0 ? `⭐ ${salon.rating.toFixed(1)} (${salon.total_reviews} تقييم)` : "لا تقييمات" },
          { label: "الرابط المختصر", value: salon.slug },
        ].map(({ label, value }) => (
          <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderBottom: "1px solid var(--border-subtle)" }}>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{label}</span>
            <span style={{ fontSize: "0.85rem", fontWeight: 600 }}>{value}</span>
          </div>
        ))}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0" }}>
          <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>الحالة</span>
          <span style={{ padding: "4px 12px", borderRadius: "20px", fontSize: "0.8rem", fontWeight: 700, background: salon.is_active ? "rgba(74,222,128,0.15)" : "rgba(248,113,113,0.15)", color: salon.is_active ? "#4ade80" : "#f87171" }}>
            {salon.is_active ? "نشط" : "معطّل"}
          </span>
        </div>
      </div>
      <div style={{ padding: "16px", borderTop: "1px solid var(--border-subtle)" }}>
        <button onClick={handleToggle} disabled={toggling} style={{ width: "100%", padding: "12px", borderRadius: "12px", cursor: "pointer", border: "none", fontFamily: "inherit", fontWeight: 700, fontSize: "0.9rem", background: salon.is_active ? "rgba(248,113,113,0.15)" : "rgba(74,222,128,0.15)", color: salon.is_active ? "#f87171" : "#4ade80", opacity: toggling ? 0.6 : 1 }}>
          {toggling ? "جارٍ التحديث..." : salon.is_active ? "⛔ تعطيل" : "✅ تفعيل"}
        </button>
      </div>
    </motion.div>
  );
}

const col = createColumnHelper<Salon>();

export function AdminSalonsPage() {
  const [salons, setSalons] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sorting, setSorting] = useState<SortingState>([{ id: "created_at", desc: true }]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [selectedSalon, setSelectedSalon] = useState<Salon | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchSalons = async () => {
    try {
      const data = await callAdminApi<Salon[]>("salons/list");
      setSalons(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل تحميل البيانات");
    }
    setLoading(false);
  };
  useEffect(() => { fetchSalons(); }, []);

  const toggleActive = async (id: string, active: boolean) => {
    setActionLoading(id);
    await callAdminApi("salons/update", { id, is_active: active });
    setSalons(prev => prev.map(s => s.id === id ? { ...s, is_active: active } : s));
    if (selectedSalon?.id === id) setSelectedSalon(prev => prev ? { ...prev, is_active: active } : null);
    setActionLoading(null);
  };

  const columns = useMemo(() => [
    col.accessor(row => [row.name_ar, row.name].filter(Boolean).join(" "), {
      id: "name",
      header: "الاسم",
      cell: ({ row }) => (
        <div>
          <div style={{ fontWeight: 700 }}>{row.original.name_ar ?? row.original.name}</div>
          {row.original.name_ar && <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{row.original.name}</div>}
        </div>
      ),
    }),
    col.accessor("city", { header: "المدينة", cell: info => `${info.getValue() ?? "—"} / ${info.row.original.wilaya ?? "—"}` }),
    col.accessor("subscription_plan", {
      header: "الخطة",
      cell: info => (
        <span style={{ padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem", background: "rgba(201,152,42,0.12)", color: "var(--gold)" }}>
          {PLAN_LABELS[info.getValue()]}
        </span>
      ),
    }),
    col.accessor("rating", {
      header: "التقييم",
      cell: info => info.getValue() > 0 ? `⭐ ${info.getValue().toFixed(1)}` : "—",
    }),
    col.accessor("is_active", {
      header: "الحالة",
      cell: info => (
        <span style={{ padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem", background: info.getValue() ? "rgba(74,222,128,0.12)" : "rgba(248,113,113,0.12)", color: info.getValue() ? "#4ade80" : "#f87171" }}>
          {info.getValue() ? "نشط" : "معطّل"}
        </span>
      ),
    }),
    col.display({
      id: "actions",
      header: "الإجراءات",
      cell: ({ row }) => (
        <div style={{ display: "flex", gap: "8px" }}>
          <button onClick={() => setSelectedSalon(row.original)} style={{ padding: "5px 12px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--text-secondary)", cursor: "pointer", fontFamily: "inherit", fontSize: "0.78rem" }}>عرض</button>
          <button onClick={() => toggleActive(row.original.id, !row.original.is_active)} disabled={actionLoading === row.original.id} style={{ padding: "5px 12px", borderRadius: "8px", border: "none", cursor: "pointer", background: row.original.is_active ? "rgba(248,113,113,0.12)" : "rgba(74,222,128,0.12)", color: row.original.is_active ? "#f87171" : "#4ade80", fontFamily: "inherit", fontSize: "0.78rem", opacity: actionLoading === row.original.id ? 0.5 : 1 }}>
            {row.original.is_active ? "تعطيل" : "تفعيل"}
          </button>
        </div>
      ),
    }),
  ], [actionLoading]);

  const table = useReactTable({
    data: salons,
    columns,
    state: { sorting, columnFilters, globalFilter },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    initialState: { pagination: { pageSize: 15 } },
  });

  const statusFilterRaw = columnFilters.find(f => f.id === "is_active")?.value;
  const statusFilterStr = statusFilterRaw === true ? "active" : statusFilterRaw === false ? "inactive" : "all";
  const planFilter = (columnFilters.find(f => f.id === "subscription_plan")?.value as Plan | undefined);

  const setStatusFilter = (v: string) => {
    setColumnFilters(prev => {
      const without = prev.filter(f => f.id !== "is_active");
      if (v === "all") return without;
      return [...without, { id: "is_active", value: v === "active" }];
    });
  };

  const setPlanFilter = (v: string) => {
    setColumnFilters(prev => {
      const without = prev.filter(f => f.id !== "subscription_plan");
      if (v === "all") return without;
      return [...without, { id: "subscription_plan", value: v }];
    });
  };

  if (loading) return <AdminShell><div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}><div style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid rgba(255,107,107,0.3)", borderTopColor: "#ff6b6b", animation: "spin 0.8s linear infinite" }} /></div></AdminShell>;

  return (
    <AdminShell>
      <div style={{ maxWidth: "1100px" }}>
        <div style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>الصالونات ({table.getFilteredRowModel().rows.length})</h1>
          {error && <div style={{ color: "#f87171", fontSize: "0.85rem", marginTop: "8px" }}>{error}</div>}
        </div>

        <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
          <input value={globalFilter} onChange={e => setGlobalFilter(e.target.value)} placeholder="🔍 ابحث بالاسم أو المدينة..."
            style={{ flex: "1 1 200px", padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.85rem", outline: "none" }} />
          <select value={statusFilterStr} onChange={e => setStatusFilter(e.target.value)}
            style={{ padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", cursor: "pointer" }}>
            <option value="all">كل الحالات</option>
            <option value="active">نشط</option>
            <option value="inactive">معطّل</option>
          </select>
          <select value={planFilter ?? "all"} onChange={e => setPlanFilter(e.target.value)}
            style={{ padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", cursor: "pointer" }}>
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
                  <tr><td colSpan={6} style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>لا توجد نتائج</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginTop: "16px", alignItems: "center" }}>
          <button onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}
            style={{ padding: "6px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--text-secondary)", cursor: table.getCanPreviousPage() ? "pointer" : "not-allowed", opacity: table.getCanPreviousPage() ? 1 : 0.4 }}>‹ السابق</button>
          <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            {table.getState().pagination.pageIndex + 1} / {table.getPageCount()}
          </span>
          <button onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}
            style={{ padding: "6px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)", background: "transparent", color: "var(--text-secondary)", cursor: table.getCanNextPage() ? "pointer" : "not-allowed", opacity: table.getCanNextPage() ? 1 : 0.4 }}>التالي ›</button>
        </div>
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
