import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { LoadingScreen } from "./components/LoadingScreen";
import { Navbar } from "./components/Navbar";
import { Hero } from "./components/Hero";
import { HowItWorks } from "./components/HowItWorks";
import { Features } from "./components/Features";
import { Pricing } from "./components/Pricing";
import { Testimonials } from "./components/Testimonials";
import { Stats } from "./components/Stats";
import { CTA } from "./components/CTA";
import { Footer } from "./components/Footer";
import { BottomNav } from "./components/BottomNav";

function useIsMobile() {
  const [mobile, setMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handler = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return mobile;
}

function App() {
  const [loaded, setLoaded] = useState(false);
  const { i18n } = useTranslation();
  const isMobile = useIsMobile();

  useEffect(() => {
    const lang = i18n.language;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
    document.title = lang === "ar"
      ? "نوبتك — منصة إدارة الحلاقة الذكية في الجزائر"
      : lang === "fr"
      ? "NawbaTak — Plateforme intelligente de salon en Algérie"
      : "NawbaTak — Smart Barbershop Management in Algeria";
  }, [i18n.language]);

  return (
    <>
      <div className="grain-overlay" />
      {!loaded && <LoadingScreen onComplete={() => setLoaded(true)} />}
      <div style={{ opacity: loaded ? 1 : 0, transition: "opacity 0.4s ease" }}>
        <Navbar />
        <main>
          <Hero />
          <HowItWorks />
          <Features />
          <Stats />
          <Pricing />
          <Testimonials />
          <CTA />
        </main>
        <Footer />
        {isMobile && <BottomNav />}
      </div>
    </>
  );
}

export default App;
