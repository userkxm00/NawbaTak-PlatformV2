import "../global.css";
import "react-native-url-polyfill/auto";
import {
  Tajawal_400Regular,
  Tajawal_500Medium,
  Tajawal_700Bold,
  Tajawal_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/tajawal";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import React, { useEffect, useRef } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { router } from "expo-router";

import { AuthProvider } from "@/context/AuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { COLORS } from "@/constants/colors";

SplashScreen.preventAutoHideAsync();

// Configure how notifications are presented when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: COLORS.bg },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(setup)" options={{ animation: "fade" }} />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen
        name="salon/[id]"
        options={{ animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="booking/queue"
        options={{ animation: "slide_from_bottom", presentation: "modal" }}
      />
      <Stack.Screen
        name="booking/appointment"
        options={{ animation: "slide_from_bottom", presentation: "modal" }}
      />
      <Stack.Screen
        name="queue-tracker"
        options={{ animation: "slide_from_bottom", presentation: "modal" }}
      />
      <Stack.Screen
        name="salon-settings"
        options={{ animation: "slide_from_right" }}
      />
      {/* Barber Dashboard Screens */}
      <Stack.Screen
        name="dashboard/analytics"
        options={{ animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="dashboard/services"
        options={{ animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="dashboard/reviews"
        options={{ animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="dashboard/appointments"
        options={{ animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="dashboard/staff"
        options={{ animation: "slide_from_right" }}
      />
      <Stack.Screen
        name="dashboard/subscription"
        options={{ animation: "slide_from_right" }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Tajawal_400Regular,
    Tajawal_500Medium,
    Tajawal_700Bold,
    Tajawal_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const notificationListener = useRef<Notifications.EventSubscription | null>(
    null
  );
  const responseListener = useRef<Notifications.EventSubscription | null>(null);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  // Push notification listeners
  useEffect(() => {
    // Handle notification received while app is in foreground
    notificationListener.current =
      Notifications.addNotificationReceivedListener((notification) => {
        // Notification is shown via the handler above
        console.log("Notification received:", notification.request.content);
      });

    // Handle notification tapped / opened
    responseListener.current =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data;
        // Navigate based on notification data
        if (data?.type === "queue_turn" && data?.entryId) {
          router.push({
            pathname: "/queue-tracker",
            params: { id: data.entryId as string },
          });
        } else if (data?.type === "appointment_reminder" && data?.salonId) {
          router.push({
            pathname: "/salon/[id]",
            params: { id: data.salonId as string },
          });
        } else {
          // Default: go to notifications tab
          router.push("/(tabs)/notifications");
        }
      });

    return () => {
      notificationListener.current?.remove();
      responseListener.current?.remove();
    };
  }, []);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <LanguageProvider>
            <AuthProvider>
              <StatusBar style="light" />
              <RootLayoutNav />
            </AuthProvider>
          </LanguageProvider>
        </GestureHandlerRootView>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
