import React, { useState, useEffect } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ScrollView, ActivityIndicator, Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { Ionicons } from "@expo/vector-icons";

type Mode = "signin" | "signup";
type Role = "customer" | "barber";

interface Contacts {
  telegram?: string;
  whatsapp?: string;
  instagram?: string;
}

async function callAdminApi(action: string, payload: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("admin-api", {
    body: { action, payload },
  });
  if (error) throw error;
  return data;
}

export default function AuthScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useLang();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("customer");
  const [licenseKey, setLicenseKey] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [contacts, setContacts] = useState<Contacts | null>(null);

  useEffect(() => {
    callAdminApi("settings/get-contacts", {})
      .then((res) => {
        if (res?.data) setContacts(res.data);
      })
      .catch(() => {});
  }, []);

  const resetForm = () => {
    setError(null);
    setName("");
    setEmail("");
    setPassword("");
    setRole("customer");
    setLicenseKey("");
  };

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
        router.replace("/");
      }
    } else {
      if (!name.trim()) {
        setLoading(false);
        setError(t("authFillAll"));
        return;
      }

      if (role === "barber") {
        if (!licenseKey.trim()) {
          setLoading(false);
          setError(t("authLicenseKeyRequired"));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          return;
        }
        try {
          const validateRes = await callAdminApi("license-keys/validate", { key: licenseKey.trim() });
          if (!validateRes?.data?.valid) {
            setLoading(false);
            setError(t("authLicenseKeyInvalid"));
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            return;
          }
        } catch {
          setLoading(false);
          setError(t("authLicenseKeyInvalid"));
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          return;
        }
      }

      const { data, error: signUpErr } = await supabase.auth.signUp({ email: email.trim(), password });
      if (signUpErr) {
        setLoading(false);
        setError(signUpErr.message);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        return;
      }

      if (data.user) {
        const { error: profileErr } = await supabase.from("profiles").upsert({
          id: data.user.id,
          full_name: name.trim(),
          role: role,
          language: "ar" as const,
        }, { onConflict: "id" });

        if (profileErr) {
          setLoading(false);
          setError(profileErr.message);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          return;
        }

        if (role === "barber") {
          try {
            await callAdminApi("license-keys/activate", { key: licenseKey.trim(), profile_id: data.user.id });
          } catch {
            setLoading(false);
            setError(t("authLicenseKeyInvalid"));
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            return;
          }
        }
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setLoading(false);
      if (role === "barber") {
        router.replace("/(setup)/salon-setup");
      } else {
        router.replace("/(tabs)");
      }
    }
  };

  const hasContacts = contacts && (contacts.telegram || contacts.whatsapp || contacts.instagram);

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
              onPress={() => { setMode("signin"); resetForm(); }}
              activeOpacity={0.8}
            >
              <Text style={[styles.modeBtnText, mode === "signin" && styles.modeBtnTextActive]}>
                {t("authSignIn")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeBtn, mode === "signup" && styles.modeBtnActive]}
              onPress={() => { setMode("signup"); resetForm(); }}
              activeOpacity={0.8}
            >
              <Text style={[styles.modeBtnText, mode === "signup" && styles.modeBtnTextActive]}>
                {t("authSignUp")}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.form}>
            {mode === "signup" && (
              <>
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

                <View style={styles.inputWrap}>
                  <Text style={styles.inputLabel}>{t("authRoleSelect")}</Text>
                  <View style={styles.roleToggle}>
                    <TouchableOpacity
                      style={[styles.roleBtn, role === "customer" && styles.roleBtnActive]}
                      onPress={() => { setRole("customer"); setLicenseKey(""); setError(null); }}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="person-outline"
                        size={16}
                        color={role === "customer" ? "#1A1A24" : COLORS.textMuted}
                        style={styles.roleIcon}
                      />
                      <Text style={[styles.roleBtnText, role === "customer" && styles.roleBtnTextActive]}>
                        {t("authRoleCustomer")}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.roleBtn, role === "barber" && styles.roleBtnActive]}
                      onPress={() => { setRole("barber"); setError(null); }}
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="cut-outline"
                        size={16}
                        color={role === "barber" ? "#1A1A24" : COLORS.textMuted}
                        style={styles.roleIcon}
                      />
                      <Text style={[styles.roleBtnText, role === "barber" && styles.roleBtnTextActive]}>
                        {t("authRoleBarber")}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </>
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

            {mode === "signup" && role === "barber" && (
              <>
                <View style={styles.inputWrap}>
                  <Text style={styles.inputLabel}>{t("authLicenseKey")}</Text>
                  <TextInput
                    style={styles.input}
                    value={licenseKey}
                    onChangeText={(v) => setLicenseKey(v.toUpperCase())}
                    placeholder={t("authLicenseKeyPlaceholder")}
                    placeholderTextColor={COLORS.textMuted}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    textAlign="left"
                  />
                  <Text style={styles.inputHint}>{t("authLicenseKeyHint")}</Text>
                </View>

                {hasContacts && (
                  <View style={styles.contactsBox}>
                    <View style={styles.contactsHeader}>
                      <Ionicons name="key-outline" size={14} color={COLORS.gold} />
                      <Text style={styles.contactsTitle}>{t("authNoLicenseTitle")}</Text>
                    </View>
                    <Text style={styles.contactsDesc}>{t("authNoLicenseDesc")}</Text>
                    <View style={styles.contactsBtns}>
                      {contacts?.telegram ? (
                        <TouchableOpacity
                          style={styles.contactBtn}
                          onPress={() => Linking.openURL(`https://t.me/${contacts.telegram!.replace(/^@/, "")}`)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="paper-plane-outline" size={15} color={COLORS.gold} />
                          <Text style={styles.contactBtnText}>{t("authContactTelegram")}</Text>
                        </TouchableOpacity>
                      ) : null}
                      {contacts?.whatsapp ? (
                        <TouchableOpacity
                          style={styles.contactBtn}
                          onPress={() => Linking.openURL(`https://wa.me/${contacts.whatsapp!.replace(/\D/g, "")}`)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="logo-whatsapp" size={15} color={COLORS.gold} />
                          <Text style={styles.contactBtnText}>{t("authContactWhatsapp")}</Text>
                        </TouchableOpacity>
                      ) : null}
                      {contacts?.instagram ? (
                        <TouchableOpacity
                          style={styles.contactBtn}
                          onPress={() => Linking.openURL(`https://instagram.com/${contacts.instagram!.replace(/^@/, "")}`)}
                          activeOpacity={0.8}
                        >
                          <Ionicons name="logo-instagram" size={15} color={COLORS.gold} />
                          <Text style={styles.contactBtnText}>{t("authContactInstagram")}</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                  </View>
                )}
              </>
            )}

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
  inputHint: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 11,
    color: COLORS.textMuted,
    textAlign: "right",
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
  roleToggle: {
    flexDirection: "row",
    backgroundColor: COLORS.surface2,
    borderRadius: 12,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  roleBtn: {
    flex: 1,
    flexDirection: "row",
    paddingVertical: 10,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  roleBtnActive: {
    backgroundColor: COLORS.gold,
  },
  roleBtnText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 14,
    color: COLORS.textMuted,
  },
  roleBtnTextActive: {
    color: "#1A1A24",
    fontFamily: "Tajawal_700Bold",
  },
  roleIcon: {
    marginRight: 2,
  },
  contactsBox: {
    backgroundColor: "rgba(201,152,42,0.06)",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
    padding: 14,
    gap: 8,
  },
  contactsHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  contactsTitle: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 13,
    color: COLORS.gold,
  },
  contactsDesc: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: "right",
  },
  contactsBtns: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
  },
  contactBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: COLORS.surface2,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.borderGold,
  },
  contactBtnText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 12,
    color: COLORS.gold,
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
