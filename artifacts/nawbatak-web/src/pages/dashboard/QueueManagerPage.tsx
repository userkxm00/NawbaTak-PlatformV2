import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";
import type { Database } from "@workspace/types";

type QueueEntry = Database["public"]["Tables"]["queue_entries"]["Row"];
type QueueStatus = Database["public"]["Enums"]["queue_status"];

const STATUS_LABEL: Record<QueueStatus, string> = {
  waiting: "ينتظر",
  in_progress: "جارٍ الآن",
  done: "مكتمل",
  cancelled: "ملغي",
  no_show: "لم يحضر",
};
const STATUS_COLOR: Record<QueueStatus, string> = {
  waiting: "#F0C060",
  in_progress: "#4ade80",
  done: "#a78bfa",
  cancelled: "#f87171",
  no_show: "#9ca3af",
};

function formatWait(joinedAt: string) {
  const diff = Math.floor((Date.now() - new Date(joinedAt).getTime()) / 60000);
  if (diff < 1) return "الآن";
  return `منذ ${diff} دقيقة`;
}

export function QueueManagerPage() {
  const { salonId } = useDashboard();
  const [queue, setQueue] = useState<QueueEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [tab, setTab] = useState<"active" | "history">("active");

  const fetchQueue = useCallback(async () => {
    if (!salonId) { setLoading(false); return; }
    const today = new Date().toISOString().split("T")[0];
    const { data } = await supabase
      .from("queue_entries")
      .select("*")
      .eq("salon_id", salonId)
      .eq("queue_date", today)
      .order("position", { ascending: true });
    setQueue(data ?? []);
    setLoading(false);
  }, [salonId]);

  useEffect(() => {
    fetchQueue();
    if (!salonId) return;
    const channel = supabase
      .channel(`queue-manager:${salonId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "queue_entries", filter: `salon_id=eq.${salonId}` }, fetchQueue)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [salonId, fetchQueue]);

  const callNext = async () => {
    if (!salonId) return;
    const active = queue.filter(e => e.status === "waiting" || e.status === "in_progress").sort((a, b) => a.position - b.position);
    const current = active[0];
    if (!current) return;
    setActionLoading("next");

    await supabase.rpc("advance_queue", { p_salon_id: salonId, p_current_id: current.id });

    const remaining = active.slice(1);
    const toNotify = remaining.slice(0, 2).filter(Boolean);
    if (toNotify.length > 0) {
      try {
        await supabase.functions.invoke("send-whatsapp", {
          body: { entries: toNotify.map(e => ({ id: e.id, phone: e.customer_phone, name: e.customer_name })) },
        });
      } catch { }
    }

    setActionLoading(null);
    await fetchQueue();
  };

  const updateStatus = async (id: string, status: QueueStatus) => {
    setActionLoading(id);

    // Loyalty Points Logic
    if (status === "done") {
      const { data: entry } = await supabase
        .from("queue_entries")
        .select("salon_id, customer_id")
        .eq("id", id)
        .single();

      if (entry?.customer_id) {
        const { data: salon } = await supabase
          .from("salons")
          .select("loyalty_enabled, points_per_service")
          .eq("id", entry.salon_id)
          .single();

        if (salon?.loyalty_enabled) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("loyalty_points")
            .eq("id", entry.customer_id)
            .single();

          const newPoints = (profile?.loyalty_points || 0) + (salon.points_per_service || 1);
          await supabase.from("profiles").update({ loyalty_points: newPoints }).eq("id", entry.customer_id);
        }
      }
    }

    await supabase.from("queue_entries").update({
      status,
      ...(status === "done" ? { completed_at: new Date().toISOString() } : {}),
    }).eq("id", id);
    setActionLoading(null);
    await fetchQueue();
  };

  const activeQueue = queue.filter(e => e.status === "waiting" || e.status === "in_progress").sort((a, b) => a.position - b.position);
  const historyQueue = queue.filter(e => e.status === "done" || e.status === "no_show" || e.status === "cancelled");

  return (
    <DashboardShell>
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>
                👥 إدارة الطابور
              </h1>
              <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
                {activeQueue.length} عميل في الانتظار
              </p>
            </div>
            {activeQueue.length > 0 && (
              <button
                onClick={callNext}
                disabled={actionLoading === "next"}
                style={{
                  padding: "10px 20px", borderRadius: "12px", cursor: "pointer",
                  background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
                  border: "none", color: "#1A1A24", fontWeight: 700, fontSize: "0.9rem",
                  fontFamily: "inherit", opacity: actionLoading === "next" ? 0.6 : 1,
                }}
              >
                {actionLoading === "next" ? "⏳" : "✓"} استدعاء التالي
              </button>
            )}
          </div>
        </motion.div>

        <div style={{ display: "flex", gap: "4px", marginBottom: "20px", background: "rgba(255,255,255,0.04)", borderRadius: "10px", padding: "4px" }}>
          {([["active", "الطابور المباشر"], ["history", "السجل"]] as const).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              style={{
                flex: 1, padding: "8px", borderRadius: "8px", cursor: "pointer",
                border: "none", fontFamily: "inherit", fontSize: "0.85rem",
                fontWeight: tab === key ? 700 : 400,
                background: tab === key ? "rgba(201,152,42,0.15)" : "transparent",
                color: tab === key ? "var(--gold)" : "var(--text-muted)",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[1, 2, 3].map(i => (
              <div key={i} className="glass-card" style={{ height: "80px", background: "rgba(255,255,255,0.03)", animation: "pulse 1.5s ease-in-out infinite" }} />
            ))}
          </div>
        ) : tab === "active" ? (
          <AnimatePresence>
            {activeQueue.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}
              >
                <div style={{ fontSize: "3rem", marginBottom: "12px" }}>✅</div>
                <p>الطابور فارغ الآن</p>
              </motion.div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {activeQueue.map((entry, i) => (
                  <motion.div
                    key={entry.id}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: i * 0.05 }}
                    style={{
                      padding: "16px 20px", borderRadius: "14px",
                      background: i === 0 ? "rgba(201,152,42,0.08)" : "rgba(26,26,36,0.8)",
                      border: `1px solid ${i === 0 ? "rgba(201,152,42,0.35)" : "var(--border-subtle)"}`,
                      display: "flex", alignItems: "center", gap: "16px",
                    }}
                  >
                    <div style={{
                      width: 40, height: 40, borderRadius: "50%", flexShrink: 0,
                      background: i === 0 ? "linear-gradient(135deg, var(--gold-light), var(--gold))" : "rgba(255,255,255,0.07)",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 800, fontSize: "1rem",
                      color: i === 0 ? "#1A1A24" : "var(--text-muted)",
                    }}>
                      {entry.position}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: "0.95rem", color: i === 0 ? "var(--gold)" : "var(--text-primary)" }}>
                        {entry.customer_name ?? "زبون"}
                        {i === 0 && <span style={{ marginInlineStart: "8px", fontSize: "0.7rem", color: "#4ade80", background: "rgba(74,222,128,0.1)", padding: "1px 6px", borderRadius: "10px" }}>الحالي</span>}
                      </div>
                      <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", display: "flex", gap: "12px", marginTop: "2px" }}>
                        <span>📱 {entry.customer_phone ?? "—"}</span>
                        <span>⏱ {formatWait(entry.joined_at)}</span>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
                      <button
                        onClick={() => updateStatus(entry.id, "done")}
                        disabled={actionLoading === entry.id}
                        style={{
                          padding: "6px 12px", borderRadius: "8px", cursor: "pointer",
                          background: "rgba(29,158,117,0.15)", border: "1px solid rgba(29,158,117,0.3)",
                          color: "#4ade80", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600,
                        }}
                      >
                        اكتمل ✓
                      </button>
                      <button
                        onClick={() => updateStatus(entry.id, "no_show")}
                        disabled={actionLoading === entry.id}
                        style={{
                          padding: "6px 12px", borderRadius: "8px", cursor: "pointer",
                          background: "rgba(156,163,175,0.1)", border: "1px solid rgba(156,163,175,0.2)",
                          color: "#9ca3af", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600,
                        }}
                      >
                        لا يوجد
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {historyQueue.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px 0", color: "var(--text-muted)", fontSize: "0.85rem" }}>
                لا يوجد سجل لهذا اليوم
              </div>
            ) : historyQueue.map((entry) => (
              <div key={entry.id} style={{
                padding: "12px 16px", borderRadius: "12px",
                background: "rgba(255,255,255,0.02)", border: "1px solid var(--border-subtle)",
                display: "flex", justifyContent: "space-between", alignItems: "center",
              }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{entry.customer_name ?? "زبون"}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>{entry.customer_phone}</div>
                </div>
                <div style={{
                  padding: "3px 10px", borderRadius: "20px", fontSize: "0.75rem",
                  background: `${STATUS_COLOR[entry.status]}22`, color: STATUS_COLOR[entry.status],
                }}>
                  {STATUS_LABEL[entry.status]}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
