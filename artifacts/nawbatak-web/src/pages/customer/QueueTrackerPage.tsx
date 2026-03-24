import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useParams, useLocation } from "wouter";
import { supabase } from "../../lib/supabase";
import type { Database } from "@workspace/types";
import { AppShell } from "../../components/customer/AppShell";

type QueueEntryRow = Database["public"]["Tables"]["queue_entries"]["Row"];
type QueueEntryWithSalon = QueueEntryRow & {
  salons: { name: string; name_ar: string | null } | null;
};

const STATUS_COLORS: Record<string, string> = {
  waiting: "#F0C060",
  in_progress: "#4ade80",
  done: "#a78bfa",
  cancelled: "#f87171",
  no_show: "#9ca3af",
};

const STATUS_ICONS: Record<string, string> = {
  waiting: "⏳",
  in_progress: "✂️",
  done: "✅",
  cancelled: "❌",
  no_show: "🚫",
};

export function QueueTrackerPage() {
  const { entryId } = useParams<{ entryId: string }>();
  const { t, i18n } = useTranslation();
  const [, navigate] = useLocation();
  const [entry, setEntry] = useState<QueueEntryWithSalon | null>(null);
  const [aheadCount, setAheadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  const fetchAheadCount = async (e: QueueEntryRow) => {
    const { count } = await supabase
      .from("queue_entries")
      .select("id", { count: "exact" })
      .eq("salon_id", e.salon_id)
      .eq("queue_date", e.queue_date)
      .eq("status", "waiting")
      .lt("position", e.position);
    setAheadCount(count ?? 0);
  };

  useEffect(() => {
    if (!entryId) return;

    const loadEntry = async () => {
      const { data } = await supabase
        .from("queue_entries")
        .select("*, salons(name, name_ar)")
        .eq("id", entryId)
        .single();
      if (!data) { setLoading(false); return; }
      const typed = data as QueueEntryWithSalon;
      setEntry(typed);
      await fetchAheadCount(typed);
      setLoading(false);

      channelRef.current = supabase
        .channel(`salon_queue:${typed.salon_id}`)
        .on("postgres_changes", {
          event: "UPDATE",
          schema: "public",
          table: "queue_entries",
          filter: `salon_id=eq.${typed.salon_id}`,
        }, async (payload) => {
          const changed = payload.new as QueueEntryRow;
          if (changed.id === typed.id) {
            setEntry((prev) => prev ? { ...prev, ...changed } : prev);
          }
          setEntry((prev) => {
            if (prev && prev.status === "waiting") fetchAheadCount(prev);
            return prev;
          });
        })
        .subscribe();
    };

    loadEntry();

    return () => {
      if (channelRef.current) supabase.removeChannel(channelRef.current);
    };
  }, [entryId]);

  const cancelEntry = async () => {
    if (!entry) return;
    await supabase.from("queue_entries").update({ status: "cancelled" }).eq("id", entry.id);
    navigate("/app/bookings");
  };

  const salonName = i18n.language === "ar" && entry?.salons?.name_ar
    ? entry.salons.name_ar
    : (entry?.salons?.name ?? "");

  if (loading) {
    return (
      <AppShell showBack title="">
        <div style={{ padding: "60px 16px", textAlign: "center" }}>
          <div style={{ width: "80px", height: "80px", margin: "0 auto", borderRadius: "50%", background: "rgba(201,152,42,0.15)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "2rem" }}>✂️</div>
        </div>
      </AppShell>
    );
  }

  if (!entry) {
    return (
      <AppShell showBack title={t("app.queueTracker")}>
        <div style={{ padding: "60px 20px", textAlign: "center" }}>
          <p style={{ color: "var(--text-muted)" }}>{t("app.entryNotFound")}</p>
        </div>
      </AppShell>
    );
  }

  const statusColor = STATUS_COLORS[entry.status] ?? "#F0C060";
  const statusIcon = STATUS_ICONS[entry.status] ?? "⏳";
  const isActive = entry.status === "waiting" || entry.status === "in_progress";
  const total = Math.max(aheadCount + 1, 1);
  const donePct = Math.max(total - aheadCount, 0) / total;

  return (
    <AppShell showBack title={salonName || t("app.queueTracker")}>
      <div style={{ padding: "24px 16px", maxWidth: "480px", margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          style={{ textAlign: "center", marginBottom: "32px" }}
        >
          <div style={{ position: "relative", display: "inline-block", marginBottom: "24px" }}>
            <svg width="160" height="160" viewBox="0 0 160 160">
              <circle cx="80" cy="80" r="68" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="12" />
              <motion.circle
                cx="80" cy="80" r="68"
                fill="none"
                stroke={statusColor}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 68}`}
                transform="rotate(-90 80 80)"
                initial={false}
                animate={{ strokeDashoffset: (2 * Math.PI * 68) * (1 - donePct) }}
                transition={{ duration: 1, ease: "easeOut" }}
                style={{ filter: `drop-shadow(0 0 8px ${statusColor}66)` }}
              />
            </svg>
            <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={entry.status}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 1.2, opacity: 0 }}
                  style={{ fontSize: "2.5rem" }}
                >{statusIcon}</motion.div>
              </AnimatePresence>
              <div style={{ fontWeight: 800, fontSize: "1.3rem", color: statusColor }}>{entry.position}</div>
              <div style={{ color: "var(--text-muted)", fontSize: "0.7rem" }}>{t("app.yourNumber")}</div>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.h2
              key={entry.status}
              initial={{ y: 5, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -5, opacity: 0 }}
              style={{ fontSize: "1.3rem", fontWeight: 800, color: statusColor, marginBottom: "8px" }}
            >
              {t(`app.status_${entry.status}`)}
            </motion.h2>
          </AnimatePresence>
          <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>{salonName}</p>
        </motion.div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "24px" }}>
          <div className="glass-card" style={{ padding: "16px", textAlign: "center" }}>
            <motion.div
              key={aheadCount}
              initial={{ scale: 1.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--gold)" }}
            >{aheadCount}</motion.div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>{t("app.aheadOfYou")}</div>
          </div>
          <div className="glass-card" style={{ padding: "16px", textAlign: "center" }}>
            <motion.div
              key={aheadCount}
              initial={{ scale: 1.2, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              style={{ fontSize: "1.5rem", fontWeight: 800, color: "var(--gold)" }}
            >~{aheadCount * 20}</motion.div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>{t("app.waitMinutes")}</div>
          </div>
        </div>

        {isActive && (
          <div className="glass-card" style={{ padding: "16px", marginBottom: "16px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "#4ade80", animation: "pulse 2s infinite" }} />
              <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", margin: 0 }}>
                {t("app.realtimeTracking")}
              </p>
            </div>
          </div>
        )}

        {entry.status === "in_progress" && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="glass-card"
            style={{ padding: "20px", marginBottom: "16px", borderColor: "#4ade80", background: "rgba(74,222,128,0.08)", textAlign: "center" }}
          >
            <motion.div
              animate={{ rotate: [0, -10, 10, -10, 10, 0] }}
              transition={{ repeat: Infinity, duration: 1.5, repeatDelay: 2 }}
              style={{ fontSize: "2rem", marginBottom: "8px" }}
            >📢</motion.div>
            <p style={{ color: "#4ade80", fontWeight: 700 }}>{t("app.youreBeingCalled")}</p>
          </motion.div>
        )}

        {entry.status === "waiting" && (
          <button
            onClick={cancelEntry}
            style={{
              width: "100%", padding: "14px", borderRadius: "12px", cursor: "pointer",
              background: "rgba(248,113,113,0.1)", border: "1px solid rgba(248,113,113,0.4)",
              color: "#f87171", fontWeight: 600, fontSize: "0.95rem", transition: "all 0.2s",
            }}
          >
            {t("app.cancelQueue")}
          </button>
        )}

        {(entry.status === "done" || entry.status === "cancelled" || entry.status === "no_show") && (
          <button
            onClick={() => navigate("/app")}
            className="gold-btn"
            style={{ width: "100%", padding: "14px", borderRadius: "12px", fontWeight: 700 }}
          >
            {t("app.backHome")}
          </button>
        )}
      </div>
    </AppShell>
  );
}
