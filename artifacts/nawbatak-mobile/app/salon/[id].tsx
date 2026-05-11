import React, { useState, useCallback, useMemo, useEffect } from "react";
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, Image,
  Dimensions, ActivityIndicator, Platform,
} from "react-native";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import Animated, {
  useSharedValue, useAnimatedStyle, withSpring, runOnJS,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams, Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import type { Salon, Service, Barber, Review } from "@/lib/types";

const { width: SCREEN_W } = Dimensions.get("window");

type DayKey = "saturday" | "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday";
interface DayHours { isOpen: boolean; open: string; close: string; }
type WorkingHours = Record<DayKey, DayHours>;

const DAY_KEYS: DayKey[] = ["saturday", "sunday", "monday", "tuesday", "wednesday", "thursday", "friday"];
const DAY_LABELS_AR: Record<DayKey, string> = {
  saturday: "السبت", sunday: "الأحد", monday: "الإثنين",
  tuesday: "الثلاثاء", wednesday: "الأربعاء", thursday: "الخميس", friday: "الجمعة",
};
const JS_DAY_TO_KEY: DayKey[] = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];

function parseWorkingHours(raw: unknown): WorkingHours | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const result: Partial<WorkingHours> = {};
  for (const key of DAY_KEYS) {
    const entry = obj[key];
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const e = entry as Record<string, unknown>;
      result[key] = {
        isOpen: Boolean(e.isOpen),
        open: typeof e.open === "string" ? e.open : "09:00",
        close: typeof e.close === "string" ? e.close : "18:00",
      };
    } else {
      return null;
    }
  }
  if (Object.keys(result).length !== DAY_KEYS.length) return null;
  return result as WorkingHours;
}

