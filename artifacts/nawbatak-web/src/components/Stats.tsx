import { useTranslation } from "react-i18next";
import { motion, useInView } from "framer-motion";
import { useRef, useEffect, useState } from "react";

function useCountUp(target: number, duration: number, active: boolean) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) return;
    const start = performance.now();
    const frame = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setCount(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }, [target, duration, active]);
  return count;
}

function StatItem({ num, label, suffix = "" }: { num: number; label: string; suffix?: string; active: boolean }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const count = useCountUp(num, 2000, inView);
  return (
    <div ref={ref} style={{ textAlign: "center" }}>
      <div style={{
        fontSize: "clamp(2rem, 5vw, 3.5rem)", fontWeight: 900,
        background: "linear-gradient(135deg, #F0C060 0%, #C9982A 60%, #EAEAEA 100%)",
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
        lineHeight: 1.1,
      }}>
        {count.toLocaleString()}{suffix}
      </div>
      <div style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "8px" }}>{label}</div>
    </div>
  );
}

export function Stats() {
  const { t } = useTranslation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-100px" });

  return (
    <section
      ref={ref}
      style={{
        padding: "80px 24px",
        borderTop: "1px solid var(--border-subtle)",
        borderBottom: "1px solid var(--border-subtle)",
      }}
    >
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "48px",
        }}>
          <StatItem num={1000} label={t("stats.salonsLabel")} suffix="+" active={inView} />
          <StatItem num={50000} label={t("stats.bookingsLabel")} suffix="+" active={inView} />
          <StatItem num={120000} label={t("stats.customersLabel")} suffix="+" active={inView} />
          <div style={{ textAlign: "center" }}>
            <div style={{
              fontSize: "clamp(2rem, 5vw, 3.5rem)", fontWeight: 900,
              background: "linear-gradient(135deg, #F0C060 0%, #C9982A 60%, #EAEAEA 100%)",
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
              lineHeight: 1.1,
            }}>
              4.9 ⭐
            </div>
            <div style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "8px" }}>
              {t("stats.ratingLabel")}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
