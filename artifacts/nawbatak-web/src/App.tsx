import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Router, Switch, Route, Redirect, useLocation } from "wouter";
import { AnimatePresence, motion } from "framer-motion";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { DashboardProvider } from "./contexts/DashboardContext";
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
import { DashboardHomePage } from "./pages/dashboard/DashboardHomePage";
import { QueueManagerPage } from "./pages/dashboard/QueueManagerPage";
import { AppointmentsPage } from "./pages/dashboard/AppointmentsPage";
import { AnalyticsPage } from "./pages/dashboard/AnalyticsPage";
import { ServicesPage } from "./pages/dashboard/ServicesPage";
import { ReviewsPage } from "./pages/dashboard/ReviewsPage";
import { SalonSettingsPage } from "./pages/dashboard/SalonSettingsPage";
import { StaffPage } from "./pages/dashboard/StaffPage";
import { InventoryPage } from "./pages/dashboard/InventoryPage";
import { SubscriptionPage } from "./pages/dashboard/SubscriptionPage";
import { OnboardingPageWithProvider } from "./pages/dashboard/OnboardingPage";
import { AdminOverviewPage } from "./pages/admin/AdminOverviewPage";
import { AdminSalonsPage } from "./pages/admin/AdminSalonsPage";
import { AdminUsersPage } from "./pages/admin/AdminUsersPage";
import { AdminSubscriptionsPage } from "./pages/admin/AdminSubscriptionsPage";
import { AdminNotificationsPage } from "./pages/admin/AdminNotificationsPage";
import { AdminSettingsPage } from "./pages/admin/AdminSettingsPage";
import { AdminLicenseKeysPage } from "./pages/admin/AdminLicenseKeysPage";
import { BuyLicensePage } from "./pages/customer/BuyLicensePage";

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

function Spinner() {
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

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Redirect to="/login" />;
  return <>{children}</>;
}

function DashboardRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [role, setRole] = useState<string | null>(null);
  const [roleLoading, setRoleLoading] = useState(true);

  useEffect(() => {
    if (!user) { setRoleLoading(false); return; }
    import("./lib/supabase").then(({ supabase }) => {
      supabase.from("profiles").select("role").eq("id", user.id).single()
        .then(({ data }) => { setRole(data?.role ?? null); setRoleLoading(false); });
    });
  }, [user]);

  if (loading || roleLoading) return <Spinner />;
  if (!user) return <Redirect to="/login" />;
  if (role !== "barber" && role !== "admin") return <Redirect to="/app" />;

  return (
    <DashboardProvider>
      {children}
    </DashboardProvider>
  );
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const [role, setRole] = useState<string | null>(null);
  const [roleLoading, setRoleLoading] = useState(true);

  useEffect(() => {
    if (!user) { setRoleLoading(false); return; }
    import("./lib/supabase").then(({ supabase }) => {
      supabase.from("profiles").select("role").eq("id", user.id).single()
        .then(({ data }) => { setRole(data?.role ?? null); setRoleLoading(false); });
    });
  }, [user]);

  if (loading || roleLoading) return <Spinner />;
  if (!user) return <Redirect to="/login" />;
  if (role !== "admin") return <Redirect to="/" />;
  return <>{children}</>;
}

function useRoleRedirect() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();

  const goToMyPage = async () => {
    if (!user) { navigate("/login"); return; }
    const { supabase } = await import("./lib/supabase");
    const { data } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    const role = data?.role ?? "customer";
    if (role === "admin") navigate("/admin");
    else if (role === "barber") {
      const { data: barberRec } = await supabase.from("barbers").select("id").eq("profile_id", user.id).single();
      const { data: ownedSalon } = await supabase.from("salons").select("id").eq("owner_id", user.id).single();
      navigate(!barberRec && !ownedSalon ? "/dashboard/onboarding" : "/dashboard/home");
    } else {
      navigate("/app");
    }
  };

  return { user, loading, goToMyPage };
}

function LandingPage() {
  const { i18n } = useTranslation();
  const { user, loading, goToMyPage } = useRoleRedirect();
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
  const loginOrDashboard = user && !loading ? goToMyPage : goToLogin;
  const goToBarberOnboarding = () => user ? navigate("/dashboard/onboarding") : navigate("/login?returnTo=/dashboard/onboarding");

  return (
    <>
      <Navbar onLoginClick={loginOrDashboard} />
      <main>
        <Hero onLoginClick={loginOrDashboard} onBarberClick={goToBarberOnboarding} />
        <HowItWorks />
        <Features />
        <Stats />
        <Pricing onLoginClick={loginOrDashboard} />
        <Testimonials />
        <CTA />
      </main>
      <Footer />
      {isMobile && <BottomNav onLoginClick={loginOrDashboard} />}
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
        <Route path="/dashboard/onboarding">
          <PageTransition>
            <ProtectedRoute><OnboardingPageWithProvider /></ProtectedRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard/home">
          <PageTransition>
            <DashboardRoute><DashboardHomePage /></DashboardRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard/queue">
          <PageTransition>
            <DashboardRoute><QueueManagerPage /></DashboardRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard/appointments">
          <PageTransition>
            <DashboardRoute><AppointmentsPage /></DashboardRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard/analytics">
          <PageTransition>
            <DashboardRoute><AnalyticsPage /></DashboardRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard/services">
          <PageTransition>
            <DashboardRoute><ServicesPage /></DashboardRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard/reviews">
          <PageTransition>
            <DashboardRoute><ReviewsPage /></DashboardRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard/settings">
          <PageTransition>
            <DashboardRoute><SalonSettingsPage /></DashboardRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard/inventory">
          <PageTransition>
            <DashboardRoute><InventoryPage /></DashboardRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard/staff">
          <PageTransition>
            <DashboardRoute><StaffPage /></DashboardRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard/subscription">
          <PageTransition>
            <DashboardRoute><SubscriptionPage /></DashboardRoute>
          </PageTransition>
        </Route>
        <Route path="/dashboard">
          <Redirect to="/dashboard/home" />
        </Route>
        <Route path="/admin/overview">
          <PageTransition>
            <AdminRoute><AdminOverviewPage /></AdminRoute>
          </PageTransition>
        </Route>
        <Route path="/admin/salons">
          <PageTransition>
            <AdminRoute><AdminSalonsPage /></AdminRoute>
          </PageTransition>
        </Route>
        <Route path="/admin/users">
          <PageTransition>
            <AdminRoute><AdminUsersPage /></AdminRoute>
          </PageTransition>
        </Route>
        <Route path="/admin/subscriptions">
          <PageTransition>
            <AdminRoute><AdminSubscriptionsPage /></AdminRoute>
          </PageTransition>
        </Route>
        <Route path="/admin/notifications">
          <PageTransition>
            <AdminRoute><AdminNotificationsPage /></AdminRoute>
          </PageTransition>
        </Route>
        <Route path="/admin/license-keys">
          <PageTransition>
            <AdminRoute><AdminLicenseKeysPage /></AdminRoute>
          </PageTransition>
        </Route>
        <Route path="/admin/settings">
          <PageTransition>
            <AdminRoute><AdminSettingsPage /></AdminRoute>
          </PageTransition>
        </Route>
        <Route path="/admin">
          <Redirect to="/admin/overview" />
        </Route>
        <Route path="/buy-license">
          <PageTransition><BuyLicensePage /></PageTransition>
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
