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
import { LoginPage } from "./pages/Login";
import { MobileLangSwitcher } from "./components/MobileLangSwitcher";

type Page = "home" | "login";

export const navigate = (page: Page) => {
  window.dispatchEvent(new CustomEvent("nawbatak:navigate", { detail: page }));
};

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
  const [page, setPage] = useState<Page>("home");
  const { i18n } = useTranslation();
  const isMobile = useIsMobile();

  useEffect(() => {
    const handler = (e: Event) => {
      setPage((e as CustomEvent<Page>).detail);
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    window.addEventListener("nawbatak:navigate", handler);
    return () => window.removeEventListener("nawbatak:navigate", handler);
  }, []);

  useEffect(() => {
    const lang = i18n.language;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    document.documentElement.lang = lang;
    document.title =
      lang === "ar"
        ? "نوبتك — منصة إدارة الحلاقة الذكية في الجزائر"
        : lang === "fr"
        ? "NawbaTak — Plateforme intelligente de salon en Algérie"
        : "NawbaTak — Smart Barbershop Management in Algeria";
  }, [i18n.language]);

  return (
    <>
      <div className="grain-overlay" />
      <LoadingScreen onComplete={() => setLoaded(true)} />
      <div style={{ opacity: loaded ? 1 : 0, transition: "opacity 0.4s ease" }}>
        {page === "login" ? (
          <LoginPage onBack={() => setPage("home")} />
        ) : (
          <>
            <Navbar onLoginClick={() => setPage("login")} />
            <main>
              <Hero onLoginClick={() => setPage("login")} />
              <HowItWorks />
              <Features />
              <Stats />
              <Pricing onLoginClick={() => setPage("login")} />
              <Testimonials />
              <CTA />
            </main>
            <Footer />
            {isMobile && <BottomNav onLoginClick={() => setPage("login")} />}
            {isMobile && <MobileLangSwitcher />}
          </>
        )}
      </div>
    </>
  );
}

export default App;
