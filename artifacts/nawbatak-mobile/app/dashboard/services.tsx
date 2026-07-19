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
  Modal,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { COLORS } from "@/constants/colors";
import { useLang } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";
import type { Service } from "@/lib/types";

type ServiceForm = {
  name_ar: string;
  name_fr: string;
  name_en: string;
  price: string;
  duration_minutes: string;
};

const emptyForm: ServiceForm = {
  name_ar: "",
  name_fr: "",
  name_en: "",
  price: "",
  duration_minutes: "30",
};

export default function ServicesScreen() {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLang();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const topPad = Platform.OS === "web" ? 16 : insets.top;

  const [modalVisible, setModalVisible] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ServiceForm>(emptyForm);

  // Fetch salon
  const { data: salon } = useQuery({
    queryKey: ["my-salon-services", user?.id],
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

  // Fetch services
  const {
    data: services,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["salon-services", salon?.id],
    queryFn: async (): Promise<Service[]> => {
      if (!salon?.id) return [];
      const { data, error } = await supabase
        .from("services")
        .select("*")
        .eq("salon_id", salon.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Service[];
    },
    enabled: !!salon?.id,
  });

  // Create / Update mutation
  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!salon?.id) throw new Error("No salon");
      const payload = {
        salon_id: salon.id,
        name_ar: form.name_ar.trim(),
        name_fr: form.name_fr.trim() || null,
        name_en: form.name_en.trim() || null,
        price: parseInt(form.price) || 0,
        duration_minutes: parseInt(form.duration_minutes) || 30,
      };

      if (editingId) {
        const { error } = await supabase
          .from("services")
          .update(payload)
          .eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("services").insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["salon-services"] });
      setModalVisible(false);
      setEditingId(null);
      setForm(emptyForm);
    },
    onError: () => {
      Alert.alert("", t("salonSettingsError"));
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("services").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["salon-services"] });
    },
  });

  // Toggle active
  const toggleMutation = useMutation({
    mutationFn: async ({
      id,
      active,
    }: {
      id: string;
      active: boolean;
    }) => {
      const { error } = await supabase
        .from("services")
        .update({ is_active: active })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["salon-services"] });
    },
  });

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalVisible(true);
  };

  const openEdit = (svc: Service) => {
    setEditingId(svc.id);
    setForm({
      name_ar: svc.name_ar,
      name_fr: svc.name_fr ?? "",
      name_en: svc.name_en ?? "",
      price: String(svc.price),
      duration_minutes: String(svc.duration_minutes),
    });
    setModalVisible(true);
  };

  const confirmDelete = (id: string) => {
    Alert.alert(t("confirm"), t("deleteServiceConfirm"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("confirm"),
        style: "destructive",
        onPress: () => deleteMutation.mutate(id),
      },
    ]);
  };

  const getServiceName = (svc: Service) =>
    lang === "ar"
      ? svc.name_ar
      : lang === "fr"
      ? svc.name_fr ?? svc.name_ar
      : svc.name_en ?? svc.name_ar;

  return (
    <View style={{ flex: 1, backgroundColor: COLORS.bg }}>
      {/* Header */}
      <View style={[st.header, { paddingTop: topPad + 12 }]}>
        <TouchableOpacity onPress={() => router.back()} style={st.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={st.headerTitle}>{t("servicesTitle")}</Text>
        <TouchableOpacity onPress={openAdd} style={st.addBtn}>
          <Ionicons name="add" size={22} color={COLORS.bg} />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ActivityIndicator size="large" color={COLORS.gold} />
        </View>
      ) : (services ?? []).length === 0 ? (
        <View style={st.emptyState}>
          <Ionicons name="cut-outline" size={48} color={COLORS.textMuted} />
          <Text style={st.emptyText}>{t("noServicesYet")}</Text>
          <TouchableOpacity style={st.emptyBtn} onPress={openAdd}>
            <Text style={st.emptyBtnText}>{t("addFirstService")}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          {(services ?? []).map((svc) => (
            <View key={svc.id} style={[st.card, !svc.is_active && st.cardInactive]}>
              <View style={st.cardBody}>
                <Text style={st.svcName} numberOfLines={1}>
                  {getServiceName(svc)}
                </Text>
                <View style={st.svcMeta}>
                  <View style={st.metaChip}>
                    <Ionicons
                      name="cash-outline"
                      size={12}
                      color={COLORS.gold}
                    />
                    <Text style={st.metaText}>
                      {svc.price} {t("dzd")}
                    </Text>
                  </View>
                  <View style={st.metaChip}>
                    <Ionicons
                      name="time-outline"
                      size={12}
                      color={COLORS.info}
                    />
                    <Text style={st.metaText}>
                      {svc.duration_minutes} {t("minutes")}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={st.cardActions}>
                <TouchableOpacity
                  onPress={() =>
                    toggleMutation.mutate({
                      id: svc.id,
                      active: !svc.is_active,
                    })
                  }
                  style={[
                    st.statusBadge,
                    svc.is_active ? st.activeBadge : st.inactiveBadge,
                  ]}
                >
                  <Text
                    style={[
                      st.statusText,
                      { color: svc.is_active ? COLORS.success : COLORS.error },
                    ]}
                  >
                    {svc.is_active ? t("active") : t("closed")}
                  </Text>
                </TouchableOpacity>
                <View style={st.iconRow}>
                  <TouchableOpacity onPress={() => openEdit(svc)}>
                    <Ionicons
                      name="create-outline"
                      size={20}
                      color={COLORS.info}
                    />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => confirmDelete(svc.id)}>
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color={COLORS.error}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Add / Edit Modal */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={st.modalOverlay}
        >
          <View style={st.modalContent}>
            <View style={st.modalHeader}>
              <Text style={st.modalTitle}>
                {editingId ? t("editService") : t("addService")}
              </Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons
                  name="close"
                  size={22}
                  color={COLORS.textMuted}
                />
              </TouchableOpacity>
            </View>

            <View style={{ gap: 14 }}>
              <View style={st.inputGroup}>
                <Text style={st.inputLabel}>{t("serviceNameAr")} *</Text>
                <TextInput
                  style={st.input}
                  value={form.name_ar}
                  onChangeText={(v) => setForm({ ...form, name_ar: v })}
                  placeholder="مثال: حلاقة شعر"
                  placeholderTextColor={COLORS.textMuted}
                  textAlign="right"
                />
              </View>
              <View style={st.inputGroup}>
                <Text style={st.inputLabel}>{t("serviceNameFr")}</Text>
                <TextInput
                  style={st.input}
                  value={form.name_fr}
                  onChangeText={(v) => setForm({ ...form, name_fr: v })}
                  placeholder="ex: Coupe de cheveux"
                  placeholderTextColor={COLORS.textMuted}
                />
              </View>
              <View style={{ flexDirection: "row", gap: 12 }}>
                <View style={[st.inputGroup, { flex: 1 }]}>
                  <Text style={st.inputLabel}>
                    {t("price")} ({t("dzd")})
                  </Text>
                  <TextInput
                    style={st.input}
                    value={form.price}
                    onChangeText={(v) => setForm({ ...form, price: v })}
                    placeholder="500"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                  />
                </View>
                <View style={[st.inputGroup, { flex: 1 }]}>
                  <Text style={st.inputLabel}>
                    {t("duration")} ({t("minutes")})
                  </Text>
                  <TextInput
                    style={st.input}
                    value={form.duration_minutes}
                    onChangeText={(v) =>
                      setForm({ ...form, duration_minutes: v })
                    }
                    placeholder="30"
                    placeholderTextColor={COLORS.textMuted}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            </View>

            <TouchableOpacity
              style={[st.saveBtn, saveMutation.isPending && { opacity: 0.6 }]}
              onPress={() => saveMutation.mutate()}
              disabled={saveMutation.isPending || !form.name_ar.trim()}
              activeOpacity={0.8}
            >
              {saveMutation.isPending ? (
                <ActivityIndicator size="small" color={COLORS.bg} />
              ) : (
                <Text style={st.saveBtnText}>{t("save")}</Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 14,
    padding: 32,
  },
  emptyText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 15,
    color: COLORS.textMuted,
    textAlign: "center",
  },
  emptyBtn: {
    backgroundColor: COLORS.gold,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  emptyBtnText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 14,
    color: COLORS.bg,
  },
  card: {
    flexDirection: "row",
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 12,
  },
  cardInactive: { opacity: 0.5 },
  cardBody: { flex: 1, gap: 6 },
  svcName: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 15,
    color: COLORS.textPrimary,
    textAlign: "right",
  },
  svcMeta: {
    flexDirection: "row",
    gap: 10,
    justifyContent: "flex-end",
  },
  metaChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  metaText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  cardActions: {
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  activeBadge: {
    backgroundColor: "rgba(74,222,128,0.1)",
    borderColor: "rgba(74,222,128,0.3)",
  },
  inactiveBadge: {
    backgroundColor: "rgba(248,113,113,0.1)",
    borderColor: "rgba(248,113,113,0.3)",
  },
  statusText: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 11,
  },
  iconRow: { flexDirection: "row", gap: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 20,
    borderTopWidth: 1,
    borderColor: COLORS.borderGold,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 18,
    color: COLORS.textPrimary,
  },
  inputGroup: { gap: 6 },
  inputLabel: {
    fontFamily: "Tajawal_500Medium",
    fontSize: 13,
    color: COLORS.textSecondary,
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
  saveBtn: {
    backgroundColor: COLORS.gold,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
  },
  saveBtnText: {
    fontFamily: "Tajawal_700Bold",
    fontSize: 16,
    color: COLORS.bg,
  },
});
