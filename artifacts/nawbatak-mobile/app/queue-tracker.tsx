import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams, Stack } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  interpolate,
  useDerivedValue,
} from "react-native-reanimated";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import type { QueueEntry } from "@/lib/types";

const SIZE = 220;
const STROKE = 14;

function ProgressRing({ progress, color }: { progress: number; color: string }) {
  const animProgress = useSharedValue(0);

  useEffect(() => {
    animProgress.value = withTiming(progress, { duration: 900, easing: Easing.out(Easing.cubic) });
  }, [progress]);

  const ringStyle = useAnimatedStyle(() => {
    const rotation = interpolate(animProgress.value, [0, 1], [-90, 270]);
    return { transform: [{ rotate: `${rotation}deg` }] };
  });

  const arcStyle = useAnimatedStyle(() => {
    return {
      opacity: animProgress.value > 0 ? 1 : 0.2,
    };
  });

  return (
    <View style={{ width: SIZE, height: SIZE, position: "absolute" }}>
      <View style={[styles.ringTrack, { borderColor: COLORS.surface2 }]} />
      <Animated.View style={[styles.ringProgress, { borderColor: color }, ringStyle, arcStyle]} />
    </View>
  );
}

const STATUS_KEY: Record<string, string> = {
  waiting: "statusWaiting",
  in_progress: "statusInProgress",
  done: "statusDone",
  cancelled: "statusCancelled",
  no_show: "statusNoShow",
};

const STATUS_COLORS: Record<string, string> = {
  waiting: COLORS.info,
  in_progress: COLORS.gold,
  done: COLORS.textMuted,
  cancelled: COLORS.error,
  no_show: COLORS.error,
};

