import React, { useRef, useState, useCallback } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, Platform, ActivityIndicator, Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Swipeable, GestureHandlerRootView } from "react-native-gesture-handler";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import type { QueueEntry, Appointment } from "@/lib/types";

type BookingFilter = "active" | "completed" | "cancelled";
type BookingItem =
  | { kind: "queue"; data: QueueEntry & { salons?: { name: string; name_ar: string | null } | null } }
  | { kind: "appointment"; data: Appointment & { salons?: { name: string; name_ar: string | null } | null; services?: { name_ar: string } | null } };

const QUEUE_ACTIVE = ["waiting", "in_progress"] as const;
const QUEUE_DONE = ["done"] as const;
const QUEUE_CANCELLED = ["cancelled", "no_show"] as const;
const APPT_ACTIVE = ["pending", "confirmed"] as const;
const APPT_DONE = ["completed"] as const;
const APPT_CANCELLED = ["cancelled", "no_show"] as const;

const STATUS_KEY: Record<string, string> = {
  waiting: "statusWaiting",
  in_progress: "statusInProgress",
  done: "statusDone",
  pending: "statusPending",
  confirmed: "statusConfirmed",
  completed: "statusCompleted",
  cancelled: "statusCancelled",
  no_show: "statusNoShow",
};
const STATUS_COLOR: Record<string, string> = {
  waiting: "#60A5FA",
  in_progress: "#4ADE80",
  done: COLORS.textMuted,
  pending: "#60A5FA",
  confirmed: "#4ADE80",
  completed: COLORS.textMuted,
  cancelled: COLORS.error,
  no_show: COLORS.error,
};

