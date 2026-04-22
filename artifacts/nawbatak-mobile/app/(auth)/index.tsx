import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { Ionicons } from "@expo/vector-icons";

type Mode = "signin" | "signup";

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim() || !password.trim()) {
      setError(t("authFillAll"));
      return;
    }
    if (password.length < 6) {
      setError(t("authPassShort"));
      return;
    }
    setLoading(true);

    if (mode === "signin") {
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setLoading(false);
      if (err) {
        setError(t("authInvalidCreds"));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        router.replace("/(tabs)");
      }
    } else {
      if (!name.trim()) {
        setLoading(false);
        setError(t("authFillAll"));
        return;
      }
      const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
      if (err) {
        setLoading(false);
        setError(err.message);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }
      if (data.user) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          full_name: name.trim(),
          role: "customer" as const,
          language: "ar" as const,
        }, { onConflict: "id" });
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setLoading(false);
      router.replace("/(tabs)");
    }
  };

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
          <View style={styles.modeToggle}>
            <TouchableOpacity
              style={[styles.modeBtn, mode === "signin" && styles.modeBtnActive]}
              onPress={() => { setMode("signin"); setError(null); }}
              activeOpacity={0.8}
            >
              <Text style={[styles.modeBtnText, mode === "signin" && styles.modeBtnTextActive]}>
                {t("authSignIn")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, mode === "signup" && styles.modeBtnActive]}
              onPress={() => { setMode("signup"); setError(null); }}
              activeOpacity={0.8}
            >
              <Text style={[styles.modeBtnText, mode === "signup" && styles.modeBtnTextActive]}>
                {t("authSignUp")}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            {mode === "signup" && (
              <View style={styles.inputWrap}>
                <Text style={styles.inputLabel}>{t("name")}</Text>
                <TextInput
                  style={styles.input}
                  value={name}
                  onChangeText={setName}
                  placeholder={t("authNamePlaceholder")}
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="words"
                  textAlign="right"
                />
              </View>
            )}

            <View style={styles.inputWrap}>
              <Text style={styles.inputLabel}>{t("authEmail")}</Text>
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={setEmail}
                placeholder="example@email.com"
                placeholderTextColor={COLORS.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                textAlign="left"
              />
            </View>

            <View style={styles.inputWrap}>
              <Text style={styles.inputLabel}>{t("authPassword")}</Text>
              <View style={styles.passRow}>
                <TextInput
                  style={[styles.input, { flex: 1, borderTopRightRadius: 0, borderBottomRightRadius: 0, borderRightWidth: 0 }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  placeholderTextColor={COLORS.textMuted}
                  secureTextEntry={!showPass}
                  autoCapitalize="none"
                  textAlign="left"
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowPass(!showPass)}
                  activeOpacity={0.7}
                >
                  <Ionicons name={showPass ? "eye-off-outline" : "eye-outline"} size={20} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>
            </View>

            {error && <Text style={styles.error}>{error}</Text>}

            <TouchableOpacity
              style={[styles.btn, loading && styles.btnDisabled]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading
                ? <ActivityIndicator color="#1A1A24" />
                : <Text style={styles.btnText}>{mode === "signin" ? t("authSignIn") : t("authCreateAccount")}</Text>}
            </TouchableOpacity>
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
    marginBottom: 40,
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
    gap: 20,
  },
  modeToggle: {
    flexDirection: "row",
    backgroundColor: COLORS.surface2,
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 11,
    alignItems: "center",
  },
  modeBtnActive: {
    backgroundColor: COLORS.gold,
  },
  modeBtnText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 14,
    color: COLORS.textMuted,
  },
  modeBtnTextActive: {
    color: "#1A1A24",
    fontFamily: "Tajawal_700Bold",
  },
  form: {
    gap: 14,
  },
  inputWrap: {
    gap: 6,
  },
  inputLabel: {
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
    fontFamily: "Inter_400Regular",
  },
  passRow: {
    flexDirection: "row",
  },
  eyeBtn: {
    backgroundColor: COLORS.surface2,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
    paddingHorizontal: 14,
    justifyContent: "center",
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
});