export default function QueueTrackerScreen() {
  const { entryId, salonId } = useLocalSearchParams<{ entryId: string; salonId: string }>();
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const [entry, setEntry] = useState<QueueEntry | null>(null);
  const [queueSize, setQueueSize] = useState(0);
  const [loading, setLoading] = useState(true);
  const pulseScale = useSharedValue(1);
  const shimmer = useSharedValue(0);

  useEffect(() => {
    pulseScale.value = withRepeat(
      withSequence(
        withTiming(1.06, { duration: 900, easing: Easing.inOut(Easing.sin) }),
        withTiming(1, { duration: 900, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    shimmer.value = withRepeat(withTiming(1, { duration: 1800 }), -1, true);
  }, []);

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulseScale.value }],
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shimmer.value, [0, 1], [0.6, 1]),
  }));

  const loadEntry = async () => {
    if (!entryId) return;
    const [{ data: e }, { count }] = await Promise.all([
      supabase.from("queue_entries").select("*").eq("id", entryId).single(),
      supabase.from("queue_entries").select("*", { count: "exact", head: true }).eq("salon_id", salonId!).in("status", ["waiting", "in_progress"] as const).eq("queue_date", new Date().toISOString().slice(0, 10)),
    ]);
    if (e) setEntry(e as QueueEntry);
    setQueueSize(count ?? 0);
    setLoading(false);
  };

  useEffect(() => {
    loadEntry();
    if (!salonId) return;
    const channel = supabase
      .channel(`tracker:${salonId}:${entryId}`)
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "queue_entries",
        filter: `salon_id=eq.${salonId}`,
      }, () => { loadEntry(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [entryId, salonId]);

  const position = entry?.position ?? 0;
  const isActive = entry?.status === "in_progress";
  const isDone = entry?.status === "done";
  const statusColor = entry ? (STATUS_COLORS[entry.status] ?? COLORS.textMuted) : COLORS.textMuted;
  const progress = queueSize > 0 ? Math.max(0.02, Math.min(1, 1 - (position - 1) / queueSize)) : 0.02;
  const estimatedWait = Math.max(0, (position - 1) * 15);
  const peopleAhead = Math.max(0, position - 1);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={[styles.container, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.title}>{t("trackQueue")}</Text>
          <View style={styles.livePill}>
            <Animated.View style={[styles.liveDot, shimmerStyle]} />
            <Text style={styles.liveText}>{t("live")}</Text>
          </View>
        </View>

        {loading ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <Animated.View style={[styles.loadingIcon, pulseStyle]}>
              <Ionicons name="cut" size={52} color={COLORS.gold} />
            </Animated.View>
            <Text style={styles.loadingText}>{t("statusWaiting")}...</Text>
          </View>
        ) : (
          <View style={styles.content}>
            <Animated.View style={[styles.ringContainer, isActive && pulseStyle]}>
              <ProgressRing progress={progress} color={statusColor} />
              <View style={[styles.ringInner, { borderColor: statusColor }]}>
                <Text style={styles.ticketLabel}>{t("ticketNumber")}</Text>
                <Text style={[styles.ticketNumber, { color: statusColor }]}>#{position}</Text>
                <View style={[styles.statusChip, { backgroundColor: `${statusColor}22` }]}>
                  <Text style={[styles.statusText, { color: statusColor }]}>
                    {entry ? t(STATUS_KEY[entry.status] ?? "statusWaiting") : "—"}
                  </Text>
                </View>
              </View>
            </Animated.View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Ionicons name="people-outline" size={24} color={COLORS.gold} />
                <Text style={styles.statValue}>{peopleAhead}</Text>
                <Text style={styles.statLabel}>{t("peopleAhead")}</Text>
              </View>
              <View style={[styles.statCard, { borderColor: COLORS.borderGold }]}>
                <Ionicons name="time-outline" size={24} color={COLORS.gold} />
                <Text style={styles.statValue}>{estimatedWait}</Text>
                <Text style={styles.statLabel}>{t("minute")}</Text>
                <Text style={styles.statSubLabel}>{t("estWait")}</Text>
              </View>
            </View>

            {isActive && (
              <Animated.View style={[styles.callBanner, pulseStyle]}>
                <Ionicons name="notifications" size={26} color="#1A1A24" />
                <Text style={styles.callText}>{t("yourTurn")}</Text>
              </Animated.View>
            )}

            {isDone && (
              <View style={[styles.callBanner, { backgroundColor: COLORS.surface }]}>
                <Ionicons name="checkmark-circle" size={26} color={COLORS.success} />
                <Text style={[styles.callText, { color: COLORS.success }]}>{t("serviceCompleted")}</Text>
              </View>
            )}

            <View style={styles.progressInfo}>
              <Text style={styles.progressLabel}>
                {isDone ? t("statusDone") : isActive ? t("statusInProgress") : `${peopleAhead} ${t("queueAhead")}`}
              </Text>
            </View>

            <TouchableOpacity style={styles.doneBtn} onPress={() => router.back()} activeOpacity={0.8}>
              <Text style={styles.doneBtnText}>{t("returnBtn")}</Text>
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
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontFamily: "Tajawal_700Bold", fontSize: 18, color: COLORS.textPrimary },
  livePill: {
    flexDirection: "row", alignItems: "center", gap: 5,
    backgroundColor: "rgba(74,222,128,0.1)", borderRadius: 20,
    borderWidth: 1, borderColor: "rgba(74,222,128,0.3)",
    paddingHorizontal: 10, paddingVertical: 5,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: COLORS.success },
  liveText: { fontFamily: "Tajawal_500Medium", fontSize: 11, color: COLORS.success },
  content: { flex: 1, alignItems: "center", gap: 24 },
  ringContainer: {
    width: SIZE, height: SIZE,
    alignItems: "center", justifyContent: "center",
    borderRadius: SIZE / 2,
    backgroundColor: COLORS.surface,
    borderWidth: STROKE,
    borderColor: "transparent",
  },
  ringTrack: {
    position: "absolute",
    width: SIZE, height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: STROKE,
  },
  ringProgress: {
    position: "absolute",
    width: SIZE, height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: STROKE,
    borderRightColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: "transparent",
  },
  ringInner: {
    width: SIZE - STROKE * 2 - 16, height: SIZE - STROKE * 2 - 16,
    borderRadius: (SIZE - STROKE * 2 - 16) / 2,
    borderWidth: 1.5,
    backgroundColor: COLORS.surface2,
    alignItems: "center", justifyContent: "center",
    gap: 4,
  },
  ticketLabel: { fontFamily: "Tajawal_400Regular", fontSize: 12, color: COLORS.textMuted, textAlign: "center" },
  ticketNumber: { fontFamily: "Inter_700Bold", fontSize: 52, lineHeight: 58 },
  statusChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10, marginTop: 2 },
  statusText: { fontFamily: "Tajawal_700Bold", fontSize: 12 },
  statsRow: { flexDirection: "row", gap: 12, width: "100%" },
  statCard: {
    flex: 1, backgroundColor: COLORS.surface, borderRadius: 16,
    padding: 16, alignItems: "center", gap: 4,
    borderWidth: 1, borderColor: COLORS.border,
  },
  statValue: { fontFamily: "Inter_700Bold", fontSize: 28, color: COLORS.textPrimary },
  statLabel: { fontFamily: "Tajawal_400Regular", fontSize: 12, color: COLORS.textMuted, textAlign: "center" },
  statSubLabel: { fontFamily: "Tajawal_400Regular", fontSize: 11, color: COLORS.textMuted, textAlign: "center" },
  callBanner: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10,
    backgroundColor: COLORS.gold, borderRadius: 16, paddingVertical: 16, paddingHorizontal: 24, width: "100%",
  },
  callText: { fontFamily: "Tajawal_800ExtraBold", fontSize: 18, color: "#1A1A24" },
  progressInfo: { alignItems: "center" },
  progressLabel: { fontFamily: "Tajawal_400Regular", fontSize: 14, color: COLORS.textMuted, textAlign: "center" },
  doneBtn: {
    paddingHorizontal: 40, paddingVertical: 14,
    backgroundColor: COLORS.surface, borderRadius: 14,
    borderWidth: 1, borderColor: COLORS.border, marginTop: "auto",
  },
  doneBtnText: { fontFamily: "Tajawal_700Bold", fontSize: 15, color: COLORS.textMuted },
  loadingIcon: { alignItems: "center", justifyContent: "center", marginBottom: 16 },
  loadingText: { fontFamily: "Tajawal_400Regular", fontSize: 14, color: COLORS.textMuted },
});
