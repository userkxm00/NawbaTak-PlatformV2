import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";

type ReviewRow = {
  id: string;
  rating: number;
  comment: string | null;
  barber_reply: string | null;
  created_at: string;
  customer_id: string;
  customer_name?: string;
};

export default function ReviewsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const topPad = Platform.OS === "web" ? 16 : insets.top;

  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  // Fetch salon
  const { data: salon } = useQuery({
    queryKey: ["my-salon-reviews", user?.id],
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

  // Fetch reviews
  const { data: reviews, isLoading } = useQuery({
    queryKey: ["salon-reviews", salon?.id],
    queryFn: async (): Promise<ReviewRow[]> => {
      if (!salon?.id) return [];
      const { data, error } = await supabase
        .from("reviews")
        .select("id, rating, comment, barber_reply, created_at, customer_id")
        .eq("salon_id", salon.id)
        .order("created_at", { ascending: false });
      if (error) throw error;

      // Fetch customer names
      const customerIds = [
        ...new Set((data ?? []).map((r) => r.customer_id)),
      ];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", customerIds);

      const nameMap: Record<string, string> = {};
      for (const p of profiles ?? []) {
        nameMap[p.id] = p.full_name ?? "—";
      }

      return (data ?? []).map((r) => ({
        ...r,
        customer_name: nameMap[r.customer_id] ?? "—",
      })) as ReviewRow[];
    },
    enabled: !!salon?.id,
  });

  // Reply mutation
  const replyMutation = useMutation({
    mutationFn: async ({ id, reply }: { id: string; reply: string }) => {
      const { error } = await supabase
        .from("reviews")
        .update({ barber_reply: reply })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["salon-reviews"] });
      setReplyingTo(null);
      setReplyText("");
    },
    onError: () => {
      Alert.alert("", t("salonSettingsError"));
    },
  });

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Ionicons
        key={i}
        name={i < rating ? "star" : "star-outline"}
        size={14}
        color={i < rating ? COLORS.gold : COLORS.textMuted}
      />
    ));
  };

  const avgRating =
    (reviews ?? []).length > 0
      ? (
          (reviews ?? []).reduce((sum, r) => sum + r.rating, 0) /
          (reviews ?? []).length
        ).toFixed(1)
      : "0";

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {/* Header */}
      <View style={[st.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={st.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>{t("reviewsTitle")}</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Stats bar */}
      <View style={st.statsBar}>
        <View style={st.statItem}>
          <Text style={st.statValue}>{avgRating}</Text>
          <View style={{ flexDirection: "row" }}>
            {renderStars(Math.round(parseFloat(avgRating)))}
          </View>
        </View>
        <View style={st.statDivider} />
        <View style={st.statItem}>
          <Text style={st.statValue}>{(reviews ?? []).length}</Text>
          <Text style={st.statLabel}>{t("totalReviews")}</Text>
        </View>
      </View>

      {isLoading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color={COLORS.gold} />
        </View>
      ) : (reviews ?? []).length === 0 ? (
        <View style={st.emptyState}>
          <Ionicons name="star-outline" size={48} color={COLORS.textMuted} />
          <Text style={st.emptyText}>{t("noReviewsYet")}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {(reviews ?? []).map((review) => (
            <View key={review.id} style={st.card}>
              <View style={st.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={st.customerName}>{review.customer_name}</Text>
                  <Text style={st.dateText}>
                    {new Date(review.created_at).toLocaleDateString()}
                  </Text>
                </View>
                <View style={{ flexDirection: "row", gap: 2 }}>
                  {renderStars(review.rating)}
                </View>
              </View>

              {review.comment && (
                <Text style={st.commentText}>{review.comment}</Text>
              )}

              {review.barber_reply ? (
                <View style={st.replyBox}>
                  <Text style={st.replyLabel}>{t("yourReply")}</Text>
                  <Text style={st.replyText}>{review.barber_reply}</Text>
                </View>
              ) : replyingTo === review.id ? (
                <View style={st.replyInput}>
                  <TextInput
                    style={st.replyTextInput}
                    value={replyText}
                    onChangeText={setReplyText}
                    placeholder={t("writeReply")}
                    placeholderTextColor={COLORS.textMuted}
                    multiline
                    textAlign="right"
                  />
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <TouchableOpacity
                      style={st.replyCancelBtn}
                      onPress={() => {
                        setReplyingTo(null);
                        setReplyText("");
                      }}
                    >
                      <Text style={st.replyCancelText}>{t("cancel")}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        st.replySendBtn,
                        (!replyText.trim() || replyMutation.isPending) && {
                          opacity: 0.5,
                        },
                      ]}
                      onPress={() =>
                        replyMutation.mutate({
                          id: review.id,
                          reply: replyText.trim(),
                        })
                      }
                      disabled={
                        !replyText.trim() || replyMutation.isPending
                      }
                    >
                      {replyMutation.isPending ? (
                        <ActivityIndicator size="small" color={COLORS.bg} />
                      ) : (
                        <Text style={st.replySendText}>{t("send")}</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={st.replyBtn}
                  onPress={() => {
                    setReplyingTo(review.id);
                    setReplyText("");
                  }}
                >
                  <Ionicons
                    name="chatbubble-outline"
                    size={14}
                    color={COLORS.gold}
                  />
                  <Text style={st.replyBtnText}>{t("reply")}</Text>
                </TouchableOpacity>
              )}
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
  statsBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 16,
    paddingHorizontal: 20,
    gap: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  statItem: { alignItems: "center", gap: 4 },
  statValue: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 24,
    color: COLORS.textPrimary,
  },
  statLabel: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 12,
    color: COLORS.textMuted,
  },
  statDivider: {
    width: 1,
    height: 40,
    backgroundColor: COLORS.border,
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
    alignItems: "flex-start",
    justifyContent: "space-between",
  },
  customerName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  dateText: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  commentText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: "right",
    lineHeight: 22,
  },
  replyBox: {
    backgroundColor: COLORS.goldDim,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
    gap: 4,
  },
  replyLabel: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 11,
    color: COLORS.gold,
  },
  replyText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  replyBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.goldDim,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  replyBtnText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 12,
    color: COLORS.gold,
  },
  replyInput: {
    gap: 10,
  },
  replyTextInput: {
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 12,
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
    color: COLORS.textPrimary,
    minHeight: 60,
    textAlignVertical: "top",
  },
  replyCancelBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.surface2,
  },
  replyCancelText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 13,
    color: COLORS.textMuted,
  },
  replySendBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.gold,
  },
  replySendText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 13,
    color: COLORS.bg,
  },
});
