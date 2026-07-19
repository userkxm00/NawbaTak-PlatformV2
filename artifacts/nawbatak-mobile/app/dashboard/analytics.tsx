import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Dimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { Svg, Rect, Text as SvgText, Circle, G } from "react-native-svg";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";

const SCREEN_W = Dimensions.get("window").width;
const CHART_W = SCREEN_W - 64;
const CHART_H = 200;
const BAR_GAP = 4;

type DayStat = { day: string; label: string; count: number };
type ServiceStat = { name: string; count: number; color: string };

const SERVICE_COLORS = [
  "#C9982A",
  "#60A5FA",
  "#4ADE80",
  "#F87171",
  "#A78BFA",
  "#FB923C",
  "#F472B6",
  "#38BDF8",
];

export default function AnalyticsScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { user } = useAuth();
  const topPad = Platform.OS === "web" ? 16 : insets.top;

  // Fetch salon
  const { data: salon } = useQuery({
    queryKey: ["my-salon-analytics", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from("salons")
        .select("id, name, name_ar")
        .eq("owner_id", user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  // Weekly queue stats
  const { data: weeklyData, isLoading: weekLoading } = useQuery({
    queryKey: ["analytics-weekly", salon?.id],
    queryFn: async (): Promise<DayStat[]> => {
      if (!salon?.id) return [];
      const days: DayStat[] = [];
      const dayNames =
        lang === "ar"
          ? ["أحد", "إثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة", "سبت"]
          : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().slice(0, 10);
        const { count } = await supabase
          .from("queue_entries")
          .select("*", { count: "exact", head: true })
          .eq("salon_id", salon.id)
          .eq("queue_date", dateStr)
          .eq("status", "done");
        days.push({
          day: dateStr,
          label: dayNames[d.getDay()],
          count: count ?? 0,
        });
      }
      return days;
    },
    enabled: !!salon?.id,
  });

  // Top services
  const { data: serviceData, isLoading: svcLoading } = useQuery({
    queryKey: ["analytics-services", salon?.id],
    queryFn: async (): Promise<ServiceStat[]> => {
      if (!salon?.id) return [];
      const { data: appointments } = await supabase
        .from("appointments")
        .select("service_id")
        .eq("salon_id", salon.id)
        .eq("status", "completed");

      if (!appointments || appointments.length === 0) return [];

      const serviceCounts: Record<string, number> = {};
      for (const a of appointments) {
        if (a.service_id) {
          serviceCounts[a.service_id] =
            (serviceCounts[a.service_id] ?? 0) + 1;
        }
      }

      const serviceIds = Object.keys(serviceCounts);
      if (serviceIds.length === 0) return [];

      const { data: services } = await supabase
        .from("services")
        .select("id, name_ar, name_en, name_fr")
        .in("id", serviceIds);

      return (services ?? [])
        .map((s, i) => ({
          name:
            lang === "ar"
              ? s.name_ar
              : lang === "fr"
              ? s.name_fr ?? s.name_ar
              : s.name_en ?? s.name_ar,
          count: serviceCounts[s.id] ?? 0,
          color: SERVICE_COLORS[i % SERVICE_COLORS.length],
        }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6);
    },
    enabled: !!salon?.id,
  });

  const maxCount = Math.max(...(weeklyData ?? []).map((d) => d.count), 1);
  const totalServices = (serviceData ?? []).reduce(
    (sum, s) => sum + s.count,
    0
  );

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {/* Header */}
      <View style={[s.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>{t("analyticsTitle")}</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Weekly Queue Chart */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <Ionicons name="bar-chart" size={16} color={COLORS.gold} />
            <Text style={s.cardTitle}>{t("weeklyCustomers")}</Text>
          </View>

          {weekLoading ? (
            <ActivityIndicator
              size="small"
              color={COLORS.gold}
              style={{ paddingVertical: 40 }}
            />
          ) : (weeklyData ?? []).length === 0 ||
            (weeklyData ?? []).every((d) => d.count === 0) ? (
            <View style={s.emptyChart}>
              <Ionicons
                name="analytics-outline"
                size={32}
                color={COLORS.textMuted}
              />
              <Text style={s.emptyText}>{t("noAnalyticsData")}</Text>
            </View>
          ) : (
            <View style={{ alignItems: "center" }}>
              <Svg width={CHART_W} height={CHART_H + 30}>
                {(weeklyData ?? []).map((d, i) => {
                  const barW =
                    (CHART_W - BAR_GAP * (weeklyData!.length - 1)) /
                    weeklyData!.length;
                  const barH = (d.count / maxCount) * (CHART_H - 30);
                  const x = i * (barW + BAR_GAP);
                  const y = CHART_H - 30 - barH;
                  return (
                    <G key={d.day}>
                      <Rect
                        x={x}
                        y={y}
                        width={barW}
                        height={barH || 2}
                        rx={6}
                        fill={COLORS.gold}
                        opacity={0.85}
                      />
                      {d.count > 0 && (
                        <SvgText
                          x={x + barW / 2}
                          y={y - 6}
                          fill={COLORS.textPrimary}
                          fontSize={11}
                          fontWeight="bold"
                          textAnchor="middle"
                        >
                          {d.count}
                        </SvgText>
                      )}
                      <SvgText
                        x={x + barW / 2}
                        y={CHART_H + 6}
                        fill={COLORS.textMuted}
                        fontSize={10}
                        textAnchor="middle"
                      >
                        {d.label}
                      </SvgText>
                    </G>
                  );
                })}
              </Svg>
            </View>
          )}
        </View>

        {/* Top Services */}
        <View style={s.card}>
          <View style={s.cardHeader}>
            <Ionicons name="cut" size={16} color={COLORS.info} />
            <Text style={s.cardTitle}>{t("topServices")}</Text>
          </View>

          {svcLoading ? (
            <ActivityIndicator
              size="small"
              color={COLORS.gold}
              style={{ paddingVertical: 40 }}
            />
          ) : (serviceData ?? []).length === 0 ? (
            <View style={s.emptyChart}>
              <Ionicons
                name="cut-outline"
                size={32}
                color={COLORS.textMuted}
              />
              <Text style={s.emptyText}>{t("noServicesData")}</Text>
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              {(serviceData ?? []).map((svc) => {
                const pct =
                  totalServices > 0
                    ? ((svc.count / totalServices) * 100).toFixed(0)
                    : "0";
                return (
                  <View key={svc.name} style={s.barRow}>
                    <Text style={s.barLabel} numberOfLines={1}>
                      {svc.name}
                    </Text>
                    <View style={s.barTrack}>
                      <View
                        style={[
                          s.barFill,
                          {
                            width: `${(svc.count / (serviceData![0]?.count || 1)) * 100}%`,
                            backgroundColor: svc.color,
                          },
                        ]}
                      />
                    </View>
                    <Text style={s.barPct}>{pct}%</Text>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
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
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 14,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  emptyChart: {
    alignItems: "center",
    paddingVertical: 30,
    gap: 8,
  },
  emptyText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
  },
  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  barLabel: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 13,
    color: COLORS.textSecondary,
    width: 80,
    textAlign: "right",
  },
  barTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.surface2,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    borderRadius: 5,
  },
  barPct: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: COLORS.textMuted,
    width: 36,
    textAlign: "right",
  },
});
