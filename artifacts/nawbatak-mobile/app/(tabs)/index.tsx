import React, { useState, useCallback } from "react";
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
  Image, RefreshControl, ActivityIndicator, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import type { Salon } from "@/lib/types";

function SalonCardSkeleton() {
  return (
    <View style={[styles.card, { opacity: 0.4 }]}>
      <View style={styles.cardImage} />
      <View style={{ padding: 14, gap: 8 }}>
        <View style={{ height: 18, width: "60%", backgroundColor: COLORS.surface2, borderRadius: 6 }} />
        <View style={{ height: 14, width: "40%", backgroundColor: COLORS.surface2, borderRadius: 6 }} />
        <View style={{ height: 14, width: "30%", backgroundColor: COLORS.surface2, borderRadius: 6 }} />
      </View>
    </View>
  );
}

function SalonCard({ salon }: { salon: Salon }) {
  const { lang } = useLang();
  const displayName = lang === "ar" ? (salon.name_ar ?? salon.name) : lang === "fr" ? (salon.name_fr ?? salon.name) : salon.name;

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push({ pathname: "/salon/[id]", params: { id: salon.id } })}
      activeOpacity={0.85}
    >
      {salon.cover_image ? (
        <Image source={{ uri: salon.cover_image }} style={styles.cardImage} />
      ) : (
        <View style={[styles.cardImage, styles.cardImagePlaceholder]}>
          <Ionicons name="cut" size={32} color={COLORS.gold} />
        </View>
      )}
      <View style={styles.cardBody}>
        <Text style={styles.cardName} numberOfLines={1}>{displayName}</Text>
        <View style={styles.cardRow}>
          <Ionicons name="location-outline" size={12} color={COLORS.textMuted} />
          <Text style={styles.cardCity}>{salon.city ?? salon.wilaya ?? "—"}</Text>
        </View>
        <View style={styles.cardFooter}>
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={12} color={COLORS.gold} />
            <Text style={styles.ratingText}>
              {salon.rating > 0 ? salon.rating.toFixed(1) : "—"}
            </Text>
            {salon.total_reviews > 0 && (
              <Text style={styles.reviewCount}>({salon.total_reviews})</Text>
            )}
          </View>
          <View style={styles.queueBadge}>
            <Ionicons name="people-outline" size={11} color={COLORS.gold} />
            <Text style={styles.queueBadgeText}>طابور</Text>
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

  const fetchSalons = async (): Promise<Salon[]> => {
    let query = supabase.from("salons").select("*").eq("is_active", true).order("rating", { ascending: false });
    if (search.trim()) query = query.ilike("name", `%${search.trim()}%`);
    const { data, error } = await query.limit(50);
    if (error) throw error;
    return (data ?? []) as Salon[];
  };

  const { data: salons, isLoading, refetch } = useQuery({
    queryKey: ["salons", search],
    queryFn: fetchSalons,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 100;

  const greeting = profile?.full_name ? `مرحباً، ${profile.full_name.split(" ")[0]}` : "مرحباً بك";

  return (
    <View style={[styles.container, { backgroundColor: COLORS.bg }]}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.greeting}>{greeting}</Text>
            <Text style={styles.subtitle}>اكتشف أفضل الصالونات</Text>
          </View>
          <View style={styles.goldDot}>
            <Ionicons name="cut" size={20} color={COLORS.gold} />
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
        <View style={{ flex: 1, padding: 16, gap: 12 }}>
          {[1, 2, 3].map(i => <SalonCardSkeleton key={i} />)}
        </View>
      ) : (
        <FlatList
          data={salons ?? []}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <SalonCard salon={item} />}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: bottomPad }}
          showsVerticalScrollIndicator={false}
          scrollEnabled
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.gold} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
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
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 12,
  },
  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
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
  cardImagePlaceholder: {
    alignItems: "center",
    justifyContent: "center",
  },
  cardBody: { padding: 14, gap: 6 },
  cardName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 17,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 4, justifyContent: "flex-end" },
  cardCity: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "right",
  },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  ratingText: { fontFamily: "Inter_600SemiBold", fontSize: 13, color: COLORS.textSecondary },
  reviewCount: { fontFamily: "Inter_400Regular", fontSize: 11, color: COLORS.textMuted },
  queueBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: COLORS.goldDim,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  queueBadgeText: { fontFamily: "Tajawal_500Medium", fontSize: 11, color: COLORS.gold },
  emptyState: { alignItems: "center", justifyContent: "center", paddingVertical: 80, gap: 12 },
  emptyText: { fontFamily: "Tajawal_400Regular", fontSize: 15, color: COLORS.textMuted },
});
