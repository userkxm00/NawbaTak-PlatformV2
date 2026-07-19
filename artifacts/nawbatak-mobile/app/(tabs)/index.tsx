import React, { useState, useCallback, useEffect } from "react";
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
  Image, RefreshControl, ActivityIndicator, Platform, Switch, ScrollView, Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import type { Salon } from "@/lib/types";

// ─── Types ────────────────────────────────────────────────────────────────────

type QueueEntry = {
  id: string;
  position: number;
  status: "waiting" | "in_progress" | "done" | "cancelled" | "no_show";
  customer_name: string | null;
  customer_phone: string | null;
  joined_at: string;
};

type Appointment = {
  id: string;
  appointment_datetime: string;
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
  customer_id: string | null;
  duration_minutes: number;
};

// ─── Customer discovery feed ──────────────────────────────────────────────────

function SalonCardSkeleton() {
  return (
    <View className="rounded-2xl overflow-hidden border border-white/5" style={styles.card}>
      <View style={[styles.cardImage, { backgroundColor: COLORS.surface2 }]} />
      <View className="p-3 gap-2">
        <View style={{ height: 18, width: "60%", backgroundColor: COLORS.surface2, borderRadius: 6 }} />
        <View style={{ height: 14, width: "40%", backgroundColor: COLORS.surface2, borderRadius: 6 }} />
        <View style={{ height: 14, width: "30%", backgroundColor: COLORS.surface2, borderRadius: 6 }} />
      </View>
    </View>
  );
}

