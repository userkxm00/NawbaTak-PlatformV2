import React, { useState, useEffect } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, ScrollView, TextInput, Platform,
} from "react-native";
import Animated, {
  useSharedValue, useAnimatedStyle, withSequence, withTiming, withSpring, Easing,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams, Stack } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import type { Barber } from "@/lib/types";

export default function QueueBookingScreen() {
  const { salonId, salonName } = useLocalSearchParams<{ salonId: string; salonName: string }>();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { user, profile } = useAuth();
  const [selectedBarber, setSelectedBarber] = useState<string | null>(null);
  const [guestName, setGuestName] = useState(profile?.full_name ?? "");
  const [guestPhone, setGuestPhone] = useState(profile?.phone ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ position: number; id: string } | null>(null);
  const ticketScale = useSharedValue(0.3);
  const ticketOpacity = useSharedValue(0);

  const ticketStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ticketScale.value }],
    opacity: ticketOpacity.value,
  }));

  useEffect(() => {
    if (result) {
      ticketOpacity.value = withTiming(1, { duration: 300 });
      ticketScale.value = withSequence(
        withSpring(1.15, { damping: 6, stiffness: 180 }),
        withSpring(1.0, { damping: 10, stiffness: 120 })
      );
    }
  }, [result]);

  const { data: barbers } = useQuery<Barber[]>({
    queryKey: ["barbers", salonId],
    queryFn: async () => {
      const { data } = await supabase.from("barbers").select("*").eq("salon_id", salonId!).eq("is_active", true);
      return (data ?? []) as Barber[];
    },
    enabled: !!salonId,
  });

  const handleJoin = async () => {
    if (!salonId) return;
    setSubmitting(true);

    const today = new Date().toISOString().slice(0, 10);
    const { data: existing } = await supabase.from("queue_entries").select("id, position").eq("salon_id", salonId).in("status", ["waiting", "in_progress"] as const).eq("queue_date", today).order("position", { ascending: false }).limit(1);
    const nextPos = ((existing?.[0] as { position: number } | undefined)?.position ?? 0) + 1;

    const { data: entry, error } = await supabase.from("queue_entries").insert({
      salon_id: salonId,
      customer_id: user?.id ?? null,
      customer_name: guestName.trim() || null,
      customer_phone: guestPhone.trim() || null,
      barber_id: selectedBarber,
      status: "waiting" as const,
      queue_date: today,
      position: nextPos,
    }).select().single();

    setSubmitting(false);
    if (error) {
      console.error("Queue join error:", error);
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setResult({ position: nextPos, id: (entry as { id: string }).id });
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>{t("joinQueue")}</Text>
          <View style={{ width: 40 }} />
        </View>

        {result ? (
          <View style={styles.successWrap}>
            <Animated.View style={[styles.ticketCard, ticketStyle]}>
              <Ionicons name="checkmark-circle" size={56} color={COLORS.success} />
              <Text style={styles.successTitle}>{t("queueSuccess")}</Text>
              <Text style={styles.salonLabel}>{salonName}</Text>
              <View style={styles.divider} />
              <Text style={styles.ticketLabel}>{t("ticketNumber")}</Text>
              <Text style={styles.ticketNum}>#{result.position}</Text>
            </Animated.View>
            <TouchableOpacity
              style={styles.trackBtn}
              onPress={() => router.replace({ pathname: "/queue-tracker", params: { entryId: result.id, salonId: salonId! } })}
              activeOpacity={0.85}
            >
              <Ionicons name="navigate-outline" size={18} color="#1A1A24" />
              <Text style={styles.trackBtnText}>{t("trackQueue")}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
              <Text style={styles.backBtnText}>العودة للصالون</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 20, paddingBottom: 24 }}>
            <View style={styles.section}>
              <Text style={styles.sectionLabel}>{salonName}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("name")}</Text>
              <TextInput
                style={styles.input}
                value={guestName}
                onChangeText={setGuestName}
                placeholder="اسمك"
                placeholderTextColor={COLORS.textMuted}
                textAlign="right"
              />
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>{t("phone")}</Text>
              <TextInput
                style={styles.input}
                value={guestPhone}
                onChangeText={setGuestPhone}
                placeholder="+213 ..."
                placeholderTextColor={COLORS.textMuted}
                keyboardType="phone-pad"
                textAlign="left"
              />
            </View>

            {barbers && barbers.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>{t("selectBarber")}</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  <TouchableOpacity
                    style={[styles.barberChip, !selectedBarber && styles.barberChipActive]}
                    onPress={() => setSelectedBarber(null)}
                  >
                    <Ionicons name="person-outline" size={14} color={!selectedBarber ? COLORS.gold : COLORS.textMuted} />
                    <Text style={[styles.barberChipText, !selectedBarber && styles.barberChipTextActive]}>{t("any")}</Text>
                  </TouchableOpacity>
                  {barbers.map(b => (
                    <TouchableOpacity
                      key={b.id}
                      style={[styles.barberChip, selectedBarber === b.id && styles.barberChipActive]}
                      onPress={() => setSelectedBarber(b.id)}
                    >
                      <Text style={[styles.barberChipText, selectedBarber === b.id && styles.barberChipTextActive]}>
                        {b.name_ar ?? b.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            <TouchableOpacity
              style={[styles.joinBtn, submitting && { opacity: 0.6 }]}
              onPress={handleJoin}
              disabled={submitting}
              activeOpacity={0.85}
            >
              {submitting ? <ActivityIndicator color="#1A1A24" /> : (
                <>
                  <Ionicons name="people" size={18} color="#1A1A24" />
                  <Text style={styles.joinBtnText}>{t("joinQueue")}</Text>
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
    marginBottom: 24,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontFamily: "Tajawal_700Bold", fontSize: 18, color: COLORS.textPrimary },
  section: { gap: 8 },
  sectionLabel: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 18,
    color: COLORS.gold,
    textAlign: "center",
  },
  sectionTitle: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: "right",
  },
  input: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontFamily: "Tajawal_400Regular",
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  barberChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  barberChipActive: { backgroundColor: COLORS.goldDim, borderColor: COLORS.gold },
  barberChipText: { fontFamily: "Tajawal_500Medium", fontSize: 13, color: COLORS.textMuted },
  barberChipTextActive: { color: COLORS.gold, fontFamily: "Tajawal_700Bold" },
  joinBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: COLORS.gold,
    borderRadius: 16,
    paddingVertical: 16,
    marginTop: 8,
  },
  joinBtnText: { fontFamily: "Tajawal_800ExtraBold", fontSize: 17, color: "#1A1A24" },
  successWrap: { flex: 1, alignItems: "center", gap: 16 },
  ticketCard: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 32,
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
    marginTop: 16,
  },
  successTitle: { fontFamily: "Tajawal_800ExtraBold", fontSize: 22, color: COLORS.textPrimary, textAlign: "center" },
  salonLabel: { fontFamily: "Tajawal_400Regular", fontSize: 15, color: COLORS.textMuted, textAlign: "center" },
  divider: { height: 1, width: "80%", backgroundColor: COLORS.border },
  ticketLabel: { fontFamily: "Tajawal_400Regular", fontSize: 13, color: COLORS.textMuted },
  ticketNum: { fontFamily: "Inter_700Bold", fontSize: 64, color: COLORS.gold },
  trackBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.gold,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 32,
    width: "100%",
  },
  trackBtnText: { fontFamily: "Tajawal_700Bold", fontSize: 16, color: "#1A1A24" },
  backBtn: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    width: "100%",
    alignItems: "center",
  },
  backBtnText: { fontFamily: "Tajawal_500Medium", fontSize: 14, color: COLORS.textMuted },
});
