import React, { useState, useCallback, useEffect } from "react";
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
  Image, RefreshControl, ActivityIndicator, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import type { Salon } from "@/lib/types";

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

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { profile } = useAuth();
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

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

  const [queueCounts, setQueueCounts] = useState<Record<string, number>>({});
  const queryClient = useQueryClient();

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
      .on("postgres_changes", {
        event: "*",
        schema: "public",
        table: "queue_entries",
      }, () => { fetchQueueCounts(salonIds); })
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
