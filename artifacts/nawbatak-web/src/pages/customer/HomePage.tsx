import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { supabase } from "../../lib/supabase";
import type { Database } from "@workspace/types";
import { AppShell } from "../../components/customer/AppShell";
import { SalonCardSkeleton } from "../../components/customer/Skeleton";

type SalonRow = Database["public"]["Tables"]["salons"]["Row"];
type Salon = SalonRow & { queueCount: number };
type ViewMode = "list" | "map";

const WILAYAS = ["الجزائر", "وهران", "قسنطينة", "عنابة", "سطيف", "باتنة"];

export function CustomerHomePage() {
  const { t, i18n } = useTranslation();
  const [search, setSearch] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [salons, setSalons] = useState<Salon[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSalons = useCallback(async () => {
    setLoading(true);
    let q = supabase
      .from("salons")
      .select("*")
      .eq("is_active", true)
      .order("rating", { ascending: false })
      .limit(30);
    if (search) q = q.or(`name.ilike.%${search}%,name_ar.ilike.%${search}%,city.ilike.%${search}%`);
    if (wilaya) q = q.eq("wilaya", wilaya);
    const { data } = await q;
    const rows: SalonRow[] = data ?? [];

    if (rows.length === 0) {
      setSalons([]);
      setLoading(false);
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const salonIds = rows.map((s) => s.id);
    const { data: queueData } = await supabase
      .from("queue_entries")
      .select("salon_id")
      .in("salon_id", salonIds)
      .eq("queue_date", today)
      .in("status", ["waiting", "in_progress"]);

    const countMap: Record<string, number> = {};
    for (const entry of queueData ?? []) {
      countMap[entry.salon_id] = (countMap[entry.salon_id] ?? 0) + 1;
    }

    setSalons(rows.map((s) => ({ ...s, queueCount: countMap[s.id] ?? 0 })));
    setLoading(false);
  }, [search, wilaya]);

  useEffect(() => { fetchSalons(); }, [fetchSalons]);

  const getSalonName = (salon: Salon) => {
    if (i18n.language === "ar" && salon.name_ar) return salon.name_ar;
    if (i18n.language === "fr" && salon.name_fr) return salon.name_fr;
    return salon.name;
  };

  return (
    <AppShell>
      <div style={{ padding: "20px 16px" }}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
          <h2 style={{ fontSize: "1.2rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "16px" }}>
            {t("app.discoverSalons")}
          </h2>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <div style={{ display: "flex", background: "rgba(255,255,255,0.06)", borderRadius: "10px", padding: "3px" }}>
              {(["list", "map"] as ViewMode[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setViewMode(mode)}
                  style={{
                    padding: "6px 14px", borderRadius: "7px", cursor: "pointer",
                    border: "none", fontSize: "0.85rem", fontWeight: viewMode === mode ? 700 : 400,
                    background: viewMode === mode ? "rgba(201,152,42,0.2)" : "transparent",
                    color: viewMode === mode ? "var(--gold)" : "var(--text-muted)",
                    transition: "all 0.2s",
                  }}
                >
                  {mode === "list" ? "☰ " + t("app.listView") : "🗺 " + t("app.mapView")}
                </button>
              ))}
            </div>
            {salons.length > 0 && (
              <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
                {salons.length} {t("app.salonsFound")}
              </span>
            )}
          </div>

          <div style={{ display: "flex", gap: "10px", marginBottom: "16px", flexWrap: "wrap" }}>
            <div style={{ position: "relative", flex: 1, minWidth: "200px" }}>
              <span style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", fontSize: "1rem" }}>🔍</span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("app.searchSalons")}
                style={{
                  width: "100%", padding: "12px 12px 12px 38px",
                  background: "rgba(255,255,255,0.06)", border: "1px solid var(--border-subtle)",
                  borderRadius: "10px", color: "var(--text-primary)", fontSize: "0.95rem",
                  outline: "none", boxSizing: "border-box",
                }}
                onFocus={(e) => { e.target.style.borderColor = "var(--border-gold)"; }}
                onBlur={(e) => { e.target.style.borderColor = "var(--border-subtle)"; }}
              />
            </div>
            <select
              value={wilaya}
              onChange={(e) => setWilaya(e.target.value)}
              style={{
                padding: "12px 14px", background: "rgba(255,255,255,0.06)",
                border: "1px solid var(--border-subtle)", borderRadius: "10px",
                color: "var(--text-primary)", fontSize: "0.9rem", outline: "none",
              }}
              onFocus={(e) => { e.target.style.borderColor = "var(--border-gold)"; }}
              onBlur={(e) => { e.target.style.borderColor = "var(--border-subtle)"; }}
            >
              <option value="">{t("app.allWilayas")}</option>
              {WILAYAS.map(w => <option key={w} value={w}>{w}</option>)}
            </select>
          </div>
        </motion.div>

        {viewMode === "map" && (
          <AnimatePresence mode="wait">
            <motion.div
              key="map"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              style={{
                borderRadius: "16px", overflow: "hidden", marginBottom: "16px",
                border: "1px solid var(--border-subtle)",
                height: "400px", position: "relative",
                background: "linear-gradient(135deg, rgba(15,15,20,0.95), rgba(30,25,10,0.9))",
              }}
            >
              <div style={{
                position: "absolute", inset: 0,
                backgroundImage: `
                  repeating-linear-gradient(0deg, transparent, transparent 39px, rgba(201,152,42,0.06) 39px, rgba(201,152,42,0.06) 40px),
                  repeating-linear-gradient(90deg, transparent, transparent 39px, rgba(201,152,42,0.06) 39px, rgba(201,152,42,0.06) 40px)
                `,
              }} />
              <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "16px" }}>
                <div style={{ fontSize: "3rem" }}>🗺️</div>
                <p style={{ color: "var(--text-muted)", fontWeight: 600, textAlign: "center", maxWidth: "280px" }}>
                  {t("app.mapComingSoon")}
                </p>
                {salons.length > 0 && (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", justifyContent: "center", maxWidth: "400px" }}>
                    {salons.slice(0, 6).map((s) => (
                      <Link key={s.id} href={`/app/salon/${s.slug}`} style={{ textDecoration: "none" }}>
                        <div style={{
                          padding: "6px 12px", borderRadius: "20px",
                          background: "rgba(201,152,42,0.15)", border: "1px solid rgba(201,152,42,0.3)",
                          color: "var(--gold)", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer",
                        }}>
                          📍 {getSalonName(s)}
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </AnimatePresence>
        )}

        {viewMode === "list" && loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
            {Array.from({ length: 6 }).map((_, i) => <SalonCardSkeleton key={i} />)}
          </div>
        ) : viewMode === "list" && salons.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <div style={{ fontSize: "3rem", marginBottom: "16px" }}>✂️</div>
            <p style={{ color: "var(--text-muted)" }}>{t("app.noSalons")}</p>
          </div>
        ) : viewMode === "list" ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
            {salons.map((salon, i) => (
              <motion.div
                key={salon.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
              >
                <SalonCard salon={salon} name={getSalonName(salon)} />
              </motion.div>
            ))}
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}

function SalonCard({ salon, name }: { salon: Salon; name: string }) {
  const { t } = useTranslation();
  const stars = Math.round(salon.rating);

  return (
    <Link href={`/app/salon/${salon.slug}`} style={{ textDecoration: "none" }}>
      <div
        className="glass-card"
        style={{ overflow: "hidden", borderRadius: "16px", cursor: "pointer", transition: "transform 0.2s" }}
        onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-2px)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.transform = "none"; }}
      >
        <div style={{ position: "relative", height: "160px" }}>
          {salon.cover_image ? (
            <img src={salon.cover_image} alt={name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <div style={{
              width: "100%", height: "100%",
              background: "linear-gradient(135deg, rgba(201,152,42,0.15), rgba(15,15,20,0.8))",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: "3rem",
            }}>✂️</div>
          )}
          <div style={{
            position: "absolute", top: "10px", right: "10px",
            background: "rgba(0,0,0,0.75)", backdropFilter: "blur(8px)",
            borderRadius: "20px", padding: "4px 10px",
            display: "flex", alignItems: "center", gap: "4px",
          }}>
            <span style={{ color: "var(--gold)", fontSize: "0.75rem" }}>★</span>
            <span style={{ color: "white", fontSize: "0.75rem", fontWeight: 600 }}>{salon.rating.toFixed(1)}</span>
          </div>
          {salon.queueCount > 0 && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              style={{
                position: "absolute", top: "10px", left: "10px",
                background: "rgba(240,192,96,0.15)", backdropFilter: "blur(8px)",
                border: "1px solid rgba(240,192,96,0.5)",
                borderRadius: "20px", padding: "4px 10px",
                display: "flex", alignItems: "center", gap: "4px",
              }}
            >
              <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#F0C060", animation: "pulse 2s infinite" }} />
              <span style={{ color: "#F0C060", fontSize: "0.72rem", fontWeight: 700 }}>
                {salon.queueCount} {t("app.inQueue")}
              </span>
            </motion.div>
          )}
        </div>
        <div style={{ padding: "14px 16px" }}>
          <h3 style={{ fontWeight: 700, color: "var(--text-primary)", fontSize: "1rem", marginBottom: "4px" }}>
            {name}
          </h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: "10px" }}>
            📍 {salon.city ?? salon.wilaya ?? t("app.locationUnknown")}
          </p>
          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
            <div style={{ display: "flex", gap: "1px" }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} style={{ color: i < stars ? "var(--gold)" : "rgba(255,255,255,0.2)", fontSize: "0.7rem" }}>★</span>
              ))}
            </div>
            <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>({salon.total_reviews})</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
