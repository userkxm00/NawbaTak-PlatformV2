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
  Switch,
  Image,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";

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

type DayKey = "saturday" | "sunday" | "monday" | "tuesday" | "wednesday" | "thursday" | "friday";

interface DayHours {
  isOpen: boolean;
  open: string;
  close: string;
}

type WorkingHours = Record<DayKey, DayHours>;

const DAYS: { key: DayKey; ar: string; fr: string; en: string }[] = [
  { key: "saturday",  ar: "السبت",    fr: "Samedi",   en: "Saturday" },
  { key: "sunday",    ar: "الأحد",    fr: "Dimanche", en: "Sunday" },
  { key: "monday",    ar: "الإثنين",  fr: "Lundi",    en: "Monday" },
  { key: "tuesday",   ar: "الثلاثاء", fr: "Mardi",    en: "Tuesday" },
  { key: "wednesday", ar: "الأربعاء", fr: "Mercredi",  en: "Wednesday" },
  { key: "thursday",  ar: "الخميس",   fr: "Jeudi",    en: "Thursday" },
  { key: "friday",    ar: "الجمعة",   fr: "Vendredi", en: "Friday" },
];

const DEFAULT_HOURS: WorkingHours = {
  saturday:  { isOpen: true,  open: "09:00", close: "20:00" },
  sunday:    { isOpen: true,  open: "09:00", close: "20:00" },
  monday:    { isOpen: true,  open: "09:00", close: "20:00" },
  tuesday:   { isOpen: true,  open: "09:00", close: "20:00" },
  wednesday: { isOpen: true,  open: "09:00", close: "20:00" },
  thursday:  { isOpen: true,  open: "09:00", close: "20:00" },
  friday:    { isOpen: false, open: "09:00", close: "12:00" },
};

function parseSavedHours(raw: unknown): WorkingHours {
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    const result = { ...DEFAULT_HOURS };
    for (const day of DAYS) {
      const entry = (raw as Record<string, unknown>)[day.key];
      if (entry && typeof entry === "object") {
        const e = entry as Record<string, unknown>;
        result[day.key] = {
          isOpen: typeof e.isOpen === "boolean" ? e.isOpen : true,
          open:   typeof e.open  === "string"  ? e.open  : "09:00",
          close:  typeof e.close === "string"  ? e.close : "20:00",
        };
      }
    }
    return result;
  }
  return { ...DEFAULT_HOURS };
}

function TimeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [text, setText] = useState(value);

  const handleChange = (v: string) => {
    let cleaned = v.replace(/[^0-9:]/g, "");
    if (cleaned.length === 2 && !cleaned.includes(":") && text.length === 1) {
      cleaned = cleaned + ":";
    }
    if (cleaned.length > 5) cleaned = cleaned.slice(0, 5);
    setText(cleaned);
    if (/^\d{2}:\d{2}$/.test(cleaned)) onChange(cleaned);
  };

  useEffect(() => { setText(value); }, [value]);

  return (
    <TextInput
      style={styles.timeInput}
      value={text}
      onChangeText={handleChange}
      placeholder="09:00"
      placeholderTextColor={COLORS.textMuted}
      keyboardType="numeric"
      maxLength={5}
      textAlign="center"
    />
  );
}

