import React, { useCallback, useEffect } from "react";
import {
  View, Text, FlatList, TouchableOpacity, StyleSheet,
  RefreshControl, Platform, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import type { Notification } from "@/lib/types";

const TYPE_ICONS: Record<string, { name: keyof typeof Ionicons.glyphMap; color: string }> = {
  booking_confirmed: { name: "checkmark-circle-outline", color: COLORS.success },
  appointment_reminder: { name: "time-outline", color: COLORS.info },
  queue_called: { name: "people-outline", color: COLORS.gold },
  promo: { name: "gift-outline", color: "#a78bfa" },
  system: { name: "information-circle-outline", color: COLORS.textMuted },
};

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 100;

  const { data: notifs, isLoading, refetch } = useQuery<Notification[]>({
    queryKey: ["notifications", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data } = await supabase.from("notifications").select("*").eq("user_id", user.id).order("sent_at", { ascending: false }).limit(50);
      return (data ?? []) as Notification[];
    },
    enabled: !!user,
  });

  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel(`notifs:${user.id}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, () => {
        queryClient.invalidateQueries({ queryKey: ["notifications", user.id] });
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, queryClient]);

  const markRead = async (id: string) => {
    await supabase.from("notifications").update({ is_read: true } as { is_read: boolean }).eq("id", id);
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const markAllRead = async () => {
    if (!user) return;
    await supabase.from("notifications").update({ is_read: true } as { is_read: boolean }).eq("user_id", user.id).eq("is_read", false);
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  };

  const unreadCount = (notifs ?? []).filter(n => !n.is_read).length;

  const [refreshing, setRefreshing] = React.useState(false);
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: topPad + 16 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.title}>{t("notifications")}</Text>
          {unreadCount > 0 && (
            <TouchableOpacity onPress={markAllRead} style={styles.markAllBtn}>
              <Text style={styles.markAllText}>{t("markAllRead")}</Text>
            </TouchableOpacity>
          )}
        </View>
        {unreadCount > 0 && (
          <View style={styles.unreadBadge}>
            <Text style={styles.unreadText}>{unreadCount} غير مقروء</Text>
          </View>
        )}
      </View>

      {isLoading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={COLORS.gold} />
        </View>
      ) : (
        <FlatList
          data={notifs ?? []}
          keyExtractor={i => i.id}
          renderItem={({ item }) => {
            const icon = TYPE_ICONS[item.type] ?? TYPE_ICONS.system;
            return (
              <TouchableOpacity
                style={[styles.row, !item.is_read && styles.rowUnread]}
                onPress={() => !item.is_read && markRead(item.id)}
                activeOpacity={0.75}
              >
                <View style={[styles.iconWrap, { backgroundColor: `${icon.color}18` }]}>
                  <Ionicons name={icon.name} size={22} color={icon.color} />
                </View>
                <View style={styles.rowBody}>
                  <View style={styles.rowTop}>
                    <Text style={styles.rowTitle} numberOfLines={1}>{item.title}</Text>
                    {!item.is_read && <View style={styles.dot} />}
                  </View>
                  <Text style={styles.rowMsg} numberOfLines={2}>{item.message}</Text>
                  <Text style={styles.rowTime}>
                    {new Date(item.sent_at).toLocaleDateString("ar-DZ")}
                    {" "}
                    {new Date(item.sent_at).toLocaleTimeString("ar-DZ", { hour: "2-digit", minute: "2-digit" })}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          }}
          contentContainerStyle={{ paddingBottom: bottomPad }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.gold} />}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="notifications-off-outline" size={48} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>{t("noNotifications")}</Text>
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
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    gap: 8,
  },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 24,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  markAllBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  markAllText: { fontFamily: "Tajawal_500Medium", fontSize: 12, color: COLORS.textMuted },
  unreadBadge: {
    alignSelf: "flex-end",
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: COLORS.goldDim,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  unreadText: { fontFamily: "Tajawal_500Medium", fontSize: 12, color: COLORS.gold },
  row: {
    flexDirection: "row",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    alignItems: "flex-start",
  },
  rowUnread: { backgroundColor: "rgba(201,152,42,0.04)" },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  rowBody: { flex: 1, gap: 4 },
  rowTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  rowTitle: {
    flex: 1,
    fontFamily: "Tajawal_700Bold",
    fontSize: 14,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.gold, marginLeft: 8, flexShrink: 0 },
  rowMsg: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: "right",
    lineHeight: 19,
  },
  rowTime: { fontFamily: "Inter_400Regular", fontSize: 11, color: COLORS.textMuted, textAlign: "right" },
  emptyState: { alignItems: "center", paddingVertical: 80, gap: 12 },
  emptyText: { fontFamily: "Tajawal_400Regular", fontSize: 14, color: COLORS.textMuted },
});
