import { useState, useEffect, useMemo } from "react";
import {
  useReactTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel, getFilteredRowModel,
  flexRender, createColumnHelper, type SortingState,
} from "@tanstack/react-table";
import { AdminShell } from "../../components/admin/AdminShell";
import { callAdminApi } from "../../lib/adminApi";
import type { Database } from "@workspace/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

const ROLE_LABELS: Record<string, string> = { customer: "زبون", barber: "حلاق", admin: "مشرف" };
const ROLE_COLORS: Record<string, string> = { customer: "#60a5fa", barber: "var(--gold)", admin: "#f87171" };

const col = createColumnHelper<Profile>();

export function AdminUsersPage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sorting, setSorting] = useState<SortingState>([{ id: "created_at", desc: true }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  useEffect(() => {
    callAdminApi<Profile[]>("users/list")
      .then(data => { setUsers(data); setLoading(false); })
      .catch(e => { setError(e instanceof Error ? e.message : "فشل تحميل البيانات"); setLoading(false); });
  }, []);

  const filtered = useMemo(() =>
    roleFilter === "all" ? users : users.filter(u => u.role === roleFilter),
    [users, roleFilter]);

  const columns = useMemo(() => [
    col.accessor("full_name", {
      header: "الاسم",
      cell: info => (
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ width: 32, height: 32, borderRadius: "50%", flexShrink: 0, background: `${ROLE_COLORS[info.row.original.role] ?? "#888"}22`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.9rem" }}>
            {info.row.original.role === "admin" ? "🛡️" : info.row.original.role === "barber" ? "✂️" : "👤"}
          </div>
          <div>
            <div style={{ fontWeight: 600 }}>{info.getValue() ?? "—"}</div>
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontFamily: "monospace" }}>{info.row.original.id.slice(0, 8)}...</div>
          </div>
        </div>
      ),
    }),
    col.accessor("phone", {
      header: "الهاتف",
      cell: info => <span style={{ direction: "ltr", display: "inline-block" }}>{info.getValue() ?? "—"}</span>,
    }),
    col.accessor("role", {
      header: "الدور",
      cell: info => (
        <span style={{ padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 700, background: `${ROLE_COLORS[info.getValue()] ?? "#888"}20`, color: ROLE_COLORS[info.getValue()] ?? "#888" }}>
          {ROLE_LABELS[info.getValue()]}
        </span>
      ),
    }),
    col.accessor("created_at", {
      header: "تاريخ الانضمام",
      cell: info => new Date(info.getValue()).toLocaleDateString("ar-DZ"),
    }),
    col.accessor("language", { header: "اللغة", cell: info => (info.getValue() ?? "AR").toUpperCase() }),
  ], []);

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });

  if (loading) return <AdminShell><div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}><div style={{ width: 40, height: 40, borderRadius: "50%", border: "3px solid rgba(255,107,107,0.3)", borderTopColor: "#ff6b6b", animation: "spin 0.8s linear infinite" }} /></div></AdminShell>;

  return (
    <AdminShell>
      <div style={{ maxWidth: "1100px" }}>
        <div style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>المستخدمون ({table.getFilteredRowModel().rows.length})</h1>
          {error && <div style={{ color: "#f87171", fontSize: "0.85rem", marginTop: "8px" }}>{error}</div>}
        </div>

        <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
          <input value={globalFilter} onChange={e => setGlobalFilter(e.target.value)} placeholder="🔍 ابحث بالاسم أو الهاتف..."
            style={{ flex: "1 1 200px", padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.85rem", outline: "none" }} />
          <select value={roleFilter} onChange={e => { setRoleFilter(e.target.value); table.setPageIndex(0); }}
            style={{ padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", cursor: "pointer" }}>
            <option value="all">كل الأدوار</option>
            <option value="customer">زبون</option>
            <option value="barber">حلاق</option>
            <option value="admin">مشرف</option>
          </select>
        </div>

        <div style={{ display: "flex", gap: "12px", marginBottom: "20px" }}>
          {(["customer", "barber", "admin"] as const).map(role => (
            <div key={role} style={{ padding: "8px 16px", borderRadius: "10px", background: "rgba(255,255,255,0.04)", border: "1px solid var(--border-subtle)", fontSize: "0.8rem" }}>
              <span style={{ color: ROLE_COLORS[role], fontWeight: 700 }}>{users.filter(u => u.role === role).length}</span>
              <span style={{ color: "var(--text-muted)", marginRight: "4px" }}> {ROLE_LABELS[role]}</span>
            </div>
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
                  <tr><td colSpan={5} style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>لا توجد نتائج</td></tr>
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
