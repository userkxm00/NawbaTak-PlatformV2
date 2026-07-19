import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import type { Barber } from "@/lib/types";

export default function StaffScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { user } = useAuth();
  const topPad = Platform.OS === "web" ? 16 : insets.top;

  // Fetch salon
  const { data: salon } = useQuery({
    queryKey: ["my-salon-staff", user?.id],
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

  // Fetch barbers
  const { data: barbers, isLoading } = useQuery({
    queryKey: ["salon-staff", salon?.id],
    queryFn: async (): Promise<Barber[]> => {
      if (!salon?.id) return [];
      const { data, error } = await supabase
        .from("barbers")
        .select("*")
        .eq("salon_id", salon.id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as Barber[];
    },
    enabled: !!salon?.id,
  });

  const getBarberName = (b: Barber) =>
    lang === "ar" ? b.name_ar ?? b.name : b.name;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {/* Header */}
      <View style={[st.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={st.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>{t("staffTitle")}</Text>
        <View style={{ width: 36 }} />
      </View>

      {isLoading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color={COLORS.gold} />
        </View>
      ) : (barbers ?? []).length === 0 ? (
        <View style={st.emptyState}>
          <Ionicons
            name="people-outline"
            size={48}
            color={COLORS.textMuted}
          />
          <Text style={st.emptyText}>{t("noStaff")}</Text>
          <Text style={st.emptySubtext}>{t("noStaffHint")}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          <Text style={st.countText}>
            {(barbers ?? []).length} {t("staffMembers")}
          </Text>

          {(barbers ?? []).map((barber) => (
            <View key={barber.id} style={st.card}>
              {barber.photo_url ? (
                <Image
                  source={{ uri: barber.photo_url }}
                  style={st.avatar}
                />
              ) : (
                <View style={[st.avatar, st.avatarPlaceholder]}>
                  <Ionicons
                    name="person"
                    size={24}
                    color={COLORS.gold}
                  />
                </View>
              )}
              <View style={st.cardBody}>
                <Text style={st.barberName}>{getBarberName(barber)}</Text>
                <Text style={st.joinDate}>
                  {t("joinedOn")}{" "}
                  {new Date(barber.created_at).toLocaleDateString()}
                </Text>
              </View>
              <View
                style={[
                  st.statusDot,
                  {
                    backgroundColor: barber.is_active
                      ? COLORS.success
                      : COLORS.textMuted,
                  },
                ]}
              />
            </View>
          ))}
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
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 32,
  },
  emptyText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 16,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  emptySubtext: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "center",
    maxWidth: 260,
  },
  countText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "right",
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: COLORS.surface2,
  },
  avatarPlaceholder: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  cardBody: { flex: 1, gap: 4 },
  barberName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 16,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  joinDate: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: "right",
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
});
