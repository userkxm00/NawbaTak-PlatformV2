import React, { useEffect, useState, useRef } from "react";
import { View, Text, StyleSheet, TouchableOpacity, Animated, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import type { QueueEntry } from "@/lib/types";

const SIZE = 220;
const STROKE = 14;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function ProgressRing({ progress }: { progress: number }) {
  const animVal = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(animVal, {
      toValue: progress,
      duration: 800,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  const strokeDashoffset = animVal.interpolate({
    inputRange: [0, 1],
    outputRange: [CIRCUMFERENCE, 0],
  });

  return (
    <View style={[styles.ring, { width: SIZE, height: SIZE }]}>
      <View style={[styles.ringTrack, { width: SIZE, height: SIZE, borderRadius: SIZE / 2, borderWidth: STROKE, borderColor: COLORS.surface2 }]} />
      <Animated.View
        style={[
          styles.ringProgress,
          {
            width: SIZE,
            height: SIZE,
            borderRadius: SIZE / 2,
            borderWidth: STROKE,
            borderColor: COLORS.gold,
            borderRightColor: "transparent",
            borderBottomColor: "transparent",
            transform: [{ rotate: "-90deg" }],
          }
        ]}
      />
    </View>
  );
}

const STATUS_COLORS: Record<string, string> = {
  waiting: COLORS.info,
  called: COLORS.gold,
  serving: COLORS.success,
  done: COLORS.textMuted,
};

const STATUS_AR: Record<string, string> = {
  waiting: "في الانتظار",
  called: "تم استدعاؤك!",
  serving: "دورك الآن!",
  done: "اكتمل",
  skipped: "تم التخطي",
};

export default function QueueTrackerScreen() {
  const { entryId, salonId } = useLocalSearchParams<{ entryId: string; salonId: string }>();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const [entry, setEntry] = useState<QueueEntry | null>(null);
  const [totalAhead, setTotalAhead] = useState(0);
  const [loading, setLoading] = useState(true);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 800, useNativeDriver: true }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, []);

  const loadEntry = async () => {
    if (!entryId) return;
    const [{ data: e }, { data: ahead }] = await Promise.all([
      supabase.from("queue_entries").select("*").eq("id", entryId).single(),
      supabase.from("queue_entries").select("id", { count: "exact" }).eq("salon_id", salonId!).in("status", ["waiting", "called", "serving"]).eq("queue_date", new Date().toISOString().slice(0, 10)),
    ]);
    if (e) setEntry(e as QueueEntry);
    setTotalAhead(ahead?.length ?? 0);
    setLoading(false);
  };

  useEffect(() => {
    loadEntry();
    if (!salonId) return;
    const channel = supabase
      .channel(`tracker:${salonId}:${entryId}`)
      .on("postgres_changes", {
        event: "UPDATE",
        schema: "public",
        table: "queue_entries",
        filter: `salon_id=eq.${salonId}`,
      }, () => { loadEntry(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [entryId, salonId]);

  const statusColor = entry ? (STATUS_COLORS[entry.status] ?? COLORS.textMuted) : COLORS.textMuted;
  const isCalledOrServing = entry?.status === "called" || entry?.status === "serving";
  const position = entry?.position ?? 0;
  const progress = totalAhead > 0 ? Math.max(0, Math.min(1, 1 - (position - 1) / totalAhead)) : 0;
  const estimatedWait = Math.max(0, (position - 1) * 15);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>{t("trackQueue")}</Text>
          <View style={{ width: 40 }} />
        </View>

        {loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Animated.View style={{ transform: [{ scale: pulseAnim }] }}>
              <Ionicons name="cut" size={48} color={COLORS.gold} />
            </Animated.View>
          </View>
        ) : (
          <View style={styles.content}>
            <Animated.View style={[styles.ringWrap, isCalledOrServing && { transform: [{ scale: pulseAnim }] }]}>
              <View style={[styles.ringInner, { borderColor: statusColor }]}>
                <Text style={[styles.ticketLabel]}>{t("ticketNumber")}</Text>
                <Text style={[styles.ticketNumber, { color: statusColor }]}>#{position}</Text>
                <View style={[styles.statusChip, { backgroundColor: `${statusColor}22` }]}>
                  <Text style={[styles.statusText, { color: statusColor }]}>
                    {entry ? (STATUS_AR[entry.status] ?? entry.status) : "—"}
                  </Text>
                </View>
              </View>
            </Animated.View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Ionicons name="people-outline" size={22} color={COLORS.gold} />
                <Text style={styles.statValue}>{Math.max(0, position - 1)}</Text>
                <Text style={styles.statLabel}>{t("peopleAhead")}</Text>
              </View>
              <View style={[styles.statCard, { borderColor: COLORS.borderGold }]}>
                <Ionicons name="time-outline" size={22} color={COLORS.gold} />
                <Text style={styles.statValue}>{estimatedWait}</Text>
                <Text style={styles.statLabel}>{t("minute")}</Text>
                <Text style={styles.statSubLabel}>{t("estWait")}</Text>
              </View>
            </View>

            {isCalledOrServing && (
              <View style={styles.callBanner}>
                <Ionicons name="notifications" size={24} color="#1A1A24" />
                <Text style={styles.callText}>{entry?.status === "called" ? t("called") : t("yourTurn")}</Text>
              </View>
            )}

            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>مباشر — يتحدث تلقائياً</Text>
            </View>

            <TouchableOpacity style={styles.doneBtn} onPress={() => router.back()} activeOpacity={0.8}>
              <Text style={styles.doneBtnText}>العودة</Text>
            </TouchableOpacity>
          </View>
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
    marginBottom: 32,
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
  title: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  content: { flex: 1, alignItems: "center", gap: 24 },
  ringWrap: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: STROKE,
    borderColor: COLORS.goldDim,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: { position: "absolute" },
  ringTrack: { position: "absolute" },
  ringProgress: { position: "absolute" },
  ringInner: {
    alignItems: "center",
    gap: 4,
    borderWidth: 2,
    borderColor: COLORS.borderGold,
    borderRadius: (SIZE - STROKE * 3) / 2,
    width: SIZE - STROKE * 3,
    height: SIZE - STROKE * 3,
    backgroundColor: COLORS.surface2,
    justifyContent: "center",
  },
  ticketLabel: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  ticketNumber: {
    fontFamily: "Inter_700Bold",
    fontSize: 52,
    lineHeight: 58,
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 4,
  },
  statusText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 12,
  },
  statsRow: { flexDirection: "row", gap: 12, width: "100%" },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  statValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  statSubLabel: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  callBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: COLORS.gold,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    width: "100%",
  },
  callText: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 18,
    color: "#1A1A24",
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.success,
  },
  liveText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 12,
    color: COLORS.textMuted,
  },
  doneBtn: {
    paddingHorizontal: 32,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: "auto",
  },
  doneBtnText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textMuted,
  },
});
