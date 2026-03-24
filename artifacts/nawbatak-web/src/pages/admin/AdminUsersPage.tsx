import { useState, useEffect, useMemo } from "react";
import { supabase } from "../../lib/supabase";
import { AdminShell } from "../../components/admin/AdminShell";
import type { Database } from "@workspace/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type Role = Database["public"]["Enums"]["user_role"] | "all";
type SortKey = "full_name" | "phone" | "role" | "created_at";
type SortDir = "asc" | "desc";

const ROLE_LABELS: Record<string, string> = { customer: "زبون", barber: "حلاق", admin: "مشرف", all: "الكل" };
const ROLE_COLORS: Record<string, string> = { customer: "#60a5fa", barber: "var(--gold)", admin: "#f87171" };
const PAGE_SIZE = 20;

export function AdminUsersPage() {
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role>("all");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [page, setPage] = useState(0);

  useEffect(() => {
    supabase.from("profiles").select("*").order("created_at", { ascending: false })
      .then(({ data }) => { setUsers(data ?? []); setLoading(false); });
  }, []);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "asc" ? "desc" : "asc");
    else { setSortKey(key); setSortDir("asc"); }
    setPage(0);
  };

  const filtered = useMemo(() => {
    let list = [...users];
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(u => (u.full_name ?? "").toLowerCase().includes(q) || (u.phone ?? "").includes(q));
    }
    if (roleFilter !== "all") list = list.filter(u => u.role === roleFilter);
    list.sort((a, b) => {
      const av = (a[sortKey] ?? "") as string;
      const bv = (b[sortKey] ?? "") as string;
      return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    });
    return list;
  }, [users, search, roleFilter, sortKey, sortDir]);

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
          <h1 style={{ fontSize: "1.5rem", fontWeight: 800, margin: 0 }}>المستخدمون ({filtered.length})</h1>
          <p style={{ color: "var(--text-muted)", margin: "4px 0 0", fontSize: "0.9rem" }}>جميع حسابات المنصة</p>
        </div>

        <div style={{ display: "flex", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
          <input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(0); }}
            placeholder="🔍 ابحث بالاسم أو الهاتف..."
            style={{
              flex: "1 1 200px", padding: "10px 14px", borderRadius: "10px",
              background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
              color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.85rem", outline: "none",
            }}
          />
          <select
            value={roleFilter}
            onChange={e => { setRoleFilter(e.target.value as Role); setPage(0); }}
            style={{ padding: "10px 14px", borderRadius: "10px", background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)", color: "var(--text-primary)", fontFamily: "inherit", cursor: "pointer" }}
          >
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
                <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                  {[
                    { label: "الاسم", key: "full_name" as SortKey },
                    { label: "رقم الهاتف", key: "phone" as SortKey },
                    { label: "الدور", key: "role" as SortKey },
                    { label: "تاريخ الانضمام", key: "created_at" as SortKey },
                    { label: "اللغة", key: null },
                  ].map(({ label, key }) => (
                    <th key={label} onClick={key ? () => toggleSort(key) : undefined}
                      style={{ padding: "12px 16px", textAlign: "start", color: "var(--text-muted)", fontWeight: 600, fontSize: "0.78rem", cursor: key ? "pointer" : "default", userSelect: "none", whiteSpace: "nowrap" }}>
                      {label}{key ? <SortArrow k={key} /> : ""}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {paged.map((user) => (
                  <tr key={user.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                    onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.025)")}
                    onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                  >
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <div style={{
                          width: 32, height: 32, borderRadius: "50%", flexShrink: 0,
                          background: `${ROLE_COLORS[user.role] ?? "#888"}22`,
                          display: "flex", alignItems: "center", justifyContent: "center",
                          fontSize: "0.9rem",
                        }}>
                          {user.role === "admin" ? "🛡️" : user.role === "barber" ? "✂️" : "👤"}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600 }}>{user.full_name ?? "—"}</div>
                          <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", fontFamily: "monospace" }}>{user.id.slice(0, 8)}...</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px", color: "var(--text-secondary)", direction: "ltr" }}>{user.phone ?? "—"}</td>
                    <td style={{ padding: "12px 16px" }}>
                      <span style={{
                        padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem", fontWeight: 700,
                        background: `${ROLE_COLORS[user.role] ?? "#888"}20`,
                        color: ROLE_COLORS[user.role] ?? "#888",
                      }}>{ROLE_LABELS[user.role]}</span>
                    </td>
                    <td style={{ padding: "12px 16px", color: "var(--text-muted)", fontSize: "0.8rem" }}>
                      {new Date(user.created_at).toLocaleDateString("ar-DZ")}
                    </td>
                    <td style={{ padding: "12px 16px", color: "var(--text-muted)", fontSize: "0.8rem" }}>
                      {user.language?.toUpperCase() ?? "AR"}
                    </td>
                  </tr>
                ))}
                {paged.length === 0 && (
                  <tr><td colSpan={5} style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>لا توجد نتائج</td></tr>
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
            <span style={{ padding: "6px 12px", color: "var(--text-muted)", fontSize: "0.85rem" }}>
              {page + 1} / {pageCount}
            </span>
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
