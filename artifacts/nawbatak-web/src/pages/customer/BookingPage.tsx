import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useTranslation } from "react-i18next";
import { useParams, useLocation } from "wouter";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../contexts/AuthContext";
import type { Database } from "@workspace/types";
import { AppShell } from "../../components/customer/AppShell";
import { Skeleton } from "../../components/customer/Skeleton";

type Service = Database["public"]["Tables"]["services"]["Row"];
type Barber = Database["public"]["Tables"]["barbers"]["Row"];
type Salon = Database["public"]["Tables"]["salons"]["Row"];

type BookingType = "queue" | "appointment";
type Step = "type" | "service" | "barber" | "datetime" | "confirm" | "success";

const STEPS: Step[] = ["type", "service", "barber", "datetime", "confirm"];

export function BookingPage() {
  const { salonId } = useParams<{ salonId: string }>();
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  const [, navigate] = useLocation();

  const [salon, setSalon] = useState<Salon | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [step, setStep] = useState<Step>("type");
  const [bookingType, setBookingType] = useState<BookingType>("queue");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedBarber, setSelectedBarber] = useState<Barber | null>(null);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().slice(0, 10));
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [availableSlots, setAvailableSlots] = useState<string[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [confirmedQueueId, setConfirmedQueueId] = useState<string | null>(null);
  const [confirmedPosition, setConfirmedPosition] = useState(0);

  const loadAvailableSlots = async (date: string) => {
    if (!salon) return;
    setLoadingSlots(true);
    setSelectedTime(null);
    const durMin = selectedService?.duration_minutes ?? 30;
    const slotCount = Math.floor((9 * 60) / durMin);
    const totalSlots: string[] = [];
    const startHour = 9;
    const endHour = 18;
    for (let mins = startHour * 60; mins + durMin <= endHour * 60; mins += durMin) {
      const h = Math.floor(mins / 60).toString().padStart(2, "0");
      const m = (mins % 60).toString().padStart(2, "0");
      totalSlots.push(`${h}:${m}`);
    }
    void slotCount;

    let q = supabase
      .from("appointments")
      .select("appointment_datetime, duration_minutes")
      .eq("salon_id", salon.id)
      .gte("appointment_datetime", `${date}T00:00:00`)
      .lte("appointment_datetime", `${date}T23:59:59`)
      .not("status", "eq", "cancelled");
    if (selectedBarber) {
      q = q.eq("barber_id", selectedBarber.id);
    }
    const { data: booked } = await q;

    const busyMinutes = new Set<number>();
    for (const appt of booked ?? []) {
      const dt = new Date(appt.appointment_datetime);
      const startMin = dt.getHours() * 60 + dt.getMinutes();
      const dur = appt.duration_minutes ?? durMin;
      for (let m = startMin; m < startMin + dur; m++) {
        busyMinutes.add(m);
      }
    }

    const free = totalSlots.filter((slot) => {
      const [h, m] = slot.split(":").map(Number);
      const startMin = h * 60 + m;
      for (let m2 = startMin; m2 < startMin + durMin; m2++) {
        if (busyMinutes.has(m2)) return false;
      }
      return true;
    });

    setAvailableSlots(free);
    setLoadingSlots(false);
  };

  useEffect(() => {
    if (!salonId) return;
    Promise.all([
      supabase.from("salons").select("*").eq("id", salonId).single(),
      supabase.from("services").select("*").eq("salon_id", salonId).eq("is_active", true),
      supabase.from("barbers").select("*").eq("salon_id", salonId).eq("is_active", true),
    ]).then(([s, sv, b]) => {
      setSalon(s.data);
      setServices(sv.data ?? []);
      setBarbers(b.data ?? []);
      setLoading(false);
    });
  }, [salonId]);

  const stepIndex = STEPS.indexOf(step === "success" ? "confirm" : step);
  const progress = ((stepIndex + 1) / STEPS.length) * 100;

  const next = () => {
    const i = STEPS.indexOf(step as Exclude<Step, "success">);
    if (i < STEPS.length - 1) setStep(STEPS[i + 1]);
  };
  const back = () => {
    const i = STEPS.indexOf(step as Exclude<Step, "success">);
    if (i > 0) setStep(STEPS[i - 1]);
  };

  const confirm = async () => {
    if (!user || !salon) return;
    setSubmitting(true);
    setError(null);

    try {
      if (bookingType === "queue") {
        const today = new Date().toISOString().slice(0, 10);
        const { data: lastEntry } = await supabase
          .from("queue_entries")
          .select("position")
          .eq("salon_id", salon.id)
          .eq("queue_date", today)
          .in("status", ["waiting", "in_progress"])
          .order("position", { ascending: false })
          .limit(1)
          .single();

        const nextPos = (lastEntry?.position ?? 0) + 1;
        const { data, error: qErr } = await supabase.from("queue_entries").insert({
          salon_id: salon.id,
          customer_id: user.id,
          barber_id: selectedBarber?.id ?? null,
          position: nextPos,
          queue_date: today,
          status: "waiting" as const,
        }).select().single();
        if (qErr) throw new Error(qErr.message);
        setConfirmedQueueId(data.id);
        setConfirmedPosition(nextPos);
        setStep("success");
      } else {
        if (!selectedTime) throw new Error("Please select a time slot");
        const appointmentDatetime = `${selectedDate}T${selectedTime}:00`;
        const { error: aErr } = await supabase.from("appointments").insert({
          salon_id: salon.id,
          customer_id: user.id,
          barber_id: selectedBarber?.id ?? null,
          service_id: selectedService?.id ?? null,
          appointment_datetime: appointmentDatetime,
          status: "pending" as const,
          duration_minutes: selectedService?.duration_minutes ?? 30,
        }).select().single();
        if (aErr) throw new Error(aErr.message);
        setStep("success");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setSubmitting(false);
    }
  };

  const getServiceName = (svc: Service) => {
    if (i18n.language === "fr" && svc.name_fr) return svc.name_fr;
    if (i18n.language === "en" && svc.name_en) return svc.name_en;
    return svc.name_ar;
  };

  const getBarberName = (b: Barber) => {
    if (i18n.language === "ar" && b.name_ar) return b.name_ar;
    return b.name;
  };

  if (loading) {
    return (
      <AppShell showBack title={t("app.booking")}>
        <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: "12px" }}>
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} height="60px" />)}
        </div>
      </AppShell>
    );
  }

  if (step === "success") {
    return (
      <AppShell title={bookingType === "queue" ? t("app.yourTicket") : t("app.bookingConfirmed")}>
        <div style={{ padding: "40px 24px", maxWidth: "480px", margin: "0 auto", textAlign: "center" }}>
          {bookingType === "queue" ? (
            <QueueTicket
              position={confirmedPosition}
              salonName={salon?.name ?? ""}
              serviceName={selectedService ? getServiceName(selectedService) : null}
              barberName={selectedBarber ? getBarberName(selectedBarber) : null}
              onTrack={() => navigate(`/app/queue/${confirmedQueueId}`)}
              t={t}
            />
          ) : (
            <AppointmentSuccess
              salonName={salon?.name ?? ""}
              date={selectedDate}
              time={selectedTime ?? ""}
              serviceName={selectedService ? getServiceName(selectedService) : null}
              price={selectedService?.price ?? null}
              onViewBookings={() => navigate("/app/bookings")}
              t={t}
            />
          )}
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell showBack onBack={stepIndex === 0 ? undefined : back} title={salon?.name ?? t("app.booking")}>
      <div style={{ padding: "20px 16px", maxWidth: "480px", margin: "0 auto" }}>
        <div style={{ marginBottom: "24px" }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
            <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>{t(`app.step_${step}`)}</span>
            <span style={{ color: "var(--gold)", fontSize: "0.8rem", fontWeight: 600 }}>{stepIndex + 1}/{STEPS.length}</span>
          </div>
          <div style={{ height: "4px", background: "rgba(255,255,255,0.1)", borderRadius: "2px" }}>
            <motion.div
              animate={{ width: `${progress}%` }}
              style={{ height: "100%", background: "linear-gradient(90deg, #F0C060, #C9982A)", borderRadius: "2px" }}
              transition={{ ease: "easeOut" }}
            />
          </div>
        </div>

        <AnimatePresence mode="wait">
          {step === "type" && (
            <StepWrapper key="type">
              <h2 style={sH}>{t("app.howBook")}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {(["queue", "appointment"] as BookingType[]).map((bt) => (
                  <button
                    key={bt}
                    onClick={() => { setBookingType(bt); next(); }}
                    style={{
                      padding: "20px 16px", borderRadius: "14px", cursor: "pointer",
                      border: `2px solid ${bookingType === bt ? "var(--gold)" : "var(--border-subtle)"}`,
                      background: bookingType === bt ? "rgba(201,152,42,0.1)" : "rgba(255,255,255,0.03)",
                      textAlign: "start", transition: "all 0.2s", color: "var(--text-primary)",
                    }}
                  >
                    <div style={{ fontSize: "1.5rem", marginBottom: "8px" }}>{bt === "queue" ? "🚶" : "📅"}</div>
                    <div style={{ fontWeight: 700, fontSize: "1rem" }}>{t(`app.${bt}`)}</div>
                    <div style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: "4px" }}>{t(`app.${bt}Desc`)}</div>
                  </button>
                ))}
              </div>
            </StepWrapper>
          )}

          {step === "service" && (
            <StepWrapper key="service">
              <h2 style={sH}>{t("app.chooseService")}</h2>
              {services.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px", color: "var(--text-muted)" }}>
                  <p>{t("app.noServices")}</p>
                  <button onClick={next} className="gold-btn" style={{ marginTop: "16px", padding: "12px 24px", borderRadius: "10px", fontWeight: 700 }}>
                    {t("app.continue")}
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {services.map((svc) => (
                    <button
                      key={svc.id}
                      onClick={() => { setSelectedService(svc); next(); }}
                      style={{
                        padding: "16px", borderRadius: "12px", cursor: "pointer",
                        border: `2px solid ${selectedService?.id === svc.id ? "var(--gold)" : "var(--border-subtle)"}`,
                        background: selectedService?.id === svc.id ? "rgba(201,152,42,0.1)" : "rgba(255,255,255,0.03)",
                        display: "flex", justifyContent: "space-between", alignItems: "center",
                        transition: "all 0.2s", color: "var(--text-primary)",
                      }}
                    >
                      <div style={{ textAlign: "start" }}>
                        <div style={{ fontWeight: 600, fontSize: "0.95rem" }}>{getServiceName(svc)}</div>
                        <div style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>⏱ {svc.duration_minutes} {t("app.min")}</div>
                      </div>
                      <div style={{ fontWeight: 800, color: "var(--gold)", fontSize: "1rem" }}>{svc.price} {t("app.dzd")}</div>
                    </button>
                  ))}
                </div>
              )}
            </StepWrapper>
          )}

          {step === "barber" && (
            <StepWrapper key="barber">
              <h2 style={sH}>{t("app.chooseBarber")}</h2>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                <button
                  onClick={() => { setSelectedBarber(null); next(); }}
                  style={{
                    padding: "16px", borderRadius: "12px", cursor: "pointer",
                    border: `2px solid ${!selectedBarber ? "var(--gold)" : "var(--border-subtle)"}`,
                    background: !selectedBarber ? "rgba(201,152,42,0.1)" : "rgba(255,255,255,0.03)",
                    color: "var(--text-primary)", transition: "all 0.2s",
                  }}
                >
                  <div style={{ fontSize: "2rem", marginBottom: "6px" }}>🎲</div>
                  <div style={{ fontWeight: 600, fontSize: "0.85rem" }}>{t("app.anyBarber")}</div>
                </button>
                {barbers.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => { setSelectedBarber(b); next(); }}
                    style={{
                      padding: "16px", borderRadius: "12px", cursor: "pointer",
                      border: `2px solid ${selectedBarber?.id === b.id ? "var(--gold)" : "var(--border-subtle)"}`,
                      background: selectedBarber?.id === b.id ? "rgba(201,152,42,0.1)" : "rgba(255,255,255,0.03)",
                      color: "var(--text-primary)", transition: "all 0.2s",
                    }}
                  >
                    <div style={{ width: "48px", height: "48px", borderRadius: "50%", overflow: "hidden", margin: "0 auto 8px" }}>
                      {b.photo_url ? (
                        <img src={b.photo_url} alt={b.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: "100%", height: "100%", background: "linear-gradient(135deg,#F0C060,#C9982A)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, color: "#0F0F14" }}>{b.name.charAt(0)}</div>
                      )}
                    </div>
                    <div style={{ fontWeight: 600, fontSize: "0.8rem" }}>{getBarberName(b)}</div>
                  </button>
                ))}
              </div>
            </StepWrapper>
          )}

          {step === "datetime" && bookingType === "appointment" && (
            <StepWrapper key="datetime">
              <h2 style={sH}>{t("app.chooseTime")}</h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div>
                  <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "6px" }}>{t("app.date")}</label>
                  <input
                    type="date"
                    value={selectedDate}
                    min={new Date().toISOString().slice(0, 10)}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      loadAvailableSlots(e.target.value);
                    }}
                    onFocus={() => { if (availableSlots.length === 0) loadAvailableSlots(selectedDate); }}
                    style={{ width: "100%", padding: "12px 14px", background: "rgba(255,255,255,0.06)", border: "1px solid var(--border-subtle)", borderRadius: "10px", color: "var(--text-primary)", fontSize: "1rem", outline: "none", boxSizing: "border-box" }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: "6px" }}>
                    {t("app.time")}
                    {!loadingSlots && availableSlots.length > 0 && (
                      <span style={{ color: "var(--gold)", marginInlineStart: "8px", fontSize: "0.75rem" }}>
                        {availableSlots.length} {t("app.slotsAvailable")}
                      </span>
                    )}
                  </label>
                  {loadingSlots ? (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
                      {Array.from({ length: 8 }).map((_, i) => (
                        <div key={i} style={{ height: "36px", borderRadius: "8px", background: "rgba(255,255,255,0.05)", animation: "pulse 1.5s ease-in-out infinite" }} />
                      ))}
                    </div>
                  ) : availableSlots.length === 0 && selectedDate ? (
                    <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "20px" }}>
                      {t("app.noSlotsAvailable")}
                    </p>
                  ) : availableSlots.length === 0 ? (
                    <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{t("app.selectDateFirst")}</p>
                  ) : (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "8px" }}>
                      {availableSlots.map((time) => (
                        <button
                          key={time}
                          onClick={() => setSelectedTime(time)}
                          style={{
                            padding: "8px 4px", borderRadius: "8px", cursor: "pointer", fontSize: "0.8rem",
                            border: `2px solid ${selectedTime === time ? "var(--gold)" : "var(--border-subtle)"}`,
                            background: selectedTime === time ? "rgba(201,152,42,0.15)" : "rgba(255,255,255,0.03)",
                            color: selectedTime === time ? "var(--gold)" : "var(--text-secondary)",
                            fontWeight: selectedTime === time ? 700 : 400, transition: "all 0.15s",
                          }}
                        >{time}</button>
                      ))}
                    </div>
                  )}
                </div>
                <button
                  onClick={next}
                  disabled={!selectedTime}
                  className="gold-btn"
                  style={{ padding: "14px", borderRadius: "12px", fontWeight: 700, opacity: selectedTime ? 1 : 0.5 }}
                >{t("app.continue")}</button>
              </div>
            </StepWrapper>
          )}

          {step === "datetime" && bookingType === "queue" && (
            <StepWrapper key="datetime-queue">
              <h2 style={sH}>{t("app.readyToQueue")}</h2>
              <div className="glass-card" style={{ padding: "20px", textAlign: "center", marginBottom: "16px" }}>
                <div style={{ fontSize: "3rem", marginBottom: "8px" }}>🚶</div>
                <p style={{ color: "var(--text-secondary)" }}>{t("app.queueExplain")}</p>
              </div>
              <button onClick={next} className="gold-btn" style={{ width: "100%", padding: "14px", borderRadius: "12px", fontWeight: 700 }}>{t("app.joinQueue")}</button>
            </StepWrapper>
          )}

          {step === "confirm" && (
            <StepWrapper key="confirm">
              <h2 style={sH}>{t("app.confirmBooking")}</h2>
              <div className="glass-card" style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px", marginBottom: "20px" }}>
                <ConfirmRow label={t("app.salon")} value={salon?.name ?? ""} />
                <ConfirmRow label={t("app.bookingType")} value={t(`app.${bookingType}`)} />
                {selectedService && <ConfirmRow label={t("app.service")} value={getServiceName(selectedService)} />}
                <ConfirmRow label={t("app.barber")} value={selectedBarber ? getBarberName(selectedBarber) : t("app.anyBarber")} />
                {bookingType === "appointment" && (
                  <>
                    <ConfirmRow label={t("app.date")} value={selectedDate} />
                    <ConfirmRow label={t("app.time")} value={selectedTime ?? ""} />
                  </>
                )}
                {selectedService && (
                  <div style={{ borderTop: "1px solid var(--border-subtle)", paddingTop: "12px", display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "var(--text-muted)", fontWeight: 600 }}>{t("app.total")}</span>
                    <span style={{ fontWeight: 800, fontSize: "1.1rem", color: "var(--gold)" }}>{selectedService.price} {t("app.dzd")}</span>
                  </div>
                )}
              </div>
              {error && <p style={{ color: "#f87171", fontSize: "0.85rem", marginBottom: "12px" }}>{error}</p>}
              <button
                onClick={confirm}
                disabled={submitting}
                className="gold-btn"
                style={{ width: "100%", padding: "16px", borderRadius: "12px", fontWeight: 700, fontSize: "1.05rem", opacity: submitting ? 0.7 : 1 }}
              >
                {submitting ? "..." : t("app.confirmNow")}
              </button>
            </StepWrapper>
          )}
        </AnimatePresence>
      </div>
    </AppShell>
  );
}

