import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withDelay,
  Easing,
  interpolate,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import { COLORS } from "@/constants/colors";

function LoadingScreen() {
  const scissorsRotate = useSharedValue(0);
  const shimmer = useSharedValue(0);
  const logoScale = useSharedValue(0.6);
  const logoOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);

  useEffect(() => {
    scissorsRotate.value = withRepeat(
      withSequence(
        withTiming(-15, { duration: 400, easing: Easing.out(Easing.back(1.5)) }),
        withTiming(15, { duration: 400, easing: Easing.out(Easing.back(1.5)) })
      ),
      -1,
      true
    );
    shimmer.value = withRepeat(
      withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
      -1,
      true
    );
    logoScale.value = withTiming(1, { duration: 700, easing: Easing.out(Easing.back(1.2)) });
    logoOpacity.value = withTiming(1, { duration: 600 });
    textOpacity.value = withDelay(400, withTiming(1, { duration: 600 }));
  }, []);

  const scissorsStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${scissorsRotate.value}deg` }],
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  const shimmerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shimmer.value, [0, 1], [0.5, 1]),
  }));

  return (
    <View style={styles.container}>
      <Animated.View style={[styles.logoWrap, logoStyle]}>
        <View style={styles.iconCircle}>
          <Animated.View style={scissorsStyle}>
            <Ionicons name="cut" size={44} color={COLORS.gold} />
          </Animated.View>
        </View>
        <Animated.Text style={[styles.brandText, shimmerStyle]}>نوبتك</Animated.Text>
        <Animated.Text style={[styles.subText, textStyle]}>منصة الحجز الذكي للصالونات</Animated.Text>
      </Animated.View>
      <Animated.View style={[styles.loader, textStyle]}>
        <View style={styles.loaderDot} />
        <View style={[styles.loaderDot, { opacity: 0.6 }]} />
        <View style={[styles.loaderDot, { opacity: 0.3 }]} />
      </Animated.View>
    </View>
  );
}

export default function IndexScreen() {
  const { session, loading, profile } = useAuth();
  const [salonChecked, setSalonChecked] = useState(false);
  const [hasSalon, setHasSalon] = useState<boolean | null>(null);

  useEffect(() => {
    if (!session || !profile) return;
    if (profile.role !== "barber") {
      setSalonChecked(true);
      return;
    }
    supabase
      .from("salons")
      .select("id")
      .eq("owner_id", profile.id)
      .limit(1)
      .then(({ data }) => {
        setHasSalon(data ? data.length > 0 : false);
      })
      .catch(() => {
        setHasSalon(true);
      })
      .finally(() => {
        setSalonChecked(true);
      });
  }, [session, profile]);

  if (loading) return <LoadingScreen />;
  if (!session) return <Redirect href="/(auth)" />;
  if (profile?.role === "barber" && !salonChecked) return <LoadingScreen />;
  if (profile?.role === "barber" && !hasSalon) return <Redirect href="/(setup)/salon-setup" />;
  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
    alignItems: "center",
    justifyContent: "center",
    gap: 48,
  },
  logoWrap: { alignItems: "center", gap: 16 },
  iconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: COLORS.borderGold,
    backgroundColor: COLORS.goldDim,
    alignItems: "center",
    justifyContent: "center",
  },
  brandText: {
    fontFamily: "Tajawal_800ExtraBold",
    fontSize: 42,
    color: COLORS.gold,
    letterSpacing: 2,
  },
  subText: {
    fontFamily: "Tajawal_400Regular",
    fontSize: 14,
    color: COLORS.textMuted,
  },
  loader: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  loaderDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.gold,
  },
});