export default function SalonSettingsScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { user, profile } = useAuth();

  const [salonId, setSalonId] = useState<string | null>(null);
  const [salonName, setSalonName] = useState("");
  const [address, setAddress] = useState("");
  const [wilaya, setWilaya] = useState("");
  const [description, setDescription] = useState("");
  const [workingHours, setWorkingHours] = useState<WorkingHours>({ ...DEFAULT_HOURS });
  const [coverImage, setCoverImage] = useState<string | null>(null);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [showWilayaPicker, setShowWilayaPicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [shouldRedirect, setShouldRedirect] = useState(false);

  useEffect(() => {
    if (shouldRedirect) {
      router.replace("/(tabs)");
    }
  }, [shouldRedirect]);

  useEffect(() => {
    if (!user || !profile) {
      setLoading(false);
      setShouldRedirect(true);
      return;
    }

    if (profile.role !== "barber") {
      setLoading(false);
      setShouldRedirect(true);
      return;
    }

    (async () => {
      const { data, error: fetchErr } = await supabase
        .from("salons")
        .select("id, name, address, wilaya, description, working_hours, cover_image")
        .eq("owner_id", user.id)
        .single();

      if (!fetchErr && data) {
        setSalonId(data.id);
        setSalonName(data.name ?? "");
        setAddress(data.address ?? "");
        setWilaya(data.wilaya ?? "");
        setDescription(data.description ?? "");
        setWorkingHours(parseSavedHours(data.working_hours));
        setCoverImage(data.cover_image ?? null);
      } else {
        setShouldRedirect(true);
      }
      setLoading(false);
    })();
  }, [user, profile]);

  const pickAndUploadCoverImage = async () => {
    if (!salonId) return;

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      setError(t("salonCoverPhotoUploadError"));
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) return;

    const asset = result.assets[0];
    setUploadingCover(true);
    setError(null);

    try {
      const response = await fetch(asset.uri);
      const blob = await response.blob();
      const ext = asset.uri.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `${salonId}/cover.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from("salon-covers")
        .upload(path, blob, { upsert: true, contentType: `image/${ext === "jpg" ? "jpeg" : ext}` });

      if (uploadErr) {
        setError(t("salonCoverPhotoUploadError"));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      const { data: urlData } = supabase.storage
        .from("salon-covers")
        .getPublicUrl(path);

      const publicUrl = `${urlData.publicUrl}?t=${Date.now()}`;

      const { error: updateErr } = await supabase
        .from("salons")
        .update({ cover_image: publicUrl })
        .eq("id", salonId)
        .eq("owner_id", user!.id);

      if (updateErr) {
        setError(t("salonCoverPhotoUploadError"));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      setCoverImage(publicUrl);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      setError(t("salonCoverPhotoUploadError"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setUploadingCover(false);
    }
  };

  const toggleDay = (key: DayKey) => {
    setWorkingHours(prev => ({
      ...prev,
      [key]: { ...prev[key], isOpen: !prev[key].isOpen },
    }));
  };

  const updateDayTime = (key: DayKey, field: "open" | "close", value: string) => {
    setWorkingHours(prev => ({
      ...prev,
      [key]: { ...prev[key], [field]: value },
    }));
  };

  const handleSave = async () => {
    setError(null);
    setSuccess(false);

    if (!salonName.trim()) {
      setError(t("salonSetupRequired"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (!salonId) {
      setError(t("salonSettingsError"));
      return;
    }

    setSaving(true);
    try {
      const { error: updateErr } = await supabase
        .from("salons")
        .update({
          name: salonName.trim(),
          name_ar: salonName.trim(),
          address: address.trim() || null,
          wilaya: wilaya || null,
          city: wilaya || null,
          description: description.trim() || null,
          working_hours: workingHours,
        })
        .eq("id", salonId)
        .eq("owner_id", user!.id);

      if (updateErr) {
        setError(t("salonSettingsError"));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch {
      setError(t("salonSettingsError"));
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setSaving(false);
    }
  };

  const getDayLabel = (day: typeof DAYS[number]) => {
    if (lang === "fr") return day.fr;
    if (lang === "en") return day.en;
    return day.ar;
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={COLORS.gold} size="large" />
      </View>
    );
  }

  if (!salonId) {
    return null;
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>{t("salonSettingsTitle")}</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.iconCircle}>
          <Ionicons name="storefront-outline" size={32} color={COLORS.gold} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("salonCoverPhoto")}</Text>
          <TouchableOpacity
            style={styles.coverPhotoBtn}
            onPress={pickAndUploadCoverImage}
            activeOpacity={0.8}
            disabled={uploadingCover}
          >
            {uploadingCover ? (
              <View style={styles.coverPhotoPlaceholder}>
                <ActivityIndicator color={COLORS.gold} />
              </View>
            ) : coverImage ? (
              <View style={styles.coverImageWrap}>
                <Image source={{ uri: coverImage }} style={styles.coverImage} resizeMode="cover" />
                <View style={styles.coverImageOverlay}>
                  <Ionicons name="camera-outline" size={20} color="#fff" />
                  <Text style={styles.coverImageOverlayText}>{t("salonCoverPhotoChange")}</Text>
                </View>
              </View>
            ) : (
              <View style={styles.coverPhotoPlaceholder}>
                <Ionicons name="image-outline" size={32} color={COLORS.textMuted} />
                <Text style={styles.coverPhotoPlaceholderText}>{t("salonCoverPhotoTap")}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("salonSettingsBasicInfo")}</Text>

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

          <View style={styles.inputWrap}>
            <Text style={styles.label}>{t("salonSettingsDescription")}</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={description}
              onChangeText={setDescription}
              placeholder={t("salonSettingsDescriptionPlaceholder")}
              placeholderTextColor={COLORS.textMuted}
              textAlign="right"
              autoCapitalize="sentences"
              multiline
              numberOfLines={3}
            />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>{t("salonSettingsWorkingHours")}</Text>

          {DAYS.map((day) => {
            const hours = workingHours[day.key];
            return (
              <View key={day.key} style={styles.dayRow}>
                <View style={styles.dayLeft}>
                  <Switch
                    value={hours.isOpen}
                    onValueChange={() => toggleDay(day.key)}
                    trackColor={{ false: COLORS.border, true: COLORS.goldDim }}
                    thumbColor={hours.isOpen ? COLORS.gold : COLORS.textMuted}
                  />
                  <Text style={[styles.dayName, !hours.isOpen && styles.dayNameClosed]}>
                    {getDayLabel(day)}
                  </Text>
                </View>
                {hours.isOpen ? (
                  <View style={styles.timePair}>
                    <TimeInput value={hours.open}  onChange={(v) => updateDayTime(day.key, "open",  v)} />
                    <Text style={styles.timeSep}>—</Text>
                    <TimeInput value={hours.close} onChange={(v) => updateDayTime(day.key, "close", v)} />
                  </View>
                ) : (
                  <Text style={styles.closedLabel}>{t("salonSettingsClosed")}</Text>
                )}
              </View>
            );
          })}
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}
        {success ? <Text style={styles.successMsg}>{t("salonSettingsSaved")}</Text> : null}

        <TouchableOpacity
          style={[styles.btn, saving && styles.btnDisabled]}
          onPress={handleSave}
          disabled={saving}
          activeOpacity={0.85}
        >
          {saving
            ? <ActivityIndicator color="#1A1A24" />
            : (
              <>
                <Ionicons name="save-outline" size={18} color="#1A1A24" />
                <Text style={styles.btnText}>{t("salonSettingsSave")}</Text>
              </>
            )}
        </TouchableOpacity>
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
  centered: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.bg,
    paddingHorizontal: 20,
    alignItems: "center",
    gap: 20,
  },
  headerRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 20,
    color: COLORS.textPrimary,
    textAlign: "center",
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: "rgba(201,152,42,0.1)",
    borderWidth: 2,
    borderColor: COLORS.borderGold,
    alignItems: "center",
    justifyContent: "center",
  },
  card: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 16,
  },
  cardTitle: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: "right",
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: 10,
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
    paddingVertical: 13,
    fontSize: 15,
    color: COLORS.textPrimary,
    fontFamily: "Tajawal_400Regular",
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: "top",
    paddingTop: 12,
  },
  selectBtn: {
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 13,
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
  dayRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  dayLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dayName: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 14,
    color: COLORS.textPrimary,
    minWidth: 72,
  },
  dayNameClosed: {
    color: COLORS.textMuted,
  },
  timePair: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  timeInput: {
    backgroundColor: COLORS.surface2,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 8,
    paddingVertical: 6,
    fontSize: 13,
    color: COLORS.textPrimary,
    fontFamily: "Tajawal_400Regular",
    width: 58,
  },
  timeSep: {
    color: COLORS.textMuted,
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
  },
  closedLabel: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
  },
  error: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.error,
    textAlign: "center",
  },
  successMsg: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 13,
    color: COLORS.success,
    textAlign: "center",
  },
  btn: {
    width: "100%",
    backgroundColor: COLORS.gold,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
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
  coverPhotoBtn: {
    width: "100%",
    borderRadius: 12,
    overflow: "hidden",
  },
  coverPhotoPlaceholder: {
    width: "100%",
    height: 160,
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  coverPhotoPlaceholderText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
  },
  coverImageWrap: {
    width: "100%",
    height: 160,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
  },
  coverImage: {
    width: "100%",
    height: "100%",
  },
  coverImageOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    gap: 6,
  },
  coverImageOverlayText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 13,
    color: "#fff",
  },
});
