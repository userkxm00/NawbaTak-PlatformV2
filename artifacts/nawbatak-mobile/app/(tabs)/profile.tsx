import React, { useState, useEffect } from "react";
import {
  View, Text, TouchableOpacity, StyleSheet, TextInput, ScrollView, Platform, Alert, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { router } from "expo-router";

type Lang = "ar" | "fr" | "en";
const LANG_NAMES: Record<Lang, string> = { ar: "العربية", fr: "Français", en: "English" };
const LANG_FLAGS: Record<Lang, string> = { ar: "🇩🇿", fr: "🇫🇷", en: "🇬🇧" };

function Avatar({ name }: { name: string | null }) {
  const initials = name
    ? name.trim().split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase()
    : "؟";
  return (
    <View style={styles.avatar}>
      <Text style={styles.avatarText}>{initials}</Text>
    </View>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang, setLang } = useLang();
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [ownsSalon, setOwnsSalon] = useState(false);

  useEffect(() => {
    if (!user || profile?.role !== "barber") {
      setOwnsSalon(false);
      return;
    }
    supabase
      .from("salons")
      .select("id", { count: "exact", head: true })
      .eq("owner_id", user.id)
      .then(({ count }) => {
        setOwnsSalon((count ?? 0) > 0);
      });
  }, [user, profile?.role]);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : 100;

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    await supabase.from("profiles").update({ full_name: name.trim(), phone: phone.trim() } as { full_name: string; phone: string }).eq("id", user.id);
    await refreshProfile();
    setSaving(false);
    setEditing(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleSignOut = async () => {
    Alert.alert("تسجيل الخروج", "هل تريد تسجيل الخروج؟", [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("signOut"),
        style: "destructive",
        onPress: async () => {
          setSigningOut(true);
          await signOut();
          router.replace("/(auth)");
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: topPad + 16, paddingBottom: bottomPad, paddingHorizontal: 16, gap: 20 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>{t("profile")}</Text>

      <View style={styles.profileCard}>
        <Avatar name={profile?.full_name ?? null} />
        {!editing ? (
          <View style={{ alignItems: "center", gap: 4 }}>
            <Text style={styles.profileName}>{profile?.full_name ?? "اسم غير محدد"}</Text>
            <Text style={styles.profilePhone}>{profile?.phone ?? user?.phone ?? "—"}</Text>
            <TouchableOpacity style={styles.editBtn} onPress={() => { setName(profile?.full_name ?? ""); setPhone(profile?.phone ?? ""); setEditing(true); }}>
              <Ionicons name="pencil-outline" size={14} color={COLORS.gold} />
              <Text style={styles.editBtnText}>{t("editProfile")}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ width: "100%", gap: 12 }}>
            <View>
              <Text style={styles.fieldLabel}>{t("name")}</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="اسمك الكامل"
                placeholderTextColor={COLORS.textMuted}
                textAlign="right"
              />
            </View>
            <View>
              <Text style={styles.fieldLabel}>{t("phone")}</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                placeholder="+213 555 ..."
                placeholderTextColor={COLORS.textMuted}
                keyboardType="phone-pad"
                textAlign="left"
              />
            </View>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity style={[styles.btn, { flex: 1, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border }]}
                onPress={() => setEditing(false)}>
                <Text style={[styles.btnText, { color: COLORS.textMuted }]}>{t("cancel")}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.btn, { flex: 1 }, saving && { opacity: 0.6 }]}
                onPress={handleSave} disabled={saving}>
                {saving ? <ActivityIndicator color="#1A1A24" size="small" /> : <Text style={styles.btnText}>{t("save")}</Text>}
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t("language")}</Text>
        <View style={styles.langRow}>
          {(["ar", "fr", "en"] as Lang[]).map(l => (
            <TouchableOpacity
              key={l}
              style={[styles.langBtn, lang === l && styles.langBtnActive]}
              onPress={() => { setLang(l); Haptics.selectionAsync(); }}
            >
              <Text style={styles.langFlag}>{LANG_FLAGS[l]}</Text>
              <Text style={[styles.langName, lang === l && styles.langNameActive]}>{LANG_NAMES[l]}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {ownsSalon && (
        <TouchableOpacity
          style={styles.salonSettingsBtn}
          onPress={() => router.push("/salon-settings")}
          activeOpacity={0.8}
        >
          <View style={styles.salonSettingsBtnLeft}>
            <View style={styles.salonSettingsIcon}>
              <Ionicons name="storefront-outline" size={18} color={COLORS.gold} />
            </View>
            <Text style={styles.salonSettingsBtnText}>{t("salonSettingsBtn")}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
        </TouchableOpacity>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>الحساب</Text>
        <View style={styles.infoRow}>
          <Ionicons name="mail-outline" size={16} color={COLORS.textMuted} />
          <Text style={styles.infoLabel}>البريد الإلكتروني</Text>
          <Text style={styles.infoValue} numberOfLines={1}>{user?.email ?? "—"}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="shield-checkmark-outline" size={16} color={COLORS.textMuted} />
          <Text style={styles.infoLabel}>الدور</Text>
          <Text style={styles.infoValue}>{profile?.role === "admin" ? "مشرف" : profile?.role === "barber" ? "حلاق" : "زبون"}</Text>
        </View>
        <View style={styles.infoRow}>
          <Ionicons name="calendar-outline" size={16} color={COLORS.textMuted} />
          <Text style={styles.infoLabel}>تاريخ الانضمام</Text>
          <Text style={styles.infoValue}>{profile?.created_at ? new Date(profile.created_at).toLocaleDateString("ar-DZ") : "—"}</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} disabled={signingOut} activeOpacity={0.8}>
        {signingOut ? <ActivityIndicator color={COLORS.error} size="small" /> : (
          <>
            <Ionicons name="log-out-outline" size={18} color={COLORS.error} />
            <Text style={styles.signOutText}>{t("signOut")}</Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  title: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 24,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 24,
    alignItems: "center",
    gap: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.goldDim,
    borderWidth: 2,
    borderColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 26,
    color: COLORS.gold,
  },
  profileName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 20,
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  profilePhone: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: COLORS.textMuted,
    writingDirection: "ltr",
    textAlign: "center",
  },
  editBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: COLORS.goldDim,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  editBtnText: { fontFamily: "Tajawal_500Medium", fontSize: 13, color: COLORS.gold },
  fieldLabel: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 13,
    color: COLORS.textMuted,
    marginBottom: 6,
    textAlign: "right",
  },
  input: {
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: "Tajawal_400Regular",
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  btn: {
    backgroundColor: COLORS.gold,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  btnText: { fontFamily: "Tajawal_700Bold", fontSize: 15, color: "#1A1A24" },
  section: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  sectionTitle: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: "right",
  },
  langRow: { flexDirection: "row", gap: 8 },
  langBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: COLORS.surface2,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 4,
  },
  langBtnActive: { backgroundColor: COLORS.goldDim, borderColor: COLORS.gold },
  langFlag: { fontSize: 20 },
  langName: { fontFamily: "Tajawal_500Medium", fontSize: 12, color: COLORS.textMuted },
  langNameActive: { color: COLORS.gold, fontFamily: "Tajawal_700Bold" },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: { fontFamily: "Tajawal_400Regular", fontSize: 14, color: COLORS.textMuted, flex: 1, textAlign: "right" },
  infoValue: { fontFamily: "Tajawal_500Medium", fontSize: 14, color: COLORS.textPrimary, maxWidth: 160, textAlign: "right" },
  salonSettingsBtn: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  salonSettingsBtnLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  salonSettingsIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.goldDim,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
    alignItems: "center",
    justifyContent: "center",
  },
  salonSettingsBtnText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    backgroundColor: "rgba(248,113,113,0.1)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(248,113,113,0.3)",
    marginTop: 4,
  },
  signOutText: { fontFamily: "Tajawal_700Bold", fontSize: 16, color: COLORS.error },
});
