import React, { useState, useRef } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet, Animated,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { Ionicons } from "@expo/vector-icons";

const DIGITS = 6;

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;

  const goToOtp = () => {
    Animated.timing(slideAnim, {
      toValue: 1,
      duration: 350,
      useNativeDriver: true,
    }).start();
    setStep("otp");
  };

  const handleSendCode = async () => {
    if (phone.length < 8) {
      setError("الرجاء إدخال رقم هاتف صحيح");
      return;
    }
    setLoading(true);
    setError(null);
    const fullPhone = phone.startsWith("+") ? phone : `+213${phone.replace(/^0/, "")}`;
    const { error: err } = await supabase.auth.signInWithOtp({ phone: fullPhone });
    setLoading(false);
    if (err) {
      setError(err.message);
    } else {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      goToOtp();
    }
  };

  const handleVerify = async () => {
    if (code.length !== DIGITS) return;
    setLoading(true);
    setError(null);
    const fullPhone = phone.startsWith("+") ? phone : `+213${phone.replace(/^0/, "")}`;
    const { data, error: err } = await supabase.auth.verifyOtp({
      phone: fullPhone,
      token: code,
      type: "sms",
    });
    if (err) {
      setLoading(false);
      setError(err.message);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (data.user) {
      await supabase.from("profiles").upsert({
        id: data.user.id,
        phone: fullPhone,
        role: "customer",
        language: "ar",
      }, { onConflict: "id" });
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setLoading(false);
    router.replace("/(tabs)");
  };

  const translateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -400],
  });

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView
        contentContainerStyle={[styles.container, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 20 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logo}>
          <View style={styles.logoIcon}>
            <Ionicons name="cut" size={36} color={COLORS.gold} />
          </View>
          <Text style={styles.logoText}>نوبتك</Text>
          <Text style={styles.logoSub}>{t("welcomeSub")}</Text>
        </View>

        <View style={styles.card}>
          <View style={{ overflow: "hidden" }}>
            <Animated.View style={{ transform: [{ translateX }] }}>
              {step === "phone" ? (
                <View style={styles.formSection}>
                  <Text style={styles.label}>{t("enterPhone")}</Text>
                  <View style={styles.phoneRow}>
                    <View style={styles.countryCode}>
                      <Text style={styles.countryText}>🇩🇿 +213</Text>
                    </View>
                    <TextInput
                      style={styles.phoneInput}
                      value={phone}
                      onChangeText={setPhone}
                      keyboardType="phone-pad"
                      placeholder="0555 123 456"
                      placeholderTextColor={COLORS.textMuted}
                      autoFocus
                    />
                  </View>
                  {error && <Text style={styles.error}>{error}</Text>}
                  <TouchableOpacity
                    style={[styles.btn, loading && styles.btnDisabled]}
                    onPress={handleSendCode}
                    disabled={loading}
                    activeOpacity={0.8}
                  >
                    {loading
                      ? <ActivityIndicator color="#1A1A24" />
                      : <Text style={styles.btnText}>{t("sendCode")}</Text>}
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.formSection}>
                  <Text style={styles.label}>{t("enterCode")}</Text>
                  <Text style={styles.codeSub}>
                    {t("codeSentTo")} {phone.startsWith("+") ? phone : `+213${phone.replace(/^0/, "")}`}
                  </Text>
                  <TextInput
                    style={styles.codeInput}
                    value={code}
                    onChangeText={setCode}
                    keyboardType="number-pad"
                    maxLength={DIGITS}
                    placeholder="------"
                    placeholderTextColor={COLORS.textMuted}
                    autoFocus
                    textAlign="center"
                    letterSpacing={12}
                  />
                  {error && <Text style={styles.error}>{error}</Text>}
                  <TouchableOpacity
                    style={[styles.btn, (loading || code.length < DIGITS) && styles.btnDisabled]}
                    onPress={handleVerify}
                    disabled={loading || code.length < DIGITS}
                    activeOpacity={0.8}
                  >
                    {loading
                      ? <ActivityIndicator color="#1A1A24" />
                      : <Text style={styles.btnText}>{t("verify")}</Text>}
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => { setStep("phone"); setCode(""); setError(null); }} style={styles.back}>
                    <Ionicons name="arrow-back" size={16} color={COLORS.textMuted} />
                    <Text style={styles.backText}>{t("back")}</Text>
                  </TouchableOpacity>
                </View>
              )}
            </Animated.View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    paddingHorizontal: 24,
  },
  logo: {
    alignItems: "center",
    marginBottom: 48,
  },
  logoIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 2,
    borderColor: COLORS.goldDim,
    backgroundColor: "rgba(201,152,42,0.08)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
  },
  logoText: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 36,
    color: COLORS.gold,
    letterSpacing: 1,
  },
  logoSub: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  card: {
    width: "100%",
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  formSection: {
    gap: 16,
  },
  label: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 18,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  codeSub: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    color: COLORS.textMuted,
    textAlign: "right",
  },
  phoneRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  countryCode: {
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 14,
  },
  countryText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontFamily: "Inter_500Medium",
  },
  phoneInput: {
    flex: 1,
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.textPrimary,
    fontFamily: "Inter_500Medium",
    textAlign: "left",
  },
  codeInput: {
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
    paddingHorizontal: 16,
    paddingVertical: 18,
    fontSize: 28,
    color: COLORS.gold,
    fontFamily: "Inter_700Bold",
    letterSpacing: 12,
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
  error: {
    color: COLORS.error,
    fontFamily: "Tajawal_400Regular",
    fontSize: 13,
    textAlign: "right",
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
  },
  backText: {
    color: COLORS.textMuted,
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
  },
});