const sH: React.CSSProperties = { fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "16px" };

function StepWrapper({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
    >
      {children}
    </motion.div>
  );
}

function ConfirmRow({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>{label}</span>
      <span style={{ color: "var(--text-primary)", fontWeight: 600, fontSize: "0.9rem" }}>{value}</span>
    </div>
  );
}

function QueueTicket({
  position, salonName, serviceName, barberName, onTrack, t,
}: {
  position: number;
  salonName: string;
  serviceName: string | null;
  barberName: string | null;
  onTrack: () => void;
  t: (key: string) => string;
}) {
  return (
    <>
      <motion.div
        initial={{ scale: 0.5, opacity: 0, rotate: -5 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        style={{ marginBottom: "32px" }}
      >
        <div style={{
          background: "linear-gradient(145deg, rgba(201,152,42,0.15), rgba(240,192,96,0.08))",
          border: "2px solid var(--border-gold)",
          borderRadius: "20px", padding: "32px 24px",
          boxShadow: "0 0 40px rgba(201,152,42,0.15)",
          position: "relative", overflow: "hidden",
        }}>
          <div style={{
            position: "absolute", top: 0, left: 0, right: 0, height: "4px",
            background: "linear-gradient(90deg, #F0C060, #C9982A, #F0C060)",
          }} />
          <div style={{ fontSize: "0.7rem", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: "16px" }}>
            NawbaTak — {salonName}
          </div>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.3, type: "spring", stiffness: 400 }}
            style={{ fontSize: "5rem", fontWeight: 900, color: "var(--gold)", lineHeight: 1, marginBottom: "8px" }}
          >#{position}</motion.div>
          <div style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: "20px" }}>{t("app.yourQueueNumber")}</div>
          {(serviceName || barberName) && (
            <div style={{ borderTop: "1px dashed rgba(255,255,255,0.1)", paddingTop: "16px", display: "flex", flexDirection: "column", gap: "6px" }}>
              {serviceName && <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>✂️ {serviceName}</div>}
              {barberName && <div style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>👤 {barberName}</div>}
            </div>
          )}
          <div style={{
            position: "absolute", bottom: 0, left: 0, right: 0, height: "4px",
            background: "linear-gradient(90deg, #C9982A, #F0C060, #C9982A)",
          }} />
        </div>
      </motion.div>
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        style={{ color: "var(--text-muted)", fontSize: "0.9rem", marginBottom: "24px" }}
      >
        {t("app.trackQueueMessage")}
      </motion.p>
      <motion.button
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        onClick={onTrack}
        className="gold-btn"
        style={{ width: "100%", padding: "16px", borderRadius: "14px", fontWeight: 700, fontSize: "1rem" }}
      >
        {t("app.trackMyQueue")}
      </motion.button>
    </>
  );
}

