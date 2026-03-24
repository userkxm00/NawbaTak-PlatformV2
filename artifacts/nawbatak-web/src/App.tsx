import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Router, Switch, Route, Redirect, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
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
import { MobileLangSwitcher } from "./components/MobileLangSwitcher";
import { CustomerLoginPage } from "./pages/customer/LoginPage";
import { CustomerHomePage } from "./pages/customer/HomePage";
import { SalonPage } from "./pages/customer/SalonPage";
import { BookingPage } from "./pages/customer/BookingPage";
import { QueueTrackerPage } from "./pages/customer/QueueTrackerPage";
import { BookingsPage } from "./pages/customer/BookingsPage";
import { NotificationsPage } from "./pages/customer/NotificationsPage";
import { ProfilePage } from "./pages/customer/ProfilePage";

function useIsMobile() {
  const [mobile, setMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handler = () => setMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);
  return mobile;
}

function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      style={{ width: "100%" }}
    >
      {children}
    </motion.div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg-dark)" }}>
        <div style={{
          width: 48, height: 48, borderRadius: "50%",
          border: "3px solid rgba(201,152,42,0.3)",
          borderTopColor: "var(--gold)",
          animation: "spin 0.8s linear infinite",
        }} />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/login" />;
  }

  return <>{children}</>;
}

function LandingPage() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const isMobile = useIsMobile();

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

  const goToLogin = () => navigate("/login");

  return (
    <>
      <Navbar onLoginClick={user ? () => navigate("/app") : goToLogin} />
      <main>
        <Hero onLoginClick={user ? () => navigate("/app") : goToLogin} />
        <HowItWorks />
        <Features />
        <Stats />
        <Pricing onLoginClick={user ? () => navigate("/app") : goToLogin} />
        <Testimonials />
        <CTA />
      </main>
      <Footer />
      {isMobile && <BottomNav onLoginClick={user ? () => navigate("/app") : goToLogin} />}
      {isMobile && <MobileLangSwitcher />}
    </>
  );
}

function AnimatedRoutes() {
  const [location] = useLocation();

  return (
    <AnimatePresence mode="wait">
      <Switch key={location} location={location}>
        <Route path="/">
          <PageTransition><LandingPage /></PageTransition>
        </Route>
        <Route path="/login">
          <PageTransition><CustomerLoginPage /></PageTransition>
        </Route>
        <Route path="/app">
          <PageTransition>
            <ProtectedRoute><CustomerHomePage /></ProtectedRoute>
          </PageTransition>
        </Route>
        <Route path="/app/salon/:slug">
          <PageTransition>
            <ProtectedRoute><SalonPage /></ProtectedRoute>
          </PageTransition>
        </Route>
        <Route path="/app/book/:salonId">
          <PageTransition>
            <ProtectedRoute><BookingPage /></ProtectedRoute>
          </PageTransition>
        </Route>
        <Route path="/app/queue/:entryId">
          <PageTransition>
            <ProtectedRoute><QueueTrackerPage /></ProtectedRoute>
          </PageTransition>
        </Route>
        <Route path="/app/bookings">
          <PageTransition>
            <ProtectedRoute><BookingsPage /></ProtectedRoute>
          </PageTransition>
        </Route>
        <Route path="/app/notifications">
          <PageTransition>
            <ProtectedRoute><NotificationsPage /></ProtectedRoute>
          </PageTransition>
        </Route>
        <Route path="/app/profile">
          <PageTransition>
            <ProtectedRoute><ProfilePage /></ProtectedRoute>
          </PageTransition>
        </Route>
        <Route>
          <Redirect to="/" />
        </Route>
      </Switch>
    </AnimatePresence>
  );
}

function AppRoutes() {
  const [loaded, setLoaded] = useState(false);

  return (
    <>
      <div className="grain-overlay" />
      <LoadingScreen onComplete={() => setLoaded(true)} />
      <div style={{ opacity: loaded ? 1 : 0, transition: "opacity 0.4s ease" }}>
        <AnimatedRoutes />
      </div>
    </>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
