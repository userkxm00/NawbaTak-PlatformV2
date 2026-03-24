import { useTranslation } from "react-i18next";

const socialLinks = [
  { label: "Instagram", icon: "📸", url: "#" },
  { label: "Facebook", icon: "📘", url: "#" },
  { label: "Twitter/X", icon: "🐦", url: "#" },
  { label: "TikTok", icon: "🎵", url: "#" },
];

function AppStoreBadge({ store }: { store: "apple" | "google" }) {
  const { t } = useTranslation();
  const isApple = store === "apple";
  return (
    <a
      href="#"
      style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        background: "rgba(255,255,255,0.06)",
        border: "1px solid rgba(255,255,255,0.12)",
        borderRadius: "10px",
        padding: "9px 16px",
        textDecoration: "none",
        transition: "border-color 0.2s, background 0.2s",
        minWidth: "140px",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = "var(--border-gold)";
        e.currentTarget.style.background = "rgba(201,152,42,0.08)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = "rgba(255,255,255,0.12)";
        e.currentTarget.style.background = "rgba(255,255,255,0.06)";
      }}
    >
      <span style={{ fontSize: "1.4rem" }}>{isApple ? "🍎" : "▶️"}</span>
      <div>
        <div style={{ color: "var(--text-muted)", fontSize: "0.6rem", lineHeight: 1 }}>
          {isApple ? t("footer.downloadOnAppStore") : t("footer.getItOn")}
        </div>
        <div style={{ color: "var(--text-primary)", fontSize: "0.85rem", fontWeight: 700, lineHeight: 1.3 }}>
          {isApple ? t("footer.appStore") : t("footer.googlePlay")}
        </div>
      </div>
    </a>
  );
}

export function Footer() {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === "ar";

  const sections = [
    {
      title: t("footer.product"),
      links: [
        { label: t("footer.features"), id: "features" },
        { label: t("footer.pricing"), id: "pricing" },
        { label: t("footer.howItWorks"), id: "how-it-works" },
      ],
    },
    {
      title: t("footer.company"),
      links: [
        { label: t("footer.about"), id: null },
        { label: t("footer.blog"), id: null },
        { label: t("footer.careers"), id: null },
      ],
    },
    {
      title: t("footer.support"),
      links: [
        { label: t("footer.contact"), id: null },
        { label: t("footer.faq"), id: null },
      ],
    },
    {
      title: t("footer.legal"),
      links: [
        { label: t("footer.privacy"), id: null },
        { label: t("footer.terms"), id: null },
      ],
    },
  ];

  return (
    <footer style={{
      borderTop: "1px solid var(--border-subtle)",
      padding: "64px 24px 32px",
      background: "linear-gradient(180deg, transparent, rgba(201,152,42,0.02))",
    }}>
      <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <div style={{
          display: "grid",
          gridTemplateColumns: "1.5fr repeat(4, auto)",
          gap: "40px",
          marginBottom: "48px",
          flexWrap: "wrap",
        }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
              <div style={{
                width: 32, height: 32,
                background: "linear-gradient(135deg, #F0C060, #C9982A)",
                borderRadius: "8px",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: "0.9rem", fontWeight: 900, color: "#0F0F14",
              }}>ن</div>
              <span style={{
                fontWeight: 800, fontSize: "1.1rem",
                background: "linear-gradient(135deg, #F0C060, #C9982A)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
              }}>NawbaTak</span>
            </div>

            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", maxWidth: "200px", lineHeight: 1.6, marginBottom: "20px" }}>
              {t("footer.tagline")}
            </p>

            <div style={{ display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" }}>
              <AppStoreBadge store="apple" />
              <AppStoreBadge store="google" />
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              {socialLinks.map((s) => (
                <a
                  key={s.label}
                  href={s.url}
                  title={s.label}
                  style={{
                    width: "36px", height: "36px",
                    background: "rgba(255,255,255,0.05)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: "8px",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: "0.9rem", textDecoration: "none",
                    transition: "border-color 0.2s, background 0.2s",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "var(--border-gold)";
                    e.currentTarget.style.background = "rgba(201,152,42,0.1)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "var(--border-subtle)";
                    e.currentTarget.style.background = "rgba(255,255,255,0.05)";
                  }}
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {sections.map((section) => (
            <div key={section.title}>
              <h4 style={{ fontWeight: 700, color: "var(--text-primary)", marginBottom: "16px", fontSize: "0.9rem" }}>
                {section.title}
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {section.links.map((link) => (
                  <button
                    key={link.label}
                    onClick={() => link.id && document.getElementById(link.id)?.scrollIntoView({ behavior: "smooth" })}
                    style={{
                      background: "none", border: "none", cursor: link.id ? "pointer" : "default",
                      color: "var(--text-muted)", fontSize: "0.85rem",
                      textAlign: isRTL ? "right" : "left",
                      padding: 0, transition: "color 0.2s",
                    }}
                    onMouseEnter={(e) => { if (link.id) e.currentTarget.style.color = "var(--gold)"; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = "var(--text-muted)"; }}
                  >
                    {link.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          paddingTop: "24px", borderTop: "1px solid var(--border-subtle)",
          flexWrap: "wrap", gap: "12px",
        }}>
          <p style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
            © 2025 NawbaTak — {t("footer.rights")}
          </p>
          <p style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>
            {t("footer.madeIn")}
          </p>
        </div>
      </div>
    </footer>
  );
}
