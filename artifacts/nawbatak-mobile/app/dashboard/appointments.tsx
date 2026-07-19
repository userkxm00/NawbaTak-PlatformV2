import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Alert,
  RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";

type AppointmentRow = {
  id: string;
  appointment_datetime: string;
  status: "pending" | "confirmed" | "completed" | "cancelled" | "no_show";
  customer_id: string | null;
  duration_minutes: number;
  customer_name?: string;
  service_name?: string;
};

const STATUS_CONFIG: Record<
  string,
  { color: string; bg: string; border: string }
> = {
  pending: {
    color: COLORS.textMuted,
    bg: "rgba(102,102,120,0.1)",
    border: "rgba(102,102,120,0.3)",
  },
  confirmed: {
    color: COLORS.info,
    bg: "rgba(96,165,250,0.1)",
    border: "rgba(96,165,250,0.3)",
  },
  completed: {
    color: COLORS.success,
    bg: "rgba(74,222,128,0.1)",
    border: "rgba(74,222,128,0.3)",
  },
  cancelled: {
    color: COLORS.error,
    bg: "rgba(248,113,113,0.1)",
    border: "rgba(248,113,113,0.3)",
  },
  no_show: {
    color: COLORS.error,
    bg: "rgba(248,113,113,0.1)",
    border: "rgba(248,113,113,0.3)",
  },
};

