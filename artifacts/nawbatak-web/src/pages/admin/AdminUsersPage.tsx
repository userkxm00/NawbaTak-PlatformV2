import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  useReactTable, getCoreRowModel, getSortedRowModel, getPaginationRowModel, getFilteredRowModel,
  flexRender, createColumnHelper, type SortingState,
} from "@tanstack/react-table";
import { AdminShell } from "../../components/admin/AdminShell";
import { callAdminApi } from "../../lib/adminApi";
import { supabase } from "../../lib/supabase";
import type { Database } from "@workspace/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

interface UserWithAuth extends Profile {
  email?: string;
  email_confirmed_at?: string | null;
  last_sign_in_at?: string | null;
  created_at_auth?: string;
  salon_name?: string | null;
}

const ROLE_LABELS: Record<string, string> = { customer: "زبون", barber: "حلاق", admin: "مشرف" };
const ROLE_COLORS: Record<string, string> = { customer: "#60a5fa", barber: "var(--gold)", admin: "#f87171" };

function timeAgo(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "الآن";
  if (mins < 60) return `منذ ${mins} دق`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${hours} ساعة`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `منذ ${days} يوم`;
  return new Date(dateStr).toLocaleDateString("ar-DZ");
}

/* ─────────────── User Detail Drawer ─────────────── */
function UserDrawer({ user, onClose, onDelete }: {
  user: UserWithAuth;
  onClose: () => void;
  onDelete: (id: string) => void;
}) {
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    await onDelete(user.id);
    setDeleting(false);
    onClose();
  };

  const isConfirmed = !!user.email_confirmed_at;

  const fields: { label: string; value: string | React.ReactNode }[] = [
    { label: "المعرّف (ID)", value: <code style={{ fontSize: "0.72rem", fontFamily: "monospace", color: "var(--text-muted)", wordBreak: "break-all" }}>{user.id}</code> },
    { label: "الاسم الكامل", value: user.full_name || "—" },
    { label: "البريد الإلكتروني", value: user.email ? <span dir="ltr">{user.email}</span> : "—" },
    { label: "الهاتف", value: user.phone ? <span dir="ltr">{user.phone}</span> : "—" },
    { label: "الدور", value: (
      <span style={{ padding: "3px 10px", borderRadius: "20px", fontSize: "0.78rem", fontWeight: 700, background: `${ROLE_COLORS[user.role] ?? "#888"}20`, color: ROLE_COLORS[user.role] ?? "#888" }}>
        {ROLE_LABELS[user.role]}
      </span>
    )},
    { label: "اللغة", value: (user.language ?? "ar").toUpperCase() },
    { label: "حالة الحساب", value: (
      <span style={{
        padding: "3px 10px", borderRadius: "20px", fontSize: "0.78rem", fontWeight: 700,
        background: isConfirmed ? "rgba(74,222,128,0.12)" : "rgba(251,191,36,0.12)",
        color: isConfirmed ? "#4ade80" : "#fbbf24",
      }}>
        {isConfirmed ? "✅ مفعّل" : "⏳ غير مفعّل"}
      </span>
    )},
    { label: "تاريخ التسجيل", value: new Date(user.created_at).toLocaleString("ar-DZ", { dateStyle: "medium", timeStyle: "short" }) },
    { label: "آخر تسجيل دخول", value: user.last_sign_in_at ? timeAgo(user.last_sign_in_at) : "لم يسجل الدخول" },
    ...(user.salon_name ? [{ label: "الصالون", value: user.salon_name }] : []),
    { label: "نقاط الولاء", value: String(user.loyalty_points ?? 0) },
  ];

  return (
    <motion.div
      initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }}
      transition={{ type: "spring", damping: 30, stiffness: 300 }}
      style={{
        position: "fixed", insetInlineEnd: 0, top: 0, bottom: 0, width: "400px", zIndex: 60,
        background: "rgba(15,15,20,0.98)", backdropFilter: "blur(20px)",
        borderInlineStart: "1px solid var(--border-subtle)", display: "flex", flexDirection: "column",
        boxShadow: "-8px 0 32px rgba(0,0,0,0.4)",
      }}
    >
      {/* Header */}
      <div style={{ padding: "20px", borderBottom: "1px solid var(--border-subtle)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ fontWeight: 700, fontSize: "1rem" }}>👤 تفاصيل المستخدم</div>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "1.4rem" }}>✕</button>
      </div>

      {/* Profile header */}
      <div style={{ padding: "20px", display: "flex", alignItems: "center", gap: "14px", borderBottom: "1px solid var(--border-subtle)" }}>
        <div style={{
          width: 56, height: 56, borderRadius: "50%", flexShrink: 0,
          background: `${ROLE_COLORS[user.role] ?? "#888"}22`,
          display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.6rem",
        }}>
          {user.role === "admin" ? "🛡️" : user.role === "barber" ? "✂️" : "👤"}
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 800, fontSize: "1.1rem" }}>{user.full_name || "بدون اسم"}</div>
          <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }} dir="ltr">{user.email || "—"}</div>
        </div>
      </div>

      {/* Fields */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
          {fields.map(({ label, value }) => (
            <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "11px 0", borderBottom: "1px solid rgba(255,255,255,0.04)" }}>
              <span style={{ fontSize: "0.8rem", color: "var(--text-muted)", flexShrink: 0 }}>{label}</span>
              <span style={{ fontSize: "0.85rem", fontWeight: 600, textAlign: "end", maxWidth: "60%", overflowWrap: "break-word" }}>{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Danger zone */}
      <div style={{ padding: "16px 20px", borderTop: "1px solid var(--border-subtle)" }}>
        {!confirmDelete ? (
          <button
            onClick={() => setConfirmDelete(true)}
            style={{
              width: "100%", padding: "12px", borderRadius: "12px", cursor: "pointer",
              border: "1px solid rgba(248,113,113,0.3)", background: "rgba(248,113,113,0.08)",
              color: "#f87171", fontWeight: 700, fontFamily: "inherit", fontSize: "0.88rem",
            }}
          >
            🗑️ حذف الحساب
          </button>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            <div style={{ textAlign: "center", color: "#f87171", fontSize: "0.85rem", fontWeight: 600 }}>
              ⚠️ هل أنت متأكد؟ سيتم حذف الحساب نهائياً
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                onClick={() => setConfirmDelete(false)}
                style={{
                  flex: 1, padding: "10px", borderRadius: "10px", cursor: "pointer",
                  border: "1px solid var(--border-subtle)", background: "transparent",
                  color: "var(--text-secondary)", fontWeight: 600, fontFamily: "inherit",
                }}
              >
                إلغاء
              </button>
              <button
                onClick={handleDelete} disabled={deleting}
                style={{
                  flex: 1, padding: "10px", borderRadius: "10px", cursor: deleting ? "not-allowed" : "pointer",
                  border: "none", background: "#ef4444", color: "#fff",
                  fontWeight: 700, fontFamily: "inherit", opacity: deleting ? 0.6 : 1,
                }}
              >
                {deleting ? "جارٍ الحذف..." : "تأكيد الحذف"}
              </button>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ─────────────── Main Page ─────────────── */
const col = createColumnHelper<UserWithAuth>();

export function AdminUsersPage() {
  const [users, setUsers] = useState<UserWithAuth[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sorting, setSorting] = useState<SortingState>([{ id: "created_at", desc: true }]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [selectedUser, setSelectedUser] = useState<UserWithAuth | null>(null);

  const fetchUsers = async () => {
    try {
      const profiles = await callAdminApi<Profile[]>("users/list");

      // Fetch auth data for email, confirmation, last sign-in
      const authData = await callAdminApi<Array<{
        id: string; email?: string; email_confirmed_at?: string | null;
        last_sign_in_at?: string | null; created_at?: string;
      }>>("users/auth-list").catch(() => []);

      // Fetch salons for owner mapping
      const salons = await callAdminApi<Array<{ id: string; owner_id: string; name_ar?: string | null; name?: string }>>(
        "salons/list"
      ).catch(() => []);

      const authMap = new Map(authData.map(a => [a.id, a]));
      const salonMap = new Map(salons.map(s => [s.owner_id, s.name_ar || s.name]));

      const merged: UserWithAuth[] = profiles.map(p => {
        const auth = authMap.get(p.id);
        return {
          ...p,
          email: auth?.email,
          email_confirmed_at: auth?.email_confirmed_at,
          last_sign_in_at: auth?.last_sign_in_at,
          created_at_auth: auth?.created_at,
          salon_name: salonMap.get(p.id) ?? null,
        };
      });
      setUsers(merged);
    } catch (e) {
      setError(e instanceof Error ? e.message : "فشل تحميل البيانات");
    }
    setLoading(false);
  };

  useEffect(() => { fetchUsers(); }, []);

  const handleDeleteUser = async (id: string) => {
    try {
      await callAdminApi("users/delete", { id });
      setUsers(prev => prev.filter(u => u.id !== id));
    } catch (e) {
      alert(e instanceof Error ? e.message : "فشل حذف المستخدم");
    }
  };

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
            <div style={{ fontSize: "0.7rem", color: "var(--text-muted)" }} dir="ltr">{info.row.original.email ?? "—"}</div>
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
    col.accessor("email_confirmed_at" as any, {
      id: "status",
      header: "الحالة",
      cell: (info: any) => {
        const confirmed = !!info.getValue();
        return (
          <span style={{
            padding: "3px 10px", borderRadius: "20px", fontSize: "0.72rem", fontWeight: 700,
            background: confirmed ? "rgba(74,222,128,0.12)" : "rgba(251,191,36,0.12)",
            color: confirmed ? "#4ade80" : "#fbbf24",
          }}>
            {confirmed ? "مفعّل" : "غير مفعّل"}
          </span>
        );
      },
    }),
    col.accessor("created_at", {
      header: "تاريخ الانضمام",
      cell: info => new Date(info.getValue()).toLocaleDateString("ar-DZ"),
    }),
    col.accessor("last_sign_in_at" as any, {
      id: "last_seen",
      header: "آخر ظهور",
      cell: (info: any) => (
        <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{timeAgo(info.getValue())}</span>
      ),
    }),
    col.display({
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <button
          onClick={() => setSelectedUser(row.original)}
          style={{
            padding: "5px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)",
            background: "transparent", color: "var(--text-secondary)", cursor: "pointer",
            fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600,
          }}
        >
          عرض
        </button>
      ),
    }),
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
          <input value={globalFilter} onChange={e => setGlobalFilter(e.target.value)} placeholder="🔍 ابحث بالاسم أو الإيميل أو الهاتف..."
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
                  <tr><td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>لا توجد نتائج</td></tr>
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

      <AnimatePresence>
        {selectedUser && (
          <>
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 50 }} onClick={() => setSelectedUser(null)} />
            <UserDrawer user={selectedUser} onClose={() => setSelectedUser(null)} onDelete={handleDeleteUser} />
          </>
        )}
      </AnimatePresence>
    </AdminShell>
  );
}
