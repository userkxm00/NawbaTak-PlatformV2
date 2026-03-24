import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useLocation, useParams } from "wouter";
import { supabase } from "../../lib/supabase";
import type { Database } from "@workspace/types";
import { AppShell } from "../../components/customer/AppShell";
import { Skeleton } from "../../components/customer/Skeleton";

type Salon = Database["public"]["Tables"]["salons"]["Row"];
type Service = Database["public"]["Tables"]["services"]["Row"];
type Barber = Database["public"]["Tables"]["barbers"]["Row"];
type Review = Database["public"]["Tables"]["reviews"]["Row"];

export function SalonPage() {
  const { slug } = useParams<{ slug: string }>();
  const { t, i18n } = useTranslation();
  const [, navigate] = useLocation();
  const [salon, setSalon] = useState<Salon | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [queueCount, setQueueCount] = useState(0);
  const [photoIdx, setPhotoIdx] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    const load = async () => {
      setLoading(true);

      const { data: s } = await supabase.from("salons").select("*").eq("slug", slug).single();
      if (!s) { setLoading(false); return; }
      setSalon(s);

      const [sRes, bRes, rRes] = await Promise.all([
        supabase.from("services").select("*").eq("salon_id", s.id).eq("is_active", true),
        supabase.from("barbers").select("*").eq("salon_id", s.id).eq("is_active", true),
        supabase.from("reviews").select("*").eq("salon_id", s.id).order("created_at", { ascending: false }).limit(10),
      ]);
      setServices(sRes.data ?? []);
      setBarbers(bRes.data ?? []);
      setReviews(rRes.data ?? []);

      const today = new Date().toISOString().slice(0, 10);
      const { count } = await supabase
        .from("queue_entries")
        .select("id", { count: "exact" })
        .eq("salon_id", s.id)
        .eq("queue_date", today)
        .in("status", ["waiting", "in_progress"]);
      setQueueCount(count ?? 0);
      setLoading(false);
    };
    load();
  }, [slug]);

  const getSalonName = (s: Salon) => {
    if (i18n.language === "ar" && s.name_ar) return s.name_ar;
    if (i18n.language === "fr" && s.name_fr) return s.name_fr;
    return s.name;
  };

  const getServiceName = (service: Service) => {
    if (i18n.language === "fr" && service.name_fr) return service.name_fr;
    if (i18n.language === "en" && service.name_en) return service.name_en;
    return service.name_ar;
  };

  const photos: string[] = salon?.photos ?? (salon?.cover_image ? [salon.cover_image] : []);

  if (loading) {
    return (
      <AppShell showBack>
        <div style={{ padding: "0" }}>
          <Skeleton height="250px" borderRadius="0" />
          <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: "12px" }}>
            <Skeleton height="28px" width="60%" />
            <Skeleton height="18px" width="40%" />
            <Skeleton height="80px" />
          </div>
        </div>
      </AppShell>
    );
  }

  if (!salon) {
    return (
      <AppShell showBack>
        <div style={{ padding: "60px 20px", textAlign: "center" }}>
          <p style={{ color: "var(--text-muted)" }}>Salon not found</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell showBack>
      <div style={{ paddingBottom: "100px" }}>
        {photos.length > 0 ? (
          <div style={{ position: "relative", height: "250px", overflow: "hidden" }}>
            <AnimatePresence mode="wait">
              <motion.img
                key={photoIdx}
                src={photos[photoIdx]}
                alt={getSalonName(salon)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }}
              />
            </AnimatePresence>
            {photos.length > 1 && (
              <>
                <button onClick={() => setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)}
                  style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", background: "rgba(0,0,0,0.5)", border: "none", cursor: "pointer", color: "white", borderRadius: "50%", width: "36px", height: "36px", fontSize: "1rem", zIndex: 1 }}>‹</button>
                <button onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
                  style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", background: "rgba(0,0,0,0.5)", border: "none", cursor: "pointer", color: "white", borderRadius: "50%", width: "36px", height: "36px", fontSize: "1rem", zIndex: 1 }}>›</button>
                <div style={{ position: "absolute", bottom: "10px", left: "50%", transform: "translateX(-50%)", display: "flex", gap: "6px", zIndex: 1 }}>
                  {photos.map((_, i) => (
                    <div key={i} onClick={() => setPhotoIdx(i)} style={{ width: i === photoIdx ? "20px" : "8px", height: "8px", borderRadius: "4px", background: i === photoIdx ? "var(--gold)" : "rgba(255,255,255,0.5)", cursor: "pointer", transition: "all 0.3s" }} />
                  ))}
                </div>
              </>
            )}
          </div>
        ) : (
          <div style={{ height: "200px", background: "linear-gradient(135deg, rgba(201,152,42,0.15), rgba(15,15,20,0.8))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "4rem" }}>✂️</div>
        )}

        <div style={{ padding: "20px 16px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px" }}>
            <div>
              <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>
                {getSalonName(salon)}
              </h1>
              <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
                📍 {salon.address ?? salon.city ?? salon.wilaya}
              </p>
            </div>
            <div style={{
              background: queueCount > 0 ? "rgba(201,152,42,0.15)" : "rgba(74,222,128,0.1)",
              border: `1px solid ${queueCount > 0 ? "var(--border-gold)" : "rgba(74,222,128,0.4)"}`,
              borderRadius: "20px", padding: "6px 12px", textAlign: "center",
            }}>
              <div style={{ fontSize: "1rem", fontWeight: 800, color: queueCount > 0 ? "var(--gold)" : "#4ade80" }}>{queueCount}</div>
              <div style={{ fontSize: "0.6rem", color: "var(--text-muted)" }}>{t("app.inQueue")}</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "16px" }}>
            <div style={{ display: "flex", gap: "2px" }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} style={{ color: i < Math.round(salon.rating) ? "var(--gold)" : "rgba(255,255,255,0.2)", fontSize: "0.9rem" }}>★</span>
              ))}
            </div>
            <span style={{ color: "var(--gold)", fontWeight: 700 }}>{salon.rating.toFixed(1)}</span>
            <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>({salon.total_reviews} {t("app.reviews")})</span>
          </div>

          {salon.description && (
            <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", lineHeight: 1.7, marginBottom: "24px" }}>
              {salon.description}
            </p>
          )}

          {services.length > 0 && (
            <section style={{ marginBottom: "24px" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "12px" }}>
                {t("app.services")}
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {services.map((svc) => (
                  <div key={svc.id} className="glass-card" style={{ padding: "14px 16px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontWeight: 600, color: "var(--text-primary)", fontSize: "0.95rem" }}>{getServiceName(svc)}</div>
                      <div style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>⏱ {svc.duration_minutes} {t("app.min")}</div>
                    </div>
                    <div style={{
                      fontWeight: 800, fontSize: "1rem",
                      background: "linear-gradient(135deg, #F0C060, #C9982A)",
                      WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
                    }}>{svc.price} {t("app.dzd")}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {barbers.length > 0 && (
            <section style={{ marginBottom: "24px" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "12px" }}>
                {t("app.ourBarbers")}
              </h2>
              <div style={{ display: "flex", gap: "12px", overflowX: "auto", paddingBottom: "8px" }}>
                {barbers.map((barber) => (
                  <div key={barber.id} style={{ textAlign: "center", flexShrink: 0, width: "80px" }}>
                    <div style={{ width: "64px", height: "64px", borderRadius: "50%", overflow: "hidden", margin: "0 auto 8px", border: "2px solid var(--border-gold)" }}>
                      {barber.photo_url ? (
                        <img src={barber.photo_url} alt={barber.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg, #F0C060, #C9982A)", display: "flex", alignItems: "center", justifyContent: "center", color: "#0F0F14", fontWeight: 700 }}>{barber.name.charAt(0)}</div>
                      )}
                    </div>
                    <div style={{ color: "var(--text-secondary)", fontSize: "0.75rem", fontWeight: 600 }}>
                      {i18n.language === "ar" && barber.name_ar ? barber.name_ar : barber.name}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {reviews.length > 0 && (
            <section style={{ marginBottom: "24px" }}>
              <h2 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "12px" }}>
                {t("app.customerReviews")}
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {reviews.slice(0, 5).map((rev) => (
                  <div key={rev.id} className="glass-card" style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
                      <div style={{ display: "flex", gap: "2px" }}>
                        {Array.from({ length: 5 }).map((_, i) => (
                          <span key={i} style={{ color: i < rev.rating ? "var(--gold)" : "rgba(255,255,255,0.2)", fontSize: "0.8rem" }}>★</span>
                        ))}
                      </div>
                      <span style={{ color: "var(--text-muted)", fontSize: "0.75rem" }}>
                        {new Date(rev.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    {rev.comment && <p style={{ color: "var(--text-secondary)", fontSize: "0.85rem", lineHeight: 1.6 }}>{rev.comment}</p>}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <div style={{
        position: "fixed", bottom: "72px", left: 0, right: 0, padding: "12px 16px",
        background: "rgba(15,15,20,0.95)", backdropFilter: "blur(20px)",
        borderTop: "1px solid var(--border-subtle)",
      }}>
        <button
          onClick={() => navigate(`/app/book/${salon.id}`)}
          className="gold-btn"
          style={{ width: "100%", padding: "16px", fontSize: "1.05rem", fontWeight: 700, borderRadius: "12px" }}
        >
          ✂ {t("app.bookNow")}
        </button>
      </div>
    </AppShell>
  );
}
