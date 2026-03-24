import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useDashboard } from "../../contexts/DashboardContext";
import { DashboardShell } from "../../components/dashboard/DashboardShell";
import type { Database } from "@workspace/types";

type Review = Database["public"]["Tables"]["reviews"]["Row"] & {
  profiles?: { full_name: string | null } | null;
};

function Stars({ rating }: { rating: number }) {
  return (
    <div style={{ display: "flex", gap: "2px" }}>
      {Array.from({ length: 5 }, (_, i) => (
        <span key={i} style={{ color: i < rating ? "#F0C060" : "rgba(255,255,255,0.15)", fontSize: "1rem" }}>★</span>
      ))}
    </div>
  );
}

export function ReviewsPage() {
  const { salonId } = useDashboard();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [replying, setReplying] = useState<string | null>(null);
  const [openReply, setOpenReply] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    if (!salonId) { setLoading(false); return; }
    const { data } = await supabase
      .from("reviews")
      .select("*, profiles!reviews_customer_id_fkey(full_name)")
      .eq("salon_id", salonId)
      .order("created_at", { ascending: false });
    setReviews((data as Review[]) ?? []);
    setLoading(false);
  }, [salonId]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  const submitReply = async (reviewId: string) => {
    const text = replyText[reviewId]?.trim();
    if (!text) return;
    setReplying(reviewId);
    await supabase.from("reviews").update({ barber_reply: text }).eq("id", reviewId);
    setReplying(null);
    setOpenReply(null);
    setReplyText(prev => ({ ...prev, [reviewId]: "" }));
    await fetchReviews();
  };

  const avgRating = reviews.length > 0
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : "—";

  return (
    <DashboardShell>
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h1 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text-primary)", marginBottom: "4px" }}>⭐ التقييمات</h1>
              <p style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>{reviews.length} تقييم</p>
            </div>
            <div className="glass-card" style={{ padding: "12px 20px", textAlign: "center" }}>
              <div style={{ fontSize: "1.8rem", fontWeight: 800, color: "var(--gold)" }}>{avgRating}</div>
              <div style={{ display: "flex", justifyContent: "center" }}>
                {avgRating !== "—" && <Stars rating={Math.round(Number(avgRating))} />}
              </div>
              <div style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginTop: "2px" }}>المتوسط</div>
            </div>
          </div>
        </motion.div>

        {loading ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {[1, 2, 3].map(i => <div key={i} className="glass-card" style={{ height: "100px", animation: "pulse 1.5s infinite" }} />)}
          </div>
        ) : reviews.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
            <div style={{ fontSize: "3rem", marginBottom: "12px" }}>⭐</div>
            <p>لا توجد تقييمات بعد</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {reviews.map((review, i) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="glass-card"
                style={{ padding: "18px 20px" }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                  <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                    <div style={{
                      width: 36, height: 36, borderRadius: "50%",
                      background: "linear-gradient(135deg, rgba(201,152,42,0.3), rgba(201,152,42,0.1))",
                      display: "flex", alignItems: "center", justifyContent: "center",
                      fontWeight: 700, color: "var(--gold)", fontSize: "0.9rem",
                    }}>
                      {((review.profiles as { full_name: string | null } | null)?.full_name ?? "Z")[0].toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                        {(review.profiles as { full_name: string | null } | null)?.full_name ?? "زبون"}
                      </div>
                      <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>
                        {new Date(review.created_at).toLocaleDateString("ar-DZ", { year: "numeric", month: "short", day: "numeric" })}
                      </div>
                    </div>
                  </div>
                  <Stars rating={review.rating} />
                </div>

                {review.comment && (
                  <p style={{ fontSize: "0.87rem", color: "var(--text-secondary)", marginBottom: "12px", lineHeight: 1.7 }}>
                    {review.comment}
                  </p>
                )}

                {review.barber_reply ? (
                  <div style={{
                    background: "rgba(201,152,42,0.06)", border: "1px solid rgba(201,152,42,0.15)",
                    borderRadius: "10px", padding: "10px 14px",
                  }}>
                    <div style={{ fontSize: "0.72rem", color: "var(--gold)", fontWeight: 700, marginBottom: "4px" }}>💬 ردك</div>
                    <p style={{ fontSize: "0.84rem", color: "var(--text-secondary)", lineHeight: 1.6 }}>{review.barber_reply}</p>
                    <button
                      onClick={() => { setOpenReply(review.id); setReplyText(prev => ({ ...prev, [review.id]: review.barber_reply ?? "" })); }}
                      style={{ marginTop: "6px", background: "none", border: "none", color: "var(--gold)", fontSize: "0.72rem", cursor: "pointer", fontFamily: "inherit" }}
                    >
                      تعديل الرد
                    </button>
                  </div>
                ) : openReply !== review.id ? (
                  <button
                    onClick={() => setOpenReply(review.id)}
                    style={{
                      padding: "6px 14px", borderRadius: "8px", cursor: "pointer",
                      background: "rgba(201,152,42,0.08)", border: "1px solid rgba(201,152,42,0.2)",
                      color: "var(--gold)", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600,
                    }}
                  >
                    💬 الرد على التقييم
                  </button>
                ) : null}

                {openReply === review.id && (
                  <div style={{ marginTop: "10px" }}>
                    <textarea
                      value={replyText[review.id] ?? ""}
                      onChange={e => setReplyText(prev => ({ ...prev, [review.id]: e.target.value }))}
                      placeholder="اكتب ردك هنا..."
                      rows={3}
                      style={{
                        width: "100%", padding: "10px 12px", borderRadius: "10px",
                        background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                        color: "var(--text-primary)", fontFamily: "inherit", fontSize: "0.85rem",
                        resize: "vertical", outline: "none",
                      }}
                    />
                    <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                      <button
                        onClick={() => submitReply(review.id)}
                        disabled={replying === review.id || !replyText[review.id]?.trim()}
                        style={{
                          padding: "7px 16px", borderRadius: "8px", cursor: "pointer",
                          background: "linear-gradient(135deg, var(--gold-light), var(--gold))",
                          border: "none", color: "#1A1A24", fontWeight: 700, fontFamily: "inherit", fontSize: "0.82rem",
                          opacity: replying === review.id ? 0.6 : 1,
                        }}
                      >
                        {replying === review.id ? "⏳" : "إرسال الرد"}
                      </button>
                      <button
                        onClick={() => setOpenReply(null)}
                        style={{
                          padding: "7px 14px", borderRadius: "8px", cursor: "pointer",
                          background: "rgba(255,255,255,0.05)", border: "1px solid var(--border-subtle)",
                          color: "var(--text-muted)", fontFamily: "inherit", fontSize: "0.82rem",
                        }}
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