function AppointmentSuccess({
  salonName, date, time, serviceName, price, onViewBookings, t,
}: {
  salonName: string;
  date: string;
  time: string;
  serviceName: string | null;
  price: number | null;
  onViewBookings: () => void;
  t: (key: string) => string;
}) {
  return (
    <>
      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        style={{
          width: "96px", height: "96px", borderRadius: "50%",
          background: "linear-gradient(135deg, rgba(74,222,128,0.2), rgba(74,222,128,0.08))",
          border: "2px solid rgba(74,222,128,0.5)",
          display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: "3rem", margin: "0 auto 24px",
          boxShadow: "0 0 40px rgba(74,222,128,0.15)",
        }}
      >✅</motion.div>
      <motion.h2
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        style={{ fontSize: "1.4rem", fontWeight: 800, color: "#4ade80", marginBottom: "8px" }}
      >
        {t("app.bookingConfirmed")}
      </motion.h2>
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        style={{ color: "var(--text-muted)", marginBottom: "28px" }}
      >
        {salonName}
      </motion.p>
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="glass-card"
        style={{ padding: "20px", marginBottom: "24px", display: "flex", flexDirection: "column", gap: "12px", textAlign: "start" }}
      >
        <ConfirmRow label="📅" value={date} />
        <ConfirmRow label="🕐" value={time} />
        {serviceName && <ConfirmRow label="✂️" value={serviceName} />}
        {price !== null && <ConfirmRow label="💰" value={`${price} DZD`} />}
      </motion.div>
      <motion.button
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.45 }}
        onClick={onViewBookings}
        className="gold-btn"
        style={{ width: "100%", padding: "16px", borderRadius: "14px", fontWeight: 700, fontSize: "1rem" }}
      >
        {t("app.viewMyBookings")}
      </motion.button>
    </>
  );
}