function SalonCard({ salon, queueCount }: { salon: Salon; queueCount: number }) {
  const { lang, t } = useLang();
  const displayName = lang === "ar" ? (salon.name_ar ?? salon.name) : lang === "fr" ? (salon.name_fr ?? salon.name) : salon.name;
  const liveQueue = queueCount > 0;

  return (
    <TouchableOpacity
      className="rounded-2xl overflow-hidden"
      style={styles.card}
      onPress={() => router.push({ pathname: "/salon/[id]", params: { id: salon.id } })}
      activeOpacity={0.85}
    >
      {salon.cover_image ? (
        <Image source={{ uri: salon.cover_image }} style={styles.cardImage} />
      ) : (
        <View className="items-center justify-center" style={[styles.cardImage, { backgroundColor: COLORS.surface2 }]}>
          <Ionicons name="cut" size={32} color={COLORS.gold} />
        </View>
      )}
      <View style={styles.cardBody}>
        <Text style={styles.cardName} numberOfLines={1}>{displayName}</Text>
        <View className="flex-row items-center gap-1 justify-end">
          <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
          <Text style={styles.cardCity}>{salon.city ?? salon.wilaya ?? "—"}</Text>
        </View>
        <View className="flex-row justify-between items-center mt-1">
          <View className="flex-row items-center gap-1">
            <Ionicons name="star" size={12} color={COLORS.gold} />
            <Text style={styles.ratingText}>{salon.rating > 0 ? salon.rating.toFixed(1) : "—"}</Text>
            {salon.total_reviews > 0 && (
              <Text style={styles.reviewCount}>({salon.total_reviews})</Text>
            )}
          </View>
          <View className="flex-row items-center gap-1 px-2 py-1 rounded-lg" style={[styles.queueBadge, liveQueue && styles.queueBadgeLive]}>
            <Ionicons name="people" size={11} color={liveQueue ? COLORS.gold : COLORS.textMuted} />
            <Text style={[styles.queueBadgeText, !liveQueue && { color: COLORS.textMuted }]}>
              {liveQueue ? `${queueCount} ${t("queueLive")}` : t("queueEmpty")}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function CustomerHomeScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { profile } = useAuth();
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [queueCounts, setQueueCounts] = useState<Record<string, number>>({});

  const today = new Date().toISOString().slice(0, 10);
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 100;

  const { data: salons, isLoading, refetch } = useQuery({
    queryKey: ["salons", search],
    queryFn: async (): Promise<Salon[]> => {
      let query = supabase.from("salons").select("*").eq("is_active", true).order("rating", { ascending: false });
      if (search.trim()) query = query.or(`name.ilike.%${search.trim()}%,name_ar.ilike.%${search.trim()}%,name_fr.ilike.%${search.trim()}%`);
      const { data, error } = await query.limit(50);
      if (error) throw error;
      return (data ?? []) as Salon[];
    },
  });

  const fetchQueueCounts = useCallback(async (salonIds: string[]) => {
    if (salonIds.length === 0) return;
    const { data } = await supabase
      .from("queue_entries")
      .select("salon_id")
      .in("salon_id", salonIds)
      .in("status", ["waiting", "in_progress"] as const)
      .eq("queue_date", today);
    const counts: Record<string, number> = {};
    for (const row of data ?? []) {
      counts[row.salon_id] = (counts[row.salon_id] ?? 0) + 1;
    }
    setQueueCounts(counts);
  }, [today]);

  useEffect(() => {
    if (!salons || salons.length === 0) return;
    const salonIds = salons.map(s => s.id);
    fetchQueueCounts(salonIds);
    const channel = supabase
      .channel("home-queue-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "queue_entries" }, () => {
        fetchQueueCounts(salonIds);
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [salons, fetchQueueCounts]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const greeting = profile?.full_name ? `${t("greeting")}، ${profile.full_name.split(" ")[0]}` : t("greeting");

  return (
    <View className="flex-1" style={{ backgroundColor: COLORS.bg }}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <View className="flex-row justify-between items-start">
          <View style={styles.goldDot}>
            <Ionicons name="cut" size={20} color={COLORS.gold} />
          </View>
          <View>
            <Text style={styles.greeting}>{greeting}</Text>
            <Text style={styles.subtitle}>{t("discoverSalons")}</Text>
          </View>
        </View>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={t("searchPlaceholder")}
            placeholderTextColor={COLORS.textMuted}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {isLoading ? (
        <View className="flex-1 p-4 gap-3">
          {[1, 2, 3].map(i => <SalonCardSkeleton key={i} />)}
        </View>
      ) : (
        <FlatList
          data={salons ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <SalonCard salon={item} queueCount={queueCounts?.[item.id] ?? 0} />}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: bottomPad }}
          showsVerticalScrollIndicator={false}
          scrollEnabled
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.gold} />
          }
          ListEmptyComponent={
            <View className="items-center justify-center py-20 gap-3">
              <Ionicons name="cut-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>{t("noSalons")}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

// ─── Barber Dashboard ─────────────────────────────────────────────────────────

function StatCard({ icon, label, value, color }: { icon: React.ComponentProps<typeof Ionicons>["name"]; label: string; value: string | number; color?: string }) {
  return (
    <View style={dashStyles.statCard}>
      <Ionicons name={icon} size={22} color={color ?? COLORS.gold} />
      <Text style={dashStyles.statValue}>{value}</Text>
      <Text style={dashStyles.statLabel}>{label}</Text>
    </View>
  );
}

function QueueRow({ entry, showCallNext, onCallNext, onMarkServed, isActioning }: {
  entry: QueueEntry;
  showCallNext: boolean;
  onCallNext: (id: string) => void;
  onMarkServed: (id: string) => void;
  isActioning: boolean;
}) {
  const { t } = useLang();
  const isInProgress = entry.status === "in_progress";

  return (
    <View style={dashStyles.queueRow}>
      <View style={[dashStyles.positionBadge, isInProgress && dashStyles.positionBadgeActive]}>
        {isInProgress ? (
          <Ionicons name="cut" size={14} color={COLORS.bg} />
        ) : (
          <Text style={dashStyles.positionText}>#{entry.position}</Text>
        )}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={dashStyles.customerName} numberOfLines={1}>
          {entry.customer_name ?? "—"}
        </Text>
        {entry.customer_phone ? (
          <Text style={dashStyles.customerPhone}>{entry.customer_phone}</Text>
        ) : null}
        <Text style={[dashStyles.queueStatusText, isInProgress && { color: COLORS.gold }]}>
          {isInProgress ? t("beingServed") : t("waitingInQueue")}
        </Text>
      </View>
      {isInProgress && (
        <TouchableOpacity
          style={dashStyles.actionBtn}
          onPress={() => onMarkServed(entry.id)}
          disabled={isActioning}
          activeOpacity={0.8}
        >
          {isActioning ? (
            <ActivityIndicator size="small" color={COLORS.bg} />
          ) : (
            <Text style={dashStyles.actionBtnText}>{t("markServed")}</Text>
          )}
        </TouchableOpacity>
      )}
      {!isInProgress && showCallNext && (
        <TouchableOpacity
          style={[dashStyles.actionBtn, dashStyles.actionBtnOutline]}
          onPress={() => onCallNext(entry.id)}
          disabled={isActioning}
          activeOpacity={0.8}
        >
          {isActioning ? (
            <ActivityIndicator size="small" color={COLORS.gold} />
          ) : (
            <Text style={[dashStyles.actionBtnText, { color: COLORS.gold }]}>{t("callNext")}</Text>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

function AppointmentRow({ appt }: { appt: Appointment }) {
  const { t } = useLang();
  const dt = new Date(appt.appointment_datetime);
  const timeStr = dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  const statusColor: Record<string, string> = {
    pending: COLORS.textMuted,
    confirmed: COLORS.info,
    completed: COLORS.success,
    cancelled: COLORS.error,
    no_show: COLORS.error,
  };

  const statusKey: Record<string, string> = {
    pending: "statusPending",
    confirmed: "statusConfirmed",
    completed: "statusCompleted",
    cancelled: "statusCancelled",
    no_show: "statusNoShow",
  };

  return (
    <View style={dashStyles.apptRow}>
      <View style={dashStyles.apptTime}>
        <Ionicons name="time-outline" size={14} color={COLORS.gold} />
        <Text style={dashStyles.apptTimeText}>{timeStr}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={dashStyles.apptDuration}>{appt.duration_minutes} {t("minutes")}</Text>
      </View>
      <View style={[dashStyles.apptStatusBadge, { borderColor: statusColor[appt.status] ?? COLORS.border }]}>
        <Text style={[dashStyles.apptStatusText, { color: statusColor[appt.status] ?? COLORS.textMuted }]}>
          {t(statusKey[appt.status] ?? appt.status)}
        </Text>
      </View>
    </View>
  );
}

function BarberDashboard() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const tRef = React.useRef(t);
  tRef.current = t;
  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 100;
  const today = new Date().toISOString().slice(0, 10);
  const [actioningId, setActioningId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { data: salon, isLoading: salonLoading, refetch: refetchSalon } = useQuery({
    queryKey: ["my-salon", user?.id],
    queryFn: async (): Promise<Salon | null> => {
      if (!user?.id) return null;
      const { data, error } = await supabase
        .from("salons")
        .select("*")
        .eq("owner_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data as Salon | null;
    },
    enabled: !!user?.id,
  });

  const { data: queueEntries, refetch: refetchQueue } = useQuery({
    queryKey: ["barber-queue", salon?.id, today],
    queryFn: async (): Promise<QueueEntry[]> => {
      if (!salon?.id) return [];
      const { data, error } = await supabase
        .from("queue_entries")
        .select("id, position, status, customer_name, customer_phone, joined_at")
        .eq("salon_id", salon.id)
        .eq("queue_date", today)
        .in("status", ["waiting", "in_progress"])
        .order("position", { ascending: true });
      if (error) throw error;
      return (data ?? []) as QueueEntry[];
    },
    enabled: !!salon?.id,
  });

  const { data: appointments, refetch: refetchAppointments } = useQuery({
    queryKey: ["barber-appointments", salon?.id, today],
    queryFn: async (): Promise<Appointment[]> => {
      if (!salon?.id) return [];
      const { data, error } = await supabase
        .from("appointments")
        .select("id, appointment_datetime, status, customer_id, duration_minutes")
        .eq("salon_id", salon.id)
        .gte("appointment_datetime", `${today}T00:00:00`)
        .lte("appointment_datetime", `${today}T23:59:59`)
        .order("appointment_datetime", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Appointment[];
    },
    enabled: !!salon?.id,
  });

  const toggleActiveMutation = useMutation({
    mutationFn: async (newValue: boolean) => {
      if (!salon?.id) return;
      const { error } = await supabase
        .from("salons")
        .update({ is_active: newValue })
        .eq("id", salon.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-salon", user?.id] });
    },
    onError: () => {
      Alert.alert("", tRef.current("toggleError"));
    },
  });

  useEffect(() => {
    if (!salon?.id) return;
    const channel = supabase
      .channel("barber-queue-realtime")
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "queue_entries",
        filter: `salon_id=eq.${salon.id}`,
      }, () => { refetchQueue(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [salon?.id, refetchQueue]);

  const handleCallNext = useCallback(async (entryId: string) => {
    setActioningId(entryId);
    try {
      const { error } = await supabase
        .from("queue_entries")
        .update({ status: "in_progress", called_at: new Date().toISOString() })
        .eq("id", entryId);
      if (error) throw error;
      await refetchQueue();
    } catch {
      Alert.alert("", tRef.current("queueCallError"));
    } finally {
      setActioningId(null);
    }
  }, [refetchQueue]);

  const handleMarkServed = useCallback(async (entryId: string) => {
    if (!salon?.id) return;
    setActioningId(entryId);
    try {
      const { error } = await supabase.rpc("advance_queue", {
        p_salon_id: salon.id,
        p_current_id: entryId,
      });
      if (error) throw error;
      await refetchQueue();
    } catch {
      Alert.alert("", tRef.current("queueServeError"));
    } finally {
      setActioningId(null);
    }
  }, [salon?.id, refetchQueue]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refetchSalon(), refetchQueue(), refetchAppointments()]);
    setRefreshing(false);
  }, [refetchSalon, refetchQueue, refetchAppointments]);

  const salonName = salon
    ? (lang === "ar" ? (salon.name_ar ?? salon.name) : lang === "fr" ? (salon.name_fr ?? salon.name) : salon.name)
    : null;

  const waitingEntries = (queueEntries ?? []).filter(e => e.status === "waiting");
  const inProgressEntries = (queueEntries ?? []).filter(e => e.status === "in_progress");
  const waitingCount = waitingEntries.length;
  const inProgressCount = inProgressEntries.length;
  const todayApptCount = (appointments ?? []).length;
  const hasInProgress = inProgressCount > 0;

  const firstWaitingId = waitingEntries[0]?.id ?? null;

  if (salonLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={COLORS.gold} />
      </View>
    );
  }

  if (!salon) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center", gap: 16, padding: 32 }}>
        <Ionicons name="cut-outline" size={56} color={COLORS.textMuted} />
        <Text style={{ fontFamily: "Tajawal_700Bold", fontSize: 18, color: COLORS.textPrimary, textAlign: "center" }}>
          {t("noSalonYet")}
        </Text>
        <TouchableOpacity
          style={dashStyles.setupBtn}
          onPress={() => router.push("/(setup)/salon-setup")}
          activeOpacity={0.85}
        >
          <Text style={dashStyles.setupBtnText}>{t("goSetupSalon")}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <View style={[dashStyles.header, { paddingTop: topPad + 16 }]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={dashStyles.goldDot}>
              <Ionicons name="cut" size={20} color={COLORS.gold} />
            </View>
            <View>
              <Text style={dashStyles.salonName} numberOfLines={1}>{salonName}</Text>
              <Text style={dashStyles.headerSub}>{t("mySalon")}</Text>
            </View>
          </View>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Text style={[dashStyles.toggleLabel, { color: salon.is_active ? COLORS.success : COLORS.textMuted }]}>
              {salon.is_active ? t("salonToggleActive") : t("salonToggleInactive")}
            </Text>
            <Switch
              value={salon.is_active}
              onValueChange={(val) => toggleActiveMutation.mutate(val)}
              trackColor={{ false: COLORS.surface2, true: "rgba(74,222,128,0.3)" }}
              thumbColor={salon.is_active ? COLORS.success : COLORS.textMuted}
              ios_backgroundColor={COLORS.surface2}
            />
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: bottomPad }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.gold} />
        }
      >
        <View style={{ flexDirection: "row", gap: 10 }}>
          <StatCard icon="people" label={t("dashboardWaiting")} value={waitingCount} />
          <StatCard
            icon="cut"
            label={t("beingServed")}
            value={inProgressCount}
            color={inProgressCount > 0 ? COLORS.gold : COLORS.textMuted}
          />
          <StatCard icon="calendar" label={t("dashboardTodayAppt")} value={todayApptCount} color={COLORS.info} />
        </View>

        {/* Dashboard Quick Menu */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10, paddingVertical: 2 }}
        >
          {([
            { icon: "analytics" as const, label: t("menuAnalytics"), route: "/dashboard/analytics", color: COLORS.gold },
            { icon: "cut" as const, label: t("menuServices"), route: "/dashboard/services", color: "#60A5FA" },
            { icon: "star" as const, label: t("menuReviews"), route: "/dashboard/reviews", color: "#FB923C" },
            { icon: "calendar" as const, label: t("menuAppointments"), route: "/dashboard/appointments", color: "#4ADE80" },
            { icon: "people" as const, label: t("menuStaff"), route: "/dashboard/staff", color: "#A78BFA" },
            { icon: "diamond" as const, label: t("menuSubscription"), route: "/dashboard/subscription", color: "#F472B6" },
          ] as const).map((item) => (
            <TouchableOpacity
              key={item.route}
              style={{
                alignItems: "center",
                gap: 6,
                backgroundColor: COLORS.surface,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: COLORS.border,
                paddingVertical: 12,
                paddingHorizontal: 16,
                minWidth: 80,
              }}
              onPress={() => router.push(item.route as any)}
              activeOpacity={0.8}
            >
              <View style={{
                width: 36, height: 36, borderRadius: 18,
                backgroundColor: `${item.color}20`,
                alignItems: "center", justifyContent: "center",
              }}>
                <Ionicons name={item.icon} size={18} color={item.color} />
              </View>
              <Text style={{
                fontFamily: "Tajawal_500Medium",
                fontSize: 11,
                color: COLORS.textSecondary,
                textAlign: "center",
              }}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={dashStyles.section}>
          <View style={dashStyles.sectionHeader}>
            <Ionicons name="people" size={16} color={COLORS.gold} />
            <Text style={dashStyles.sectionTitle}>{t("liveQueueTitle")}</Text>
            {(waitingCount + inProgressCount) > 0 && (
              <View style={dashStyles.countBadge}>
                <Text style={dashStyles.countBadgeText}>{waitingCount + inProgressCount}</Text>
              </View>
            )}
          </View>

          {(queueEntries ?? []).length === 0 ? (
            <View style={dashStyles.emptyBox}>
              <Ionicons name="checkmark-circle-outline" size={32} color={COLORS.textMuted} />
              <Text style={dashStyles.emptyText}>{t("noQueue")}</Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {(queueEntries ?? []).map((entry) => (
                <QueueRow
                  key={entry.id}
                  entry={entry}
                  showCallNext={!hasInProgress && entry.id === firstWaitingId}
                  onCallNext={handleCallNext}
                  onMarkServed={handleMarkServed}
                  isActioning={actioningId === entry.id}
                />
              ))}
            </View>
          )}
        </View>

        <View style={dashStyles.section}>
          <View style={dashStyles.sectionHeader}>
            <Ionicons name="calendar" size={16} color={COLORS.info} />
            <Text style={dashStyles.sectionTitle}>{t("todayAppointments")}</Text>
            {todayApptCount > 0 && (
              <View style={[dashStyles.countBadge, { backgroundColor: "rgba(96,165,250,0.15)", borderColor: "rgba(96,165,250,0.3)" }]}>
                <Text style={[dashStyles.countBadgeText, { color: COLORS.info }]}>{todayApptCount}</Text>
              </View>
            )}
          </View>

          {(appointments ?? []).length === 0 ? (
            <View style={dashStyles.emptyBox}>
              <Ionicons name="calendar-outline" size={32} color={COLORS.textMuted} />
              <Text style={dashStyles.emptyText}>{t("noAppointmentsToday")}</Text>
            </View>
          ) : (
            <View style={{ gap: 8 }}>
              {(appointments ?? []).map((appt) => (
                <AppointmentRow key={appt.id} appt={appt} />
              ))}
            </View>
          )}
        </View>

        <TouchableOpacity
          style={dashStyles.settingsBtn}
          onPress={() => router.push("/salon-settings")}
          activeOpacity={0.85}
        >
          <Ionicons name="settings-outline" size={18} color={COLORS.gold} />
          <Text style={dashStyles.settingsBtnText}>{t("salonSettingsBtn")}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

// ─── Home Screen — role router, no per-role hooks ─────────────────────────────

export default function HomeScreen() {
  const { profile, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bg, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={COLORS.gold} />
      </View>
    );
  }

  if (profile?.role === "barber") {
    return <BarberDashboard />;
  }

  return <CustomerHomeScreen />;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  greeting: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 22,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  subtitle: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "right",
    marginTop: 2,
  },
  goldDot: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.goldDim,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Tajawal_400Regular",
    fontSize: 15,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardImage: {
    width: "100%",
    height: 180,
    backgroundColor: COLORS.surface2,
  },
  cardBody: { padding: 14, gap: 6 },
  cardName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 17,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  cardCity: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "right",
  },
  ratingText: { fontFamily: "Inter_400Regular", fontSize: 13, color: COLORS.textSecondary },
  reviewCount: { fontFamily: "Inter_400Regular", fontSize: 11, color: COLORS.textMuted },
  queueBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  queueBadgeLive: {
    backgroundColor: COLORS.goldDim,
    borderColor: COLORS.borderGold,
  },
  queueBadgeText: { fontFamily: "Tajawal_500Medium", fontSize: 11, color: COLORS.gold },
  emptyText: { fontFamily: "Tajawal_400Regular", fontSize: 15, color: COLORS.textMuted },
});

const dashStyles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  goldDot: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.goldDim,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
    alignItems: "center",
    justifyContent: "center",
  },
  salonName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 18,
    color: COLORS.textPrimary,
    maxWidth: 180,
  },
  headerSub: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 12,
    color: COLORS.textMuted,
  },
  toggleLabel: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 13,
  },
  statCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    alignItems: "center",
    gap: 6,
  },
  statValue: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 22,
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sectionTitle: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textPrimary,
    flex: 1,
  },
  countBadge: {
    backgroundColor: COLORS.goldDim,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  countBadgeText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 12,
    color: COLORS.gold,
  },
  emptyBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 24,
    gap: 8,
  },
  emptyText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  queueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface2,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  positionBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  positionBadgeActive: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.gold,
  },
  positionText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  customerName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  customerPhone: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  queueStatusText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  actionBtn: {
    backgroundColor: COLORS.gold,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
    minWidth: 90,
    alignItems: "center",
  },
  actionBtnOutline: {
    backgroundColor: COLORS.goldDim,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  actionBtnText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 12,
    color: COLORS.bg,
  },
  apptRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  apptTime: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  apptTimeText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: COLORS.gold,
  },
  apptDuration: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  apptStatusBadge: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  apptStatusText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 11,
  },
  setupBtn: {
    backgroundColor: COLORS.gold,
    borderRadius: 14,
    paddingHorizontal: 28,
    paddingVertical: 14,
    alignItems: "center",
  },
  setupBtnText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 16,
    color: COLORS.bg,
  },
  settingsBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
    paddingVertical: 14,
  },
  settingsBtnText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.gold,
  },
});