export default function BookingsScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { user } = useAuth();
  const [filter, setFilter] = useState<BookingFilter>("active");
  const [refreshing, setRefreshing] = useState(false);
  const queryClient = useQueryClient();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 100;

  const { data: items, isLoading } = useQuery<BookingItem[]>({
    queryKey: ["bookings", user?.id, filter],
    queryFn: async () => {
      if (!user) return [];
      const qStatuses = filter === "active" ? QUEUE_ACTIVE : filter === "completed" ? QUEUE_DONE : QUEUE_CANCELLED;
      const aStatuses = filter === "active" ? APPT_ACTIVE : filter === "completed" ? APPT_DONE : APPT_CANCELLED;

      const [{ data: queues }, { data: appts }] = await Promise.all([
        supabase.from("queue_entries").select("*, salons(name, name_ar)").eq("customer_id", user.id).in("status", qStatuses).order("joined_at", { ascending: false }).limit(30),
        supabase.from("appointments").select("*, salons(name, name_ar), services(name_ar)").eq("customer_id", user.id).in("status", aStatuses).order("appointment_datetime", { ascending: false }).limit(30),
      ]);

      const qItems: BookingItem[] = (queues ?? []).map(d => ({ kind: "queue" as const, data: d as unknown as QueueEntry & { salons?: { name: string; name_ar: string | null } | null } }));
      const aItems: BookingItem[] = (appts ?? []).map(d => ({ kind: "appointment" as const, data: d as unknown as Appointment & { salons?: { name: string; name_ar: string | null } | null; services?: { name_ar: string } | null } }));
      return [...qItems, ...aItems].sort((a, b) => {
        const da = a.kind === "queue" ? (a.data as QueueEntry).joined_at : (a.data as Appointment).appointment_datetime;
        const db = b.kind === "queue" ? (b.data as QueueEntry).joined_at : (b.data as Appointment).appointment_datetime;
        return new Date(db).getTime() - new Date(da).getTime();
      });
    },
    enabled: !!user,
  });

  const cancelMutation = useMutation({
    mutationFn: async ({ kind, id }: { kind: "queue" | "appointment"; id: string }) => {
      if (kind === "queue") {
        await supabase.from("queue_entries").update({ status: "cancelled" } as const).eq("id", id);
      } else {
        await supabase.from("appointments").update({ status: "cancelled" } as const).eq("id", id);
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["bookings"] }),
  });

  const handleCancel = (kind: "queue" | "appointment", id: string) => {
    Alert.alert(t("cancelBookingTitle"), t("cancelBookingMsg"), [
      { text: t("cancelNo"), style: "cancel" },
      { text: t("cancelYes"), style: "destructive", onPress: () => cancelMutation.mutate({ kind, id }) },
    ]);
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: ["bookings"] });
    setRefreshing(false);
  }, [queryClient]);

  const renderRightActions = (kind: "queue" | "appointment", id: string) => (
    <TouchableOpacity
      style={styles.swipeAction}
      onPress={() => handleCancel(kind, id)}
      activeOpacity={0.8}
    >
      <Ionicons name="trash-outline" size={20} color="#fff" />
      <Text style={styles.swipeActionText}>{t("cancel")}</Text>
    </TouchableOpacity>
  );

  const renderItem = ({ item }: { item: BookingItem }) => {
    if (item.kind === "queue") {
      const q = item.data as QueueEntry & { salons?: { name: string; name_ar: string | null } | null };
      const salonName = lang === "ar" ? (q.salons?.name_ar ?? q.salons?.name ?? "—") : (q.salons?.name ?? "—");
      return (
        <Swipeable
          renderRightActions={filter === "active" ? () => renderRightActions("queue", q.id) : undefined}
          overshootRight={false}
          friction={2}
        >
          <TouchableOpacity style={styles.card} activeOpacity={0.85}
            onPress={() => filter === "active" ? router.push({ pathname: "/queue-tracker", params: { entryId: q.id, salonId: q.salon_id } }) : undefined}>
            <View style={styles.cardHeader}>
              <View style={styles.kindBadge}>
                <Ionicons name="people-outline" size={12} color={COLORS.gold} />
                <Text style={styles.kindText}>{t("queue")}</Text>
              </View>
              <View style={[styles.statusBadge, { backgroundColor: `${STATUS_COLOR[q.status]}20` }]}>
                <Text style={[styles.statusText, { color: STATUS_COLOR[q.status] }]}>{t(STATUS_KEY[q.status] ?? "statusWaiting")}</Text>
              </View>
            </View>
            <Text style={styles.salonName}>{salonName}</Text>
            <View style={styles.cardMeta}>
              <View style={styles.metaItem}>
                <Ionicons name="ticket-outline" size={13} color={COLORS.textMuted} />
                <Text style={styles.metaText}>{t("ticket")} {q.position}</Text>
              </View>
              <Text style={styles.metaDate}>{new Date(q.joined_at).toLocaleDateString("ar-DZ")}</Text>
            </View>
            {filter === "active" && (
              <View style={styles.trackBtn}>
                <Ionicons name="navigate-outline" size={14} color={COLORS.gold} />
                <Text style={styles.trackBtnText}>{t("trackQueue")}</Text>
              </View>
            )}
          </TouchableOpacity>
        </Swipeable>
      );
    }

    const a = item.data as Appointment & { salons?: { name: string; name_ar: string | null } | null; services?: { name_ar: string } | null };
    const salonName = lang === "ar" ? (a.salons?.name_ar ?? a.salons?.name ?? "—") : (a.salons?.name ?? "—");
    const dt = new Date(a.appointment_datetime);
    return (
      <Swipeable
        renderRightActions={filter === "active" ? () => renderRightActions("appointment", a.id) : undefined}
        overshootRight={false}
        friction={2}
      >
        <TouchableOpacity style={styles.card} activeOpacity={0.85}>
          <View style={styles.cardHeader}>
            <View style={[styles.kindBadge, { backgroundColor: "rgba(96,165,250,0.12)", borderColor: "rgba(96,165,250,0.3)" }]}>
              <Ionicons name="calendar-outline" size={12} color="#60A5FA" />
              <Text style={[styles.kindText, { color: "#60A5FA" }]}>{t("appointment")}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: `${STATUS_COLOR[a.status]}20` }]}>
              <Text style={[styles.statusText, { color: STATUS_COLOR[a.status] }]}>{t(STATUS_KEY[a.status] ?? "statusPending")}</Text>
            </View>
          </View>
          <Text style={styles.salonName}>{salonName}</Text>
          {a.services && <Text style={styles.serviceName}>{a.services.name_ar}</Text>}
          <View style={styles.cardMeta}>
            <View style={styles.metaItem}>
              <Ionicons name="time-outline" size={13} color={COLORS.textMuted} />
              <Text style={styles.metaText}>{a.duration_minutes} {t("minutes")}</Text>
            </View>
            <Text style={styles.metaDate}>
              {dt.toLocaleDateString("ar-DZ")} {dt.toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" })}
            </Text>
          </View>
        </TouchableOpacity>
      </Swipeable>
    );
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <View style={[styles.container]}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <Text style={styles.title}>{t("bookings")}</Text>
        <View style={styles.tabs}>
          {(["active", "completed", "cancelled"] as BookingFilter[]).map(f => (
            <TouchableOpacity key={f} style={[styles.tab, filter === f && styles.tabActive]} onPress={() => setFilter(f)}>
              <Text style={[styles.tabText, filter === f && styles.tabTextActive]}>
                {f === "active" ? t("active") : f === "completed" ? t("completed") : t("cancelled")}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={COLORS.gold} />
        </View>
      ) : (
        <FlatList
          data={items ?? []}
          keyExtractor={(item, i) => `${item.kind}-${item.data.id}-${i}`}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: bottomPad }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.gold} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="calendar-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>{t("noBookings")}</Text>
            </View>
          }
        />
      )}
    </View>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 14,
  },
  title: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 24,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  tabs: { flexDirection: "row", gap: 8 },
  tab: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  tabActive: { backgroundColor: COLORS.goldDim, borderColor: COLORS.gold },
  tabText: { fontFamily: "Tajawal_500Medium", fontSize: 13, color: COLORS.textMuted },
  tabTextActive: { color: COLORS.gold, fontFamily: "Tajawal_700Bold" },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  kindBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.goldDim,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  kindText: { fontFamily: "Tajawal_500Medium", fontSize: 11, color: COLORS.gold },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  statusText: { fontFamily: "Tajawal_700Bold", fontSize: 12 },
  salonName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 17,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  serviceName: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "right",
  },
  cardMeta: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  metaItem: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { fontFamily: "Inter_400Regular", fontSize: 12, color: COLORS.textMuted },
  metaDate: { fontFamily: "Inter_400Regular", fontSize: 12, color: COLORS.textMuted },
  trackBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    backgroundColor: COLORS.goldDim,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  trackBtnText: { fontFamily: "Tajawal_700Bold", fontSize: 14, color: COLORS.gold },
  emptyState: { alignItems: "center", paddingVertical: 80, gap: 12 },
  emptyText: { fontFamily: "Tajawal_400Regular", fontSize: 14, color: COLORS.textMuted },
  swipeAction: {
    backgroundColor: COLORS.error,
    justifyContent: "center",
    alignItems: "center",
    width: 80,
    marginVertical: 0,
    borderRadius: 16,
    gap: 4,
  },
  swipeActionText: { fontFamily: "Tajawal_700Bold", fontSize: 11, color: "#fff" },
});
