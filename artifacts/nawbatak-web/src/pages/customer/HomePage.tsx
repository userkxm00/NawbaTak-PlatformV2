import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Link } from "wouter";
import { supabase } from "../../lib/supabase";
import type { Database } from "@workspace/types";
import { AppShell } from "../../components/customer/AppShell";
import { SalonCardSkeleton } from "../../components/customer/Skeleton";

type SalonRow = Database["public"]["Tables"]["salons"]["Row"];
type Salon = SalonRow & { queueCount: number };

const WILAYAS = ["الجزائر", "وهران", "قسنطينة", "عنابة", "سطيف", "باتنة"];

export function CustomerHomePage() {
  const { t, i18n } = useTranslation();
  const [search, setSearch] = useState("");
  const [wilaya, setWilaya] = useState("");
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

        {loading ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
            {Array.from({ length: 6 }).map((_, i) => <SalonCardSkeleton key={i} />)}
          </div>
        ) : salons.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 20px" }}>
            <div style={{ fontSize: "3rem", marginBottom: "16px" }}>✂️</div>
            <p style={{ color: "var(--text-muted)" }}>{t("app.noSalons")}</p>
          </div>
        ) : (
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
        )}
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