function timeToMinutes(t: string): number {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

function computeOpenStatus(hours: WorkingHours): { isOpen: boolean; todayKey: DayKey; todayHours: DayHours } {
  const now = new Date();
  const todayKey = JS_DAY_TO_KEY[now.getDay()];
  const todayHours = hours[todayKey];
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const isOpen =
    todayHours.isOpen &&
    currentMinutes >= timeToMinutes(todayHours.open) &&
    currentMinutes < timeToMinutes(todayHours.close);
  return { isOpen, todayKey, todayHours };
}

function WorkingHoursSection({ workingHours }: { workingHours: WorkingHours }) {
  const [expanded, setExpanded] = useState(false);
  const [openStatus, setOpenStatus] = useState(() => computeOpenStatus(workingHours));
  const { isOpen, todayKey, todayHours } = openStatus;

  useEffect(() => {
    const interval = setInterval(() => {
      setOpenStatus(computeOpenStatus(workingHours));
    }, 60_000);
    return () => clearInterval(interval);
  }, [workingHours]);

  return (
    <View style={whStyles.container}>
      <TouchableOpacity style={whStyles.header} onPress={() => setExpanded(v => !v)} activeOpacity={0.8}>
        <View style={whStyles.headerLeft}>
          <Ionicons name="time-outline" size={16} color={COLORS.gold} />
          <Text style={whStyles.headerTitle}>ساعات العمل</Text>
        </View>
        <View style={whStyles.headerRight}>
          <View style={[whStyles.badge, isOpen ? whStyles.badgeOpen : whStyles.badgeClosed]}>
            <Text style={[whStyles.badgeText, isOpen ? whStyles.badgeTextOpen : whStyles.badgeTextClosed]}>
              {isOpen ? "مفتوح الآن" : "مغلق"}
            </Text>
          </View>
          {todayHours.isOpen && (
            <Text style={whStyles.todayTime}>{todayHours.open} – {todayHours.close}</Text>
          )}
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={16}
            color={COLORS.textMuted}
          />
        </View>
      </TouchableOpacity>

      {expanded && (
        <View style={whStyles.schedule}>
          {DAY_KEYS.map(key => {
            const dh = workingHours[key];
            const isToday = key === todayKey;
            return (
              <View key={key} style={[whStyles.dayRow, isToday && whStyles.dayRowToday]}>
                <Text style={[whStyles.dayName, isToday && whStyles.dayNameToday]}>
                  {DAY_LABELS_AR[key]}
                </Text>
                {dh.isOpen ? (
                  <Text style={[whStyles.dayTime, isToday && whStyles.dayTimeToday]}>
                    {dh.open} – {dh.close}
                  </Text>
                ) : (
                  <Text style={whStyles.dayClosed}>مغلق</Text>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const whStyles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 14,
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 8 },
  headerTitle: { fontFamily: "Tajawal_700Bold", fontSize: 15, color: COLORS.textPrimary },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 8 },
  badge: {
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
  },
  badgeOpen: { backgroundColor: "rgba(74,222,128,0.12)", borderColor: "rgba(74,222,128,0.35)" },
  badgeClosed: { backgroundColor: "rgba(248,113,113,0.12)", borderColor: "rgba(248,113,113,0.35)" },
  badgeText: { fontFamily: "Tajawal_700Bold", fontSize: 12 },
  badgeTextOpen: { color: "#4ADE80" },
  badgeTextClosed: { color: "#F87171" },
  todayTime: { fontFamily: "Inter_400Regular", fontSize: 12, color: COLORS.textMuted },
  schedule: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingVertical: 4,
  },
  dayRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  dayRowToday: { backgroundColor: COLORS.goldDim },
  dayName: { fontFamily: "Tajawal_500Medium", fontSize: 14, color: COLORS.textSecondary },
  dayNameToday: { fontFamily: "Tajawal_700Bold", color: COLORS.gold },
  dayTime: { fontFamily: "Inter_400Regular", fontSize: 13, color: COLORS.textSecondary },
  dayTimeToday: { color: COLORS.gold, fontFamily: "Inter_700Bold" },
  dayClosed: { fontFamily: "Tajawal_400Regular", fontSize: 13, color: COLORS.textMuted },
});

export default function SalonDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { user } = useAuth();
  const [photoIdx, setPhotoIdx] = useState(0);
  const [activeTab, setActiveTab] = useState<"services" | "barbers" | "reviews">("services");

  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);

  const galleryStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const { data, isLoading } = useQuery({
    queryKey: ["salon", id],
    queryFn: async () => {
      const [{ data: salon }, { data: services }, { data: barbers }, { data: reviews }, { count: queueCount }] = await Promise.all([
        supabase.from("salons").select("*").eq("id", id!).single(),
        supabase.from("services").select("*").eq("salon_id", id!).eq("is_active", true),
        supabase.from("barbers").select("*").eq("salon_id", id!).eq("is_active", true),
        supabase.from("reviews").select("*, profiles(full_name)").eq("salon_id", id!).order("created_at", { ascending: false }).limit(10),
        supabase.from("queue_entries").select("*", { count: "exact", head: true }).eq("salon_id", id!).in("status", ["waiting", "in_progress"] as const).eq("queue_date", new Date().toISOString().slice(0, 10)),
      ]);
      if (!salon) throw new Error("Salon not found");
      return { salon: salon as unknown as Salon, services: (services ?? []) as Service[], barbers: (barbers ?? []) as Barber[], reviews: (reviews ?? []) as unknown as (Review & { profiles?: { full_name: string | null } | null })[], queueCount: queueCount ?? 0 };
    },
    enabled: !!id,
  });

  if (isLoading || !data) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={COLORS.gold} size="large" />
      </View>
    );
  }

  const { salon, services, barbers, reviews, queueCount } = data;
  const displayName = lang === "ar" ? (salon.name_ar ?? salon.name) : lang === "fr" ? (salon.name_fr ?? salon.name) : salon.name;
  const photos = [salon.cover_image, ...(salon.photos ?? [])].filter(Boolean) as string[];
  const parsedWorkingHours = useMemo(() => parseWorkingHours(salon.working_hours), [salon.working_hours]);

  const goTo = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(photos.length - 1, idx));
    setPhotoIdx(clamped);
    translateX.value = withSpring(-clamped * SCREEN_W, { damping: 18, stiffness: 120 });
  }, [photos.length]);

  const pan = Gesture.Pan()
    .onStart(() => { startX.value = translateX.value; })
    .onUpdate((e) => {
      translateX.value = startX.value + e.translationX;
    })
    .onEnd((e) => {
      const currentIdx = Math.round(-startX.value / SCREEN_W);
      const direction = e.translationX < -50 ? 1 : e.translationX > 50 ? -1 : 0;
      runOnJS(goTo)(currentIdx + direction);
    });

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        {photos.length > 0 ? (
          <View style={{ width: SCREEN_W, height: 280, overflow: "hidden" }}>
            <GestureDetector gesture={pan}>
              <Animated.View style={[{ flexDirection: "row" }, galleryStyle]}>
                {photos.map((photo, i) => (
                  <Image key={i} source={{ uri: photo }} style={{ width: SCREEN_W, height: 280 }} resizeMode="cover" />
                ))}
              </Animated.View>
            </GestureDetector>
          </View>
        ) : (
          <View style={styles.photoPlaceholder}>
            <Ionicons name="cut" size={48} color={COLORS.gold} />
          </View>
        )}

        <TouchableOpacity style={[styles.backBtn, { top: insets.top + 12 }]} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>

        {photos.length > 1 && (
          <View style={styles.photoDots}>
            {photos.map((_, i) => (
              <View key={i} style={[styles.dot, i === photoIdx && styles.dotActive]} />
            ))}
          </View>
        )}

        <View style={styles.body}>
          <View style={styles.infoRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.salonName}>{displayName}</Text>
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={14} color={COLORS.textMuted} />
                <Text style={styles.locationText}>{salon.city ?? salon.wilaya ?? "—"}</Text>
              </View>
            </View>
            <View style={styles.ratingBox}>
              <Ionicons name="star" size={16} color={COLORS.gold} />
              <Text style={styles.ratingText}>{salon.rating > 0 ? salon.rating.toFixed(1) : "—"}</Text>
              <Text style={styles.reviewsText}>({salon.total_reviews})</Text>
            </View>
          </View>

          {salon.description && <Text style={styles.description}>{salon.description}</Text>}

          {parsedWorkingHours && <WorkingHoursSection workingHours={parsedWorkingHours} />}

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="people-outline" size={18} color={COLORS.gold} />
              <Text style={styles.statValue}>{queueCount}</Text>
              <Text style={styles.statLabel}>في الطابور</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="cut-outline" size={18} color={COLORS.gold} />
              <Text style={styles.statValue}>{services.length}</Text>
              <Text style={styles.statLabel}>خدمة</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="person-outline" size={18} color={COLORS.gold} />
              <Text style={styles.statValue}>{barbers.length}</Text>
              <Text style={styles.statLabel}>حلاق</Text>
            </View>
          </View>

          <View style={styles.tabRow}>
            {(["services", "barbers", "reviews"] as const).map(tab => (
              <TouchableOpacity
                key={tab}
                style={[styles.tabBtn, activeTab === tab && styles.tabBtnActive]}
                onPress={() => setActiveTab(tab)}
              >
                <Text style={[styles.tabBtnText, activeTab === tab && styles.tabBtnTextActive]}>
                  {t(tab)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTab === "services" && (
            <View style={styles.listSection}>
              {services.length === 0 ? (
                <Text style={styles.emptyText}>لا توجد خدمات</Text>
              ) : services.map(s => (
                <View key={s.id} style={styles.serviceRow}>
                  <View style={styles.priceBox}>
                    <Text style={styles.price}>{s.price}</Text>
                    <Text style={styles.currency}>{t("dzd")}</Text>
                  </View>
                  <View style={styles.serviceInfo}>
                    <Text style={styles.serviceName}>{s.name_ar}</Text>
                    <Text style={styles.serviceDur}>{s.duration_minutes} دقيقة</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {activeTab === "barbers" && (
            <View style={styles.listSection}>
              {barbers.length === 0 ? (
                <Text style={styles.emptyText}>لا يوجد حلاقون</Text>
              ) : barbers.map(b => (
                <View key={b.id} style={styles.barberRow}>
                  {b.photo_url ? (
                    <Image source={{ uri: b.photo_url }} style={styles.barberPhoto} />
                  ) : (
                    <View style={[styles.barberPhoto, styles.barberPhotoPlaceholder]}>
                      <Ionicons name="person" size={22} color={COLORS.textMuted} />
                    </View>
                  )}
                  <Text style={styles.barberName}>{b.name_ar ?? b.name}</Text>
                </View>
              ))}
            </View>
          )}

          {activeTab === "reviews" && (
            <View style={styles.listSection}>
              {reviews.length === 0 ? (
                <Text style={styles.emptyText}>لا توجد تقييمات بعد</Text>
              ) : reviews.map(r => (
                <View key={r.id} style={styles.reviewCard}>
                  <View style={styles.reviewHeader}>
                    <View style={styles.starsRow}>
                      {[1, 2, 3, 4, 5].map(s => (
                        <Ionicons key={s} name="star" size={13} color={s <= r.rating ? COLORS.gold : COLORS.surface2} />
                      ))}
                    </View>
                    <Text style={styles.reviewName}>{r.profiles?.full_name ?? "زبون"}</Text>
                  </View>
                  {r.comment && <Text style={styles.reviewText}>{r.comment}</Text>}
                  <Text style={styles.reviewDate}>{new Date(r.created_at).toLocaleDateString("ar-DZ")}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={{ height: 120 }} />
        </View>
      </ScrollView>

      <View style={[styles.bookingBar, { paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity
          style={[styles.bookBtn, styles.bookBtnSecondary]}
          onPress={() => router.push({ pathname: "/booking/queue", params: { salonId: salon.id, salonName: displayName } })}
          activeOpacity={0.85}
        >
          <Ionicons name="people" size={18} color={COLORS.gold} />
          <Text style={[styles.bookBtnText, { color: COLORS.gold }]}>{t("joinQueue")}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.bookBtn}
          onPress={() => router.push({ pathname: "/booking/appointment", params: { salonId: salon.id, salonName: displayName } })}
          activeOpacity={0.85}
        >
          <Ionicons name="calendar" size={18} color="#1A1A24" />
          <Text style={styles.bookBtnText}>{t("makeAppointment")}</Text>
        </TouchableOpacity>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  photoPlaceholder: {
    width: SCREEN_W,
    height: 280,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  backBtn: {
    position: "absolute",
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(15,15,20,0.8)",
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  photoDots: {
    position: "absolute",
    top: 256,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.35)",
  },
  dotActive: { backgroundColor: COLORS.gold, width: 18 },
  body: { padding: 16, gap: 16 },
  infoRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  salonName: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 22,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4, justifyContent: "flex-end", marginTop: 4 },
  locationText: { fontFamily: "Tajawal_400Regular", fontSize: 13, color: COLORS.textMuted },
  ratingBox: {
    backgroundColor: COLORS.goldDim,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: "center",
    gap: 2,
  },
  ratingText: { fontFamily: "Inter_700Bold", fontSize: 18, color: COLORS.gold },
  reviewsText: { fontFamily: "Inter_400Regular", fontSize: 11, color: COLORS.textMuted },
  description: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "right",
    lineHeight: 22,
  },
  statsRow: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    justifyContent: "space-around",
  },
  statItem: { alignItems: "center", gap: 4 },
  statValue: { fontFamily: "Inter_700Bold", fontSize: 20, color: COLORS.textPrimary },
  statLabel: { fontFamily: "Tajawal_400Regular", fontSize: 12, color: COLORS.textMuted },
  tabRow: { flexDirection: "row", gap: 8 },
  tabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabBtnActive: { backgroundColor: COLORS.goldDim, borderColor: COLORS.gold },
  tabBtnText: { fontFamily: "Tajawal_500Medium", fontSize: 13, color: COLORS.textMuted },
  tabBtnTextActive: { color: COLORS.gold, fontFamily: "Tajawal_700Bold" },
  listSection: { gap: 10 },
  emptyText: { fontFamily: "Tajawal_400Regular", fontSize: 14, color: COLORS.textMuted, textAlign: "center", paddingVertical: 24 },
  serviceRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  priceBox: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 2,
    backgroundColor: COLORS.goldDim,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  price: { fontFamily: "Inter_700Bold", fontSize: 16, color: COLORS.gold },
  currency: { fontFamily: "Inter_400Regular", fontSize: 11, color: COLORS.gold },
  serviceInfo: { flex: 1, gap: 2 },
  serviceName: { fontFamily: "Tajawal_700Bold", fontSize: 15, color: COLORS.textPrimary, textAlign: "right" },
  serviceDur: { fontFamily: "Tajawal_400Regular", fontSize: 12, color: COLORS.textMuted, textAlign: "right" },
  barberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  barberPhoto: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.surface2,
  },
  barberPhotoPlaceholder: { alignItems: "center", justifyContent: "center" },
  barberName: {
    flex: 1,
    fontFamily: "Tajawal_700Bold",
    fontSize: 16,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  reviewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  reviewHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  starsRow: { flexDirection: "row", gap: 2 },
  reviewName: { fontFamily: "Tajawal_700Bold", fontSize: 14, color: COLORS.textSecondary },
  reviewText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "right",
    lineHeight: 20,
  },
  reviewDate: { fontFamily: "Inter_400Regular", fontSize: 11, color: COLORS.textMuted, textAlign: "right" },
  bookingBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  bookBtn: {
    flex: 1,
    backgroundColor: COLORS.gold,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  bookBtnSecondary: {
    backgroundColor: COLORS.goldDim,
    borderWidth: 1,
    borderColor: COLORS.gold,
  },
  bookBtnText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: "#1A1A24",
  },
});
