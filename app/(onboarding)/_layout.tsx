import { Stack } from "expo-router";
import { useColorScheme } from "react-native";

export default function OnboardingLayout() {
  const isDark = useColorScheme() === "dark";
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: isDark ? "#0D1117" : "#FFFFFF" },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="age-gate" />
      <Stack.Screen name="profile-setup" />
      <Stack.Screen name="situation" />
      <Stack.Screen name="photo" />
      <Stack.Screen name="preferences" />
    </Stack>
  );
}
