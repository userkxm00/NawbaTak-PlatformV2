import { Stack } from "expo-router";
import { COLORS } from "@/constants/colors";

export default function SetupLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.bg } }}>
      <Stack.Screen name="salon-setup" />
    </Stack>
  );
}