export default function AppointmentsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const topPad = Platform.OS === "web" ? 16 : insets.top;
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<"all" | "today" | "upcoming">("today");

  // Fetch salon
  const { data: salon } = useQuery({
    queryKey: ["my-salon-appt", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from("salons")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  const today = new Date().toISOString().slice(0, 10);

  // Fetch appointments
  const {
    data: appointments,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["salon-appointments", salon?.id, filter],
    queryFn: async (): Promise<AppointmentRow[]> => {
      if (!salon?.id) return [];
      let q = supabase
        .from("appointments")
        .select("id, appointment_datetime, status, customer_id, duration_minutes, service_id")
        .eq("salon_id", salon.id)
        .order("appointment_datetime", { ascending: true });

      if (filter === "today") {
        q = q
          .gte("appointment_datetime", `${today}T00:00:00`)
          .lte("appointment_datetime", `${today}T23:59:59`);
      } else if (filter === "upcoming") {
        q = q.gte("appointment_datetime", new Date().toISOString());
      }

      const { data, error } = await q.limit(50);
      if (error) throw error;

      // Fetch customer names
      const customerIds = [
        ...new Set(
          (data ?? []).map((a) => a.customer_id).filter(Boolean) as string[]
        ),
      ];
      const serviceIds = [
        ...new Set(
          (data ?? []).map((a: any) => a.service_id).filter(Boolean) as string[]
        ),
      ];

      const [profilesRes, servicesRes] = await Promise.all([
        customerIds.length > 0
          ? supabase
              .from("profiles")
              .select("id, full_name")
              .in("id", customerIds)
          : { data: [] },
        serviceIds.length > 0
          ? supabase
              .from("services")
              .select("id, name_ar")
              .in("id", serviceIds)
          : { data: [] },
      ]);

      const nameMap: Record<string, string> = {};
      for (const p of profilesRes.data ?? []) {
        nameMap[p.id] = p.full_name ?? "—";
      }
      const svcMap: Record<string, string> = {};
      for (const s of servicesRes.data ?? []) {
        svcMap[s.id] = s.name_ar;
      }

      return (data ?? []).map((a: any) => ({
        id: a.id,
        appointment_datetime: a.appointment_datetime,
        status: a.status,
        customer_id: a.customer_id,
        duration_minutes: a.duration_minutes,
        customer_name: a.customer_id ? nameMap[a.customer_id] ?? "—" : "—",
        service_name: a.service_id ? svcMap[a.service_id] ?? "" : "",
      })) as AppointmentRow[];
    },
    enabled: !!salon?.id,
  });

  // Status update mutation
  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: string;
    }) => {
      const { error } = await supabase
        .from("appointments")
        .update({ status })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["salon-appointments"] });
    },
    onError: () => {
      Alert.alert("", t("salonSettingsError"));
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const confirmAction = (id: string, status: string, label: string) => {
    Alert.alert(label, t("appointmentActionConfirm"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("confirm"),
        onPress: () => updateMutation.mutate({ id, status }),
      },
    ]);
  };

  const filters = [
    { key: "today" as const, label: t("filterToday") },
    { key: "upcoming" as const, label: t("filterUpcoming") },
    { key: "all" as const, label: t("filterAll") },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {/* Header */}
      <View style={[st.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={st.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>{t("appointmentsTitle")}</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Filter Tabs */}
      <View style={st.filterRow}>
        {filters.map((f) => (
          <TouchableOpacity
            key={f.key}
            style={[st.filterTab, filter === f.key && st.filterTabActive]}
            onPress={() => setFilter(f.key)}
          >
            <Text
              style={[
                st.filterText,
                filter === f.key && st.filterTextActive,
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color={COLORS.gold} />
        </View>
      ) : (appointments ?? []).length === 0 ? (
        <View style={st.emptyState}>
          <Ionicons
            name="calendar-outline"
            size={48}
            color={COLORS.textMuted}
          />
          <Text style={st.emptyText}>{t("noAppointments")}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={COLORS.gold}
            />
          }
        >
          {(appointments ?? []).map((appt) => {
            const dt = new Date(appt.appointment_datetime);
            const timeStr = dt.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });
            const dateStr = dt.toLocaleDateString();
            const config = STATUS_CONFIG[appt.status] ?? STATUS_CONFIG.pending;
            const isPending = appt.status === "pending";
            const isConfirmed = appt.status === "confirmed";

            return (
              <View key={appt.id} style={st.card}>
                <View style={st.cardTop}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={st.customerName}>{appt.customer_name}</Text>
                    {appt.service_name ? (
                      <Text style={st.serviceName}>{appt.service_name}</Text>
                    ) : null}
                    <View style={st.timeMeta}>
                      <Ionicons
                        name="calendar-outline"
                        size={12}
                        color={COLORS.textMuted}
                      />
                      <Text style={st.timeText}>{dateStr}</Text>
                      <Ionicons
                        name="time-outline"
                        size={12}
                        color={COLORS.gold}
                      />
                      <Text style={st.timeText}>{timeStr}</Text>
                      <Text style={st.durationText}>
                        ({appt.duration_minutes} {t("minutes")})
                      </Text>
                    </View>
                  </View>
                  <View
                    style={[
                      st.statusBadge,
                      {
                        backgroundColor: config.bg,
                        borderColor: config.border,
                      },
                    ]}
                  >
                    <Text style={[st.statusText, { color: config.color }]}>
                      {t(`status${appt.status.charAt(0).toUpperCase() + appt.status.slice(1)}`)}
                    </Text>
                  </View>
                </View>

                {/* Actions */}
                {(isPending || isConfirmed) && (
                  <View style={st.actionsRow}>
                    {isPending && (
                      <TouchableOpacity
                        style={st.confirmBtn}
                        onPress={() =>
                          confirmAction(
                            appt.id,
                            "confirmed",
                            t("confirmAppointment")
                          )
                        }
                        disabled={updateMutation.isPending}
                      >
                        <Ionicons
                          name="checkmark"
                          size={16}
                          color={COLORS.bg}
                        />
                        <Text style={st.confirmBtnText}>
                          {t("confirmAction")}
                        </Text>
                      </TouchableOpacity>
                    )}
                    {isConfirmed && (
                      <TouchableOpacity
                        style={st.completeBtn}
                        onPress={() =>
                          confirmAction(
                            appt.id,
                            "completed",
                            t("completeAppointment")
                          )
                        }
                        disabled={updateMutation.isPending}
                      >
                        <Ionicons
                          name="checkmark-done"
                          size={16}
                          color={COLORS.bg}
                        />
                        <Text style={st.confirmBtnText}>
                          {t("completeAction")}
                        </Text>
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      style={st.cancelBtn}
                      onPress={() =>
                        confirmAction(
                          appt.id,
                          "cancelled",
                          t("cancelAppointmentAction")
                        )
                      }
                      disabled={updateMutation.isPending}
                    >
                      <Ionicons
                        name="close"
                        size={16}
                        color={COLORS.error}
                      />
                      <Text style={st.cancelBtnText}>{t("cancel")}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const st = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  filterRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  filterTab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterTabActive: {
    backgroundColor: COLORS.goldDim,
    borderColor: COLORS.gold,
  },
  filterText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 13,
    color: COLORS.textMuted,
  },
  filterTextActive: {
    color: COLORS.gold,
    fontFamily: "Tajawal_700Bold",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
  },
  emptyText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 15,
    color: COLORS.textMuted,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 10,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  customerName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  serviceName: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 12,
    color: COLORS.gold,
  },
  timeMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  timeText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  durationText: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: COLORS.textMuted,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 11,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 8,
  },
  confirmBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.gold,
    borderRadius: 10,
    paddingVertical: 8,
  },
  completeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: COLORS.success,
    borderRadius: 10,
    paddingVertical: 8,
  },
  confirmBtnText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 12,
    color: COLORS.bg,
  },
  cancelBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    backgroundColor: "rgba(248,113,113,0.1)",
    borderRadius: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.3)",
  },
  cancelBtnText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 12,
    color: COLORS.error,
  },
});
