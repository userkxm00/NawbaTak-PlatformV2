import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";

const PLAN_INFO: Record<
  string,
  { nameAr: string; nameFr: string; nameEn: string; icon: string; color: string }
> = {
  trial: {
    nameAr: "تجريبي",
    nameFr: "Essai",
    nameEn: "Trial",
    icon: "🎁",
    color: COLORS.textMuted,
  },
  basic: {
    nameAr: "أساسي",
    nameFr: "Basic",
    nameEn: "Basic",
    icon: "⭐",
    color: COLORS.info,
  },
  pro: {
    nameAr: "برو",
    nameFr: "Pro",
    nameEn: "Pro",
    icon: "🔥",
    color: COLORS.gold,
  },
  premium: {
    nameAr: "بريميم",
    nameFr: "Premium",
    nameEn: "Premium",
    icon: "💎",
    color: "#A78BFA",
  },
};

export default function SubscriptionScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { user } = useAuth();
  const topPad = Platform.OS === "web" ? 16 : insets.top;

  // Fetch salon
  const { data: salon, isLoading: salonLoading } = useQuery({
    queryKey: ["my-salon-sub", user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from("salons")
        .select(
          "id, subscription_plan, subscription_ends_at, trial_ends_at"
        )
        .eq("owner_id", user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  // Fetch subscription history
  const { data: subscriptions } = useQuery({
    queryKey: ["sub-history", salon?.id],
    queryFn: async () => {
      if (!salon?.id) return [];
      const { data } = await supabase
        .from("subscriptions")
        .select("*")
        .eq("salon_id", salon.id)
        .order("started_at", { ascending: false })
        .limit(10);
      return data ?? [];
    },
    enabled: !!salon?.id,
  });

  // Fetch contact info
  const { data: contacts } = useQuery({
    queryKey: ["platform-contacts"],
    queryFn: async () => {
      const { data } = await supabase
        .from("platform_settings")
        .select("value")
        .eq("key", "contact_info")
        .maybeSingle();
      return data?.value as
        | { telegram?: string; whatsapp?: string; instagram?: string }
        | null;
    },
  });

  const plan = salon?.subscription_plan ?? "trial";
  const planInfo = PLAN_INFO[plan] ?? PLAN_INFO.trial;
  const planName =
    lang === "ar"
      ? planInfo.nameAr
      : lang === "fr"
      ? planInfo.nameFr
      : planInfo.nameEn;

  const isExpired = salon?.subscription_ends_at
    ? new Date(salon.subscription_ends_at) < new Date()
    : salon?.trial_ends_at
    ? new Date(salon.trial_ends_at) < new Date()
    : false;

  const expiryDate = salon?.subscription_ends_at ?? salon?.trial_ends_at;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {/* Header */}
      <View style={[st.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={st.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>{t("subscriptionTitle")}</Text>
        <View style={{ width: 36 }} />
      </View>

      {salonLoading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color={COLORS.gold} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 20, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {/* Current Plan Card */}
          <View style={[st.planCard, { borderColor: planInfo.color }]}>
            <Text style={st.planEmoji}>{planInfo.icon}</Text>
            <Text style={[st.planName, { color: planInfo.color }]}>
              {planName}
            </Text>
            <View
              style={[
                st.statusPill,
                {
                  backgroundColor: isExpired
                    ? "rgba(248,113,113,0.15)"
                    : "rgba(74,222,128,0.15)",
                  borderColor: isExpired
                    ? "rgba(248,113,113,0.3)"
                    : "rgba(74,222,128,0.3)",
                },
              ]}
            >
              <Text
                style={[
                  st.statusPillText,
                  { color: isExpired ? COLORS.error : COLORS.success },
                ]}
              >
                {isExpired ? t("expired") : t("active")}
              </Text>
            </View>
            {expiryDate && (
              <Text style={st.expiryText}>
                {isExpired ? t("expiredOn") : t("expiresOn")}{" "}
                {new Date(expiryDate).toLocaleDateString()}
              </Text>
            )}
          </View>

          {/* Upgrade Section */}
          <View style={st.section}>
            <View style={st.sectionHeader}>
              <Ionicons name="diamond" size={16} color={COLORS.gold} />
              <Text style={st.sectionTitle}>{t("upgradePlan")}</Text>
            </View>
            <Text style={st.upgradeDesc}>{t("upgradeDesc")}</Text>

            {/* Contact buttons */}
            <View style={{ gap: 10, marginTop: 8 }}>
              {contacts?.telegram && (
                <TouchableOpacity
                  style={st.contactBtn}
                  onPress={() =>
                    Linking.openURL(
                      `https://t.me/${contacts.telegram}`
                    )
                  }
                >
                  <Ionicons
                    name="paper-plane"
                    size={18}
                    color="#229ED9"
                  />
                  <Text style={st.contactBtnText}>
                    {t("authContactTelegram")}
                  </Text>
                </TouchableOpacity>
              )}
              {contacts?.whatsapp && (
                <TouchableOpacity
                  style={st.contactBtn}
                  onPress={() =>
                    Linking.openURL(
                      `https://wa.me/${contacts.whatsapp}`
                    )
                  }
                >
                  <Ionicons name="logo-whatsapp" size={18} color="#25D366" />
                  <Text style={st.contactBtnText}>
                    {t("authContactWhatsapp")}
                  </Text>
                </TouchableOpacity>
              )}
              {contacts?.instagram && (
                <TouchableOpacity
                  style={st.contactBtn}
                  onPress={() =>
                    Linking.openURL(
                      `https://instagram.com/${contacts.instagram}`
                    )
                  }
                >
                  <Ionicons
                    name="logo-instagram"
                    size={18}
                    color="#E4405F"
                  />
                  <Text style={st.contactBtnText}>
                    {t("authContactInstagram")}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Payment History */}
          {(subscriptions ?? []).length > 0 && (
            <View style={st.section}>
              <View style={st.sectionHeader}>
                <Ionicons name="receipt" size={16} color={COLORS.info} />
                <Text style={st.sectionTitle}>{t("paymentHistory")}</Text>
              </View>
              {(subscriptions ?? []).map((sub: any) => {
                const subPlan = PLAN_INFO[sub.plan] ?? PLAN_INFO.trial;
                const subName =
                  lang === "ar"
                    ? subPlan.nameAr
                    : lang === "fr"
                    ? subPlan.nameFr
                    : subPlan.nameEn;
                return (
                  <View key={sub.id} style={st.historyRow}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Text style={st.historyPlan}>{subName}</Text>
                      <Text style={st.historyDate}>
                        {new Date(sub.started_at).toLocaleDateString()}
                      </Text>
                    </View>
                    <Text style={st.historyPrice}>
                      {sub.price_dzd} {t("dzd")}
                    </Text>
                    <View
                      style={[
                        st.historyStatus,
                        {
                          backgroundColor:
                            sub.status === "active"
                              ? "rgba(74,222,128,0.15)"
                              : "rgba(102,102,120,0.1)",
                          borderColor:
                            sub.status === "active"
                              ? "rgba(74,222,128,0.3)"
                              : "rgba(102,102,120,0.3)",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          st.historyStatusText,
                          {
                            color:
                              sub.status === "active"
                                ? COLORS.success
                                : COLORS.textMuted,
                          },
                        ]}
                      >
                        {sub.status}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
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
  planCard: {
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    borderWidth: 2,
    padding: 28,
  },
  planEmoji: { fontSize: 40 },
  planName: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 28,
  },
  statusPill: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusPillText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 14,
  },
  expiryText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
  },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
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
  },
  upgradeDesc: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "right",
    lineHeight: 22,
  },
  contactBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  contactBtnText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  historyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  historyPlan: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  historyDate: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: COLORS.textMuted,
  },
  historyPrice: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 14,
    color: COLORS.gold,
  },
  historyStatus: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  historyStatusText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 11,
  },
});
