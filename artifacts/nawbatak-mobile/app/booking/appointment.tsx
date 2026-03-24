import React, { useState } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams, Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import type { Service, Barber } from "@/lib/types";

const STEPS = ["selectService", "selectBarber", "selectDateTime", "appointmentConfirm"] as const;
type Step = (typeof STEPS)[number];

function buildTimeSlots(): string[] {
  const slots: string[] = [];
  for (let h = 8; h <= 20; h++) {
    for (const m of [0, 30]) {
      const hh = String(h).padStart(2, "0");
      const mm = String(m).padStart(2, "0");
      slots.push(`${hh}:${mm}`);
    }
  }
  return slots;
}

const DAYS = 14;
function buildDates(): Date[] {
  const out: Date[] = [];
  for (let i = 0; i < DAYS; i++) {
    const d = new Date();
    d.setDate(d.getDate() + i);
    out.push(d);
  }
  return out;
}

const DAY_SHORT: Record<number, string> = { 0: "أحد", 1: "اثن", 2: "ثلا", 3: "أرب", 4: "خمس", 5: "جمع", 6: "سبت" };
const TIME_SLOTS = buildTimeSlots();
const DATES = buildDates();

export default function AppointmentBookingScreen() {
  const { salonId, salonName } = useLocalSearchParams<{ salonId: string; salonName: string }>();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { user } = useAuth();
  const [stepIdx, setStepIdx] = useState(0);
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedBarber, setSelectedBarber] = useState<Barber | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(DATES[0]);
  const [selectedTime, setSelectedTime] = useState<string>("10:00");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const { data: services } = useQuery<Service[]>({
    queryKey: ["services", salonId],
    queryFn: async () => {
      const { data } = await supabase.from("services").select("*").eq("salon_id", salonId!).eq("is_active", true);
      return (data ?? []) as Service[];
    },
    enabled: !!salonId,
  });

  const { data: barbers } = useQuery<Barber[]>({
    queryKey: ["barbers", salonId],
    queryFn: async () => {
      const { data } = await supabase.from("barbers").select("*").eq("salon_id", salonId!).eq("is_active", true);
      return (data ?? []) as Barber[];
    },
    enabled: !!salonId,
  });

  const currentStep = STEPS[stepIdx];
  const canProceed =
    (currentStep === "selectService" && !!selectedService) ||
    currentStep === "selectBarber" ||
    (currentStep === "selectDateTime" && !!selectedDate && !!selectedTime) ||
    currentStep === "appointmentConfirm";

  const handleNext = () => {
    if (stepIdx < STEPS.length - 1) setStepIdx(s => s + 1);
  };

  const handleConfirm = async () => {
    if (!salonId) return;
    setSubmitting(true);
    const dt = new Date(selectedDate);
    const [hh, mm] = selectedTime.split(":");
    dt.setHours(parseInt(hh), parseInt(mm), 0, 0);

    const { error } = await supabase.from("appointments").insert({
      salon_id: salonId,
      customer_id: user?.id ?? null,
      barber_id: selectedBarber?.id ?? null,
      service_id: selectedService?.id ?? null,
      appointment_datetime: dt.toISOString(),
      duration_minutes: selectedService?.duration_minutes ?? 30,
      status: "pending",
    } as Record<string, unknown>);

    setSubmitting(false);
    if (!error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setDone(true);
    }
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => { if (stepIdx === 0) router.back(); else setStepIdx(s => s - 1); }}
            style={styles.closeBtn}
          >
            <Ionicons name={stepIdx === 0 ? "close" : "arrow-back"} size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>{t("makeAppointment")}</Text>
          <View style={{ width: 40 }} />
        </View>

        {!done && (
          <View style={styles.stepsRow}>
            {STEPS.map((_, i) => (
              <View key={i} style={[styles.stepDot, i <= stepIdx && styles.stepDotActive]} />
            ))}
          </View>
        )}

        {done ? (
          <View style={styles.successWrap}>
            <Ionicons name="checkmark-circle" size={72} color={COLORS.success} />
            <Text style={styles.successTitle}>تم تأكيد الموعد!</Text>
            <Text style={styles.successSub}>{salonName}</Text>
            <View style={styles.confirmCard}>
              {selectedService && (
                <View style={styles.confirmRow}>
                  <Text style={styles.confirmLabel}>الخدمة</Text>
                  <Text style={styles.confirmValue}>{selectedService.name_ar}</Text>
                </View>
              )}
              {selectedBarber && (
                <View style={styles.confirmRow}>
                  <Text style={styles.confirmLabel}>الحلاق</Text>
                  <Text style={styles.confirmValue}>{selectedBarber.name_ar ?? selectedBarber.name}</Text>
                </View>
              )}
              <View style={styles.confirmRow}>
                <Text style={styles.confirmLabel}>التاريخ</Text>
                <Text style={styles.confirmValue}>{selectedDate.toLocaleDateString("ar-DZ")}</Text>
              </View>
              <View style={styles.confirmRow}>
                <Text style={styles.confirmLabel}>الوقت</Text>
                <Text style={styles.confirmValue}>{selectedTime}</Text>
              </View>
            </View>
            <TouchableOpacity style={styles.doneBtn} onPress={() => router.replace("/(tabs)/bookings")}>
              <Text style={styles.doneBtnText}>عرض حجوزاتي</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 16, paddingTop: 8, paddingBottom: 24 }}>
            <Text style={styles.stepTitle}>{t(currentStep)}</Text>

            {currentStep === "selectService" && (
              <View style={styles.listGrid}>
                {(services ?? []).map(s => (
                  <TouchableOpacity
                    key={s.id}
                    style={[styles.serviceCard, selectedService?.id === s.id && styles.serviceCardActive]}
                    onPress={() => setSelectedService(s)}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.serviceCardName}>{s.name_ar}</Text>
                    <Text style={styles.serviceCardDur}>{s.duration_minutes} دق</Text>
                    <Text style={styles.serviceCardPrice}>{s.price} {t("dzd")}</Text>
                    {selectedService?.id === s.id && (
                      <View style={styles.checkIcon}><Ionicons name="checkmark" size={14} color="#1A1A24" /></View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {currentStep === "selectBarber" && (
              <View style={{ gap: 10 }}>
                <TouchableOpacity
                  style={[styles.barberRow, !selectedBarber && styles.barberRowActive]}
                  onPress={() => setSelectedBarber(null)}
                >
                  <View style={styles.barberAvatar}>
                    <Ionicons name="person-outline" size={20} color={COLORS.textMuted} />
                  </View>
                  <Text style={[styles.barberName, !selectedBarber && { color: COLORS.gold }]}>{t("any")}</Text>
                  {!selectedBarber && <Ionicons name="checkmark-circle" size={20} color={COLORS.gold} />}
                </TouchableOpacity>
                {(barbers ?? []).map(b => (
                  <TouchableOpacity
                    key={b.id}
                    style={[styles.barberRow, selectedBarber?.id === b.id && styles.barberRowActive]}
                    onPress={() => setSelectedBarber(b)}
                  >
                    <View style={styles.barberAvatar}>
                      <Ionicons name="person" size={20} color={COLORS.gold} />
                    </View>
                    <Text style={[styles.barberName, selectedBarber?.id === b.id && { color: COLORS.gold }]}>
                      {b.name_ar ?? b.name}
                    </Text>
                    {selectedBarber?.id === b.id && <Ionicons name="checkmark-circle" size={20} color={COLORS.gold} />}
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {currentStep === "selectDateTime" && (
              <View style={{ gap: 16 }}>
                <Text style={styles.subTitle}>التاريخ</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {DATES.map((d, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[styles.dateChip, selectedDate.toDateString() === d.toDateString() && styles.dateChipActive]}
                      onPress={() => setSelectedDate(d)}
                    >
                      <Text style={[styles.dateDay, selectedDate.toDateString() === d.toDateString() && { color: COLORS.gold }]}>
                        {DAY_SHORT[d.getDay()]}
                      </Text>
                      <Text style={[styles.dateNum, selectedDate.toDateString() === d.toDateString() && { color: COLORS.gold }]}>
                        {d.getDate()}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
                <Text style={styles.subTitle}>الوقت</Text>
                <View style={styles.timeGrid}>
                  {TIME_SLOTS.map(slot => (
                    <TouchableOpacity
                      key={slot}
                      style={[styles.timeChip, selectedTime === slot && styles.timeChipActive]}
                      onPress={() => setSelectedTime(slot)}
                    >
                      <Text style={[styles.timeText, selectedTime === slot && styles.timeTextActive]}>{slot}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            )}

            {currentStep === "appointmentConfirm" && (
              <View style={styles.confirmCard}>
                <View style={styles.confirmRow}>
                  <Text style={styles.confirmLabel}>الصالون</Text>
                  <Text style={styles.confirmValue}>{salonName}</Text>
                </View>
                {selectedService && (
                  <View style={styles.confirmRow}>
                    <Text style={styles.confirmLabel}>الخدمة</Text>
                    <Text style={styles.confirmValue}>{selectedService.name_ar}</Text>
                  </View>
                )}
                {selectedBarber && (
                  <View style={styles.confirmRow}>
                    <Text style={styles.confirmLabel}>الحلاق</Text>
                    <Text style={styles.confirmValue}>{selectedBarber.name_ar ?? selectedBarber.name}</Text>
                  </View>
                )}
                <View style={styles.confirmRow}>
                  <Text style={styles.confirmLabel}>التاريخ</Text>
                  <Text style={styles.confirmValue}>{selectedDate.toLocaleDateString("ar-DZ")}</Text>
                </View>
                <View style={styles.confirmRow}>
                  <Text style={styles.confirmLabel}>الوقت</Text>
                  <Text style={styles.confirmValue}>{selectedTime}</Text>
                </View>
                {selectedService && (
                  <View style={styles.confirmRow}>
                    <Text style={styles.confirmLabel}>السعر</Text>
                    <Text style={[styles.confirmValue, { color: COLORS.gold }]}>{selectedService.price} {t("dzd")}</Text>
                  </View>
                )}
              </View>
            )}

            <TouchableOpacity
              style={[styles.nextBtn, !canProceed && { opacity: 0.5 }, submitting && { opacity: 0.6 }]}
              onPress={currentStep === "appointmentConfirm" ? handleConfirm : handleNext}
              disabled={!canProceed || submitting}
              activeOpacity={0.85}
            >
              {submitting ? <ActivityIndicator color="#1A1A24" /> : (
                <>
                  <Ionicons
                    name={currentStep === "appointmentConfirm" ? "checkmark-circle" : "arrow-forward"}
                    size={18}
                    color="#1A1A24"
                  />
                  <Text style={styles.nextBtnText}>
                    {currentStep === "appointmentConfirm" ? t("confirm") : t("next")}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg, paddingHorizontal: 20 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 16,
  },
  closeBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontFamily: "Tajawal_700Bold", fontSize: 18, color: COLORS.textPrimary },
  stepsRow: { flexDirection: "row", gap: 6, justifyContent: "center", marginBottom: 8 },
  stepDot: { width: 28, height: 4, borderRadius: 2, backgroundColor: COLORS.surface2 },
  stepDotActive: { backgroundColor: COLORS.gold },
  stepTitle: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 20,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  subTitle: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: "right",
  },
  listGrid: { gap: 10 },
  serviceCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  serviceCardActive: { borderColor: COLORS.gold, backgroundColor: COLORS.goldDim },
  serviceCardName: { flex: 1, fontFamily: "Tajawal_700Bold", fontSize: 15, color: COLORS.textPrimary, textAlign: "right" },
  serviceCardDur: { fontFamily: "Inter_400Regular", fontSize: 12, color: COLORS.textMuted },
  serviceCardPrice: { fontFamily: "Inter_700Bold", fontSize: 14, color: COLORS.gold },
  checkIcon: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: COLORS.gold, alignItems: "center", justifyContent: "center",
  },
  barberRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: COLORS.surface, borderRadius: 14,
    padding: 14, borderWidth: 1, borderColor: COLORS.border,
  },
  barberRowActive: { borderColor: COLORS.gold, backgroundColor: COLORS.goldDim },
  barberAvatar: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: COLORS.surface2, alignItems: "center", justifyContent: "center",
  },
  barberName: { flex: 1, fontFamily: "Tajawal_700Bold", fontSize: 15, color: COLORS.textPrimary, textAlign: "right" },
  dateChip: {
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
    alignItems: "center", gap: 4,
  },
  dateChipActive: { backgroundColor: COLORS.goldDim, borderColor: COLORS.gold },
  dateDay: { fontFamily: "Tajawal_500Medium", fontSize: 11, color: COLORS.textMuted },
  dateNum: { fontFamily: "Inter_700Bold", fontSize: 18, color: COLORS.textPrimary },
  timeGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  timeChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
  },
  timeChipActive: { backgroundColor: COLORS.goldDim, borderColor: COLORS.gold },
  timeText: { fontFamily: "Inter_500Medium", fontSize: 13, color: COLORS.textSecondary },
  timeTextActive: { color: COLORS.gold, fontFamily: "Inter_700Bold" },
  confirmCard: {
    backgroundColor: COLORS.surface, borderRadius: 16,
    padding: 16, gap: 12, borderWidth: 1, borderColor: COLORS.border,
  },
  confirmRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  confirmLabel: { fontFamily: "Tajawal_400Regular", fontSize: 14, color: COLORS.textMuted },
  confirmValue: { fontFamily: "Tajawal_700Bold", fontSize: 14, color: COLORS.textPrimary, textAlign: "right" },
  nextBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    backgroundColor: COLORS.gold, borderRadius: 16, paddingVertical: 16, marginTop: 8,
  },
  nextBtnText: { fontFamily: "Tajawal_800ExtraBold", fontSize: 17, color: "#1A1A24" },
  successWrap: { flex: 1, alignItems: "center", gap: 16, paddingTop: 24 },
  successTitle: {
    fontFamily: "Tajawal_800ExtraBold", fontSize: 24,
    color: COLORS.textPrimary, textAlign: "center",
  },
  successSub: {
    fontFamily: "Tajawal_400Regular", fontSize: 15,
    color: COLORS.textMuted, textAlign: "center",
  },
  doneBtn: {
    backgroundColor: COLORS.gold, borderRadius: 14,
    paddingVertical: 14, paddingHorizontal: 32,
    alignItems: "center", width: "100%",
  },
  doneBtnText: { fontFamily: "Tajawal_700Bold", fontSize: 16, color: "#1A1A24" },
});
