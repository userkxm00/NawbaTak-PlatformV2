import React, { useState } from "react";
import {
  View, Text, FlatList, TextInput, TouchableOpacity, StyleSheet,
  Image, Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import type { Salon } from "@/lib/types";

const WILAYAS = ["الجزائر", "وهران", "قسنطينة", "عنابة", "باتنة", "بجاية", "تلمسان", "سطيف", "بسكرة", "تيزي وزو"];
const PLANS = ["all", "trial", "basic", "pro", "premium"];
const PLAN_LABELS: Record<string, string> = { all: "الكل", trial: "تجريبي", basic: "أساسي", pro: "برو", premium: "مميز" };

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const [search, setSearch] = useState("");
  const [selectedWilaya, setSelectedWilaya] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("all");

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 100;

  const { data: salons, isLoading } = useQuery({
    queryKey: ["search-salons", search, selectedWilaya, selectedPlan],
    queryFn: async (): Promise<Salon[]> => {
      let q = supabase.from("salons").select("*").eq("is_active", true).order("rating", { ascending: false });
      if (search.trim()) q = q.or(`name.ilike.%${search.trim()}%,name_ar.ilike.%${search.trim()}%`);
      if (selectedWilaya) q = q.eq("wilaya", selectedWilaya);
      if (selectedPlan !== "all") q = q.eq("subscription_plan", selectedPlan as "trial" | "basic" | "pro" | "premium");
      const { data } = await q.limit(30);
      return (data ?? []) as Salon[];
    },
    enabled: true,
  });

  return (
    <View style={[styles.container]}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={18} color={COLORS.textMuted} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder={t("searchPlaceholder")}
            placeholderTextColor={COLORS.textMuted}
            autoFocus={false}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          horizontal
          data={WILAYAS}
          keyExtractor={i => i}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.filterChip, selectedWilaya === item && styles.filterChipActive]}
              onPress={() => setSelectedWilaya(selectedWilaya === item ? "" : item)}
            >
              <Text style={[styles.filterChipText, selectedWilaya === item && styles.filterChipTextActive]}>
                {item}
              </Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={{ gap: 8, paddingVertical: 4 }}
          showsHorizontalScrollIndicator={false}
        />
      </View>

      {isLoading ? (
        <View style={styles.loadingWrap}>
          <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: COLORS.gold, borderTopColor: "transparent" }} />
        </View>
      ) : (
        <FlatList
          data={salons ?? []}
          keyExtractor={i => i.id}
          renderItem={({ item }) => {
            const name = lang === "ar" ? (item.name_ar ?? item.name) : item.name;
            return (
              <TouchableOpacity
                style={styles.row}
                onPress={() => router.push({ pathname: "/salon/[id]", params: { id: item.id } })}
                activeOpacity={0.8}
              >
                {item.cover_image ? (
                  <Image source={{ uri: item.cover_image }} style={styles.rowImg} />
                ) : (
                  <View style={[styles.rowImg, styles.rowImgPlaceholder]}>
                    <Ionicons name="cut" size={20} color={COLORS.gold} />
                  </View>
                )}
                <View style={styles.rowBody}>
                  <Text style={styles.rowName} numberOfLines={1}>{name}</Text>
                  <Text style={styles.rowCity} numberOfLines={1}>{item.city ?? item.wilaya ?? "—"}</Text>
                  <View style={styles.rowFooter}>
                    <View style={styles.ratingRow}>
                      <Ionicons name="star" size={11} color={COLORS.gold} />
                      <Text style={styles.ratingText}>{item.rating > 0 ? item.rating.toFixed(1) : "—"}</Text>
                    </View>
                    <View style={[styles.planBadge, { backgroundColor: COLORS.goldDim }]}>
                      <Text style={styles.planText}>{PLAN_LABELS[item.subscription_plan] ?? item.subscription_plan}</Text>
                    </View>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={{ gap: 1, paddingBottom: bottomPad }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="search-outline" size={40} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>{t("noSalons")}</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 10,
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
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.goldDim,
    borderColor: COLORS.gold,
  },
  filterChipText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
  },
  filterChipTextActive: {
    color: COLORS.gold,
    fontFamily: "Tajawal_700Bold",
  },
  loadingWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  rowImg: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: COLORS.surface2,
  },
  rowImgPlaceholder: { alignItems: "center", justifyContent: "center" },
  rowBody: { flex: 1, gap: 4 },
  rowName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  rowCity: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: "right",
  },
  rowFooter: { flexDirection: "row", justifyContent: "flex-end", gap: 8, alignItems: "center" },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 3 },
  ratingText: { fontFamily: "Inter_500Medium", fontSize: 12, color: COLORS.textSecondary },
  planBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  planText: { fontFamily: "Tajawal_500Medium", fontSize: 11, color: COLORS.gold },
  emptyState: { alignItems: "center", paddingVertical: 80, gap: 12 },
  emptyText: { fontFamily: "Tajawal_400Regular", fontSize: 14, color: COLORS.textMuted },
});
