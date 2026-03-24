import { useTranslation } from "react-i18next";
import { useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface Stat {
  target: number;
  suffix: string;
  labelKey: string;
}

const stats: Stat[] = [
  { target: 1000, suffix: "+", labelKey: "stats.salonsLabel" },
  { target: 50000, suffix: "+", labelKey: "stats.bookingsLabel" },
  { target: 120000, suffix: "+", labelKey: "stats.customersLabel" },
];

function CounterItem({ target, suffix, label }: { target: number; suffix: string; label: string }) {
  const numRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = numRef.current;
    if (!el) return;

    const obj = { value: 0 };

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top 85%",
      once: true,
      onEnter: () => {
        gsap.to(obj, {
          value: target,
          duration: 2,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = Math.round(obj.value).toLocaleString() + suffix;
          },
        });
      },
    });

    el.textContent = "0" + suffix;

    return () => trigger.kill();
  }, [target, suffix]);

  return (
    <div style={{ textAlign: "center" }}>
      <div
        ref={numRef}
        style={{
          fontSize: "clamp(2rem, 5vw, 3.5rem)",
          fontWeight: 900,
          background: "linear-gradient(135deg, #F0C060 0%, #C9982A 60%, #EAEAEA 100%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          backgroundClip: "text",
          lineHeight: 1.1,
        }}
      >
        0{suffix}
      </div>
      <div style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginTop: "8px" }}>{label}</div>
    </div>
  );
}

export function Stats() {
  const { t } = useTranslation();
  const ratingRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ratingRef.current;
    if (!el) return;

    const obj = { value: 0 };

    const trigger = ScrollTrigger.create({
      trigger: el,
      start: "top 85%",
      once: true,
      onEnter: () => {
        gsap.to(obj, {
          value: 4.9,
          duration: 2,
          ease: "power2.out",
          onUpdate: () => {
            el.textContent = obj.value.toFixed(1) + " ⭐";
          },
        });
      },
    });

    el.textContent = "0.0 ⭐";

    return () => trigger.kill();
  }, []);

  return (
    <section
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
          {stats.map((s) => (
            <CounterItem key={s.labelKey} target={s.target} suffix={s.suffix} label={t(s.labelKey)} />
          ))}
          <div style={{ textAlign: "center" }}>
            <div
              ref={ratingRef}
              style={{
                fontSize: "clamp(2rem, 5vw, 3.5rem)",
                fontWeight: 900,
                background: "linear-gradient(135deg, #F0C060 0%, #C9982A 60%, #EAEAEA 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                lineHeight: 1.1,
              }}
            >
              0.0 ⭐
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
