import * as Notifications from "expo-notifications";
import * as Device from "expo-device";
import { Platform } from "react-native";
import { supabase } from "./supabase";

/**
 * Register for push notifications and store the Expo token in Supabase.
 * Must be called after the user is authenticated.
 */
export async function registerForPushNotificationsAsync(
  userId: string
): Promise<string | null> {
  // Push notifications only work on physical devices
  if (!Device.isDevice) {
    console.log("Push notifications require a physical device");
    return null;
  }

  // Check / request permission
  const { status: existingStatus } =
    await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== "granted") {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  if (finalStatus !== "granted") {
    console.log("Push notification permission not granted");
    return null;
  }

  // Get the Expo push token
  const tokenData = await Notifications.getExpoPushTokenAsync({
    projectId: undefined, // Uses the projectId from app.json automatically
  });
  const expoPushToken = tokenData.data;

  // Upsert into push_tokens table
  const platform = Platform.OS; // 'ios' | 'android' | 'web'
  const { error } = await supabase.from("push_tokens").upsert(
    {
      user_id: userId,
      expo_token: expoPushToken,
      platform,
    },
    { onConflict: "user_id,expo_token" }
  );

  if (error) {
    console.error("Failed to save push token:", error.message);
  }

  // Android: set notification channel
  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("default", {
      name: "NawbaTak",
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: "#C9982A",
      sound: "default",
    });
  }

  return expoPushToken;
}

/**
 * Unregister push token on sign-out.
 */
export async function unregisterPushToken(userId: string): Promise<void> {
  try {
    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: undefined,
    });
    await supabase
      .from("push_tokens")
      .delete()
      .eq("user_id", userId)
      .eq("expo_token", tokenData.data);
  } catch {
    // Silently fail — user is signing out anyway
  }
}
