import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Modal,
  FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import { logSalonCreationError } from "@/lib/logSalonError";

const WILAYAS = [
  "أدرار", "الشلف", "الأغواط", "أم البواقي", "باتنة", "بجاية", "بسكرة",
  "بشار", "البليدة", "البويرة", "تمنراست", "تبسة", "تلمسان", "تيارت",
  "تيزي وزو", "الجزائر", "الجلفة", "جيجل", "سطيف", "سعيدة", "سكيكدة",
  "سيدي بلعباس", "عنابة", "قالمة", "قسنطينة", "المدية", "مستغانم",
  "المسيلة", "معسكر", "ورقلة", "وهران", "البيض", "إليزي", "برج بوعريريج",
  "بومرداس", "الطارف", "تيندوف", "تيسمسيلت", "الوادي", "خنشلة",
  "سوق أهراس", "تيبازة", "ميلة", "عين الدفلى", "النعامة", "عين تموشنت",
  "غرداية", "غليزان", "تيميمون", "برج باجي مختار", "أولاد جلال",
  "بني عباس", "عين صالح", "عين قزام", "توقرت", "جانت", "المغير", "المنيعة",
];

function generateSlug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]/g, "")
    .slice(0, 40);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${base || "salon"}-${rand}`;
}

function generateFallbackSlug(): string {
  const a = Math.random().toString(36).slice(2, 9);
  const b = Math.random().toString(36).slice(2, 9);
  return `salon-${a}${b}`;
}

const SLUG_DUPLICATE_CODE = "23505";
const MAX_SLUG_ATTEMPTS = 3;

function isOwnerDuplicateError(err: { code?: string; message?: string; details?: string }): boolean {
  if (err.code !== SLUG_DUPLICATE_CODE) return false;
  const haystack = `${err.message ?? ""} ${err.details ?? ""}`.toLowerCase();
  return haystack.includes("owner_id");
}

export default function SalonSetupScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const { user } = useAuth();

  const [salonName, setSalonName] = useState("");
  const [address, setAddress] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [showWilayaPicker, setShowWilayaPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!user) {
      setChecking(false);
      return;
    }
    supabase
      .from("salons")
      .select("id")
      .eq("owner_id", user.id)
      .limit(1)
      .then(({ data, error: queryErr }) => {
        if (!queryErr && data && data.length > 0) {
          setError(t("salonAlreadyExists"));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          router.replace("/(tabs)");
        } else {
          setChecking(false);
        }
      })
      .catch(() => {
        setChecking(false);
      });
  }, [user]);

  const handleCreate = async () => {
    setError(null);
    if (!salonName.trim()) {
      setError(t("salonSetupRequired"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (!user) {
      setError(t("salonSetupError"));
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      for (let attempt = 0; attempt < MAX_SLUG_ATTEMPTS; attempt++) {
        const isLastAttempt = attempt === MAX_SLUG_ATTEMPTS - 1;
        const slug = isLastAttempt
          ? generateFallbackSlug()
          : generateSlug(salonName.trim());

        const { error: insertErr } = await supabase.from("salons").insert({
          name: salonName.trim(),
          name_ar: salonName.trim(),
          slug,
          owner_id: user.id,
          address: address.trim() || null,
          wilaya: wilaya || null,
          city: wilaya || null,
          is_active: true,
        });

        if (!insertErr) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.replace("/(tabs)");
          return;
        }

        if (isOwnerDuplicateError(insertErr)) {
          setError(t("salonAlreadyExists"));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          setTimeout(() => router.replace("/(tabs)"), 2000);
          return;
        }

        if (insertErr.code === SLUG_DUPLICATE_CODE) {
          logSalonCreationError({
            salonName: salonName.trim(),
            errorCode: insertErr.code,
            errorMsg: "duplicate_slug",
            attempt: attempt + 1,
          });
          if (isLastAttempt) {
            setError(t("salonSetupDuplicateError"));
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            return;
          }
          continue;
        }

        logSalonCreationError({
          salonName: salonName.trim(),
          errorCode: insertErr.code ?? null,
          errorMsg: insertErr.message ?? null,
          attempt: attempt + 1,
        });
        setError(t("salonSetupError"));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }
    } catch (err) {
      logSalonCreationError({
        salonName: salonName.trim(),
        errorCode: null,
        errorMsg: err instanceof Error ? err.message : "unexpected_catch",
        attempt: MAX_SLUG_ATTEMPTS,
      });
      setError(t("salonSetupError"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <View style={styles.checkingContainer}>
        <ActivityIndicator size="large" color={COLORS.gold} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 32, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Ionicons name="storefront-outline" size={36} color={COLORS.gold} />
          </View>
          <Text style={styles.title}>{t("salonSetupTitle")}</Text>
          <Text style={styles.subtitle}>{t("salonSetupSubtitle")}</Text>
        </View>

        <View style={styles.card}>
          <View style={styles.inputWrap}>
            <Text style={styles.label}>{t("salonName")}</Text>
            <TextInput
              style={styles.input}
              value={salonName}
              onChangeText={setSalonName}
              placeholder={t("salonNamePlaceholder")}
              placeholderTextColor={COLORS.textMuted}
              textAlign="right"
              autoCapitalize="words"
            />
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.label}>{t("salonWilaya")}</Text>
            <TouchableOpacity
              style={styles.selectBtn}
              onPress={() => setShowWilayaPicker(true)}
              activeOpacity={0.8}
            >
              <Text style={[styles.selectBtnText, !wilaya && styles.selectBtnPlaceholder]}>
                {wilaya || t("salonWilayaSelect")}
              </Text>
              <Ionicons name="chevron-down" size={16} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.inputWrap}>
            <Text style={styles.label}>{t("salonAddress")}</Text>
            <TextInput
              style={styles.input}
              value={address}
              onChangeText={setAddress}
              placeholder={t("salonAddressPlaceholder")}
              placeholderTextColor={COLORS.textMuted}
              textAlign="right"
              autoCapitalize="sentences"
            />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <TouchableOpacity
            style={[styles.btn, loading && styles.btnDisabled]}
            onPress={handleCreate}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading
              ? <ActivityIndicator color="#1A1A24" />
              : <Text style={styles.btnText}>{t("salonSetupCreate")}</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>

      <Modal
        visible={showWilayaPicker}
        animationType="slide"
        transparent
        onRequestClose={() => setShowWilayaPicker(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t("salonWilayaSelect")}</Text>
              <TouchableOpacity onPress={() => setShowWilayaPicker(false)} activeOpacity={0.7}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            <FlatList
              data={WILAYAS}
              keyExtractor={(item) => item}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[styles.wilayaItem, wilaya === item && styles.wilayaItemActive]}
                  onPress={() => {
                    setWilaya(item);
                    setShowWilayaPicker(false);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.wilayaText, wilaya === item && styles.wilayaTextActive]}>
                    {item}
                  </Text>
                  {wilaya === item && (
                    <Ionicons name="checkmark" size={18} color={COLORS.gold} />
                  )}
                </TouchableOpacity>
              )}
              showsVerticalScrollIndicator={false}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  checkingContainer: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  header: {
    alignItems: "center",
    marginBottom: 32,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "rgba(201,152,42,0.1)",
    borderWidth: 2,
    borderColor: COLORS.borderGold,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  title: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 26,
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: "center",
    marginTop: 6,
  },
  card: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 16,
  },
  inputWrap: {
    gap: 6,
  },
  label: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: "right",
  },
  input: {
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: COLORS.textPrimary,
    fontFamily: "Tajawal_400Regular",
  },
  selectBtn: {
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectBtnText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  selectBtnPlaceholder: {
    color: COLORS.textMuted,
  },
  error: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.error,
    textAlign: "right",
  },
  btn: {
    backgroundColor: COLORS.gold,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 4,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 16,
    color: "#1A1A24",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "70%",
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    marginBottom: 8,
  },
  modalTitle: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  wilayaItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  wilayaItemActive: {
    backgroundColor: "rgba(201,152,42,0.08)",
  },
  wilayaText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  wilayaTextActive: {
    fontFamily: "Tajawal_700Bold",
    color: COLORS.gold,
  },
});
