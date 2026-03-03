import { router } from "expo-router";
import { View, Text, Pressable, StyleSheet, useColorScheme } from "react-native";
import { AppColors } from "@/constants/colors";

export default function NotFoundScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
      <Text style={[styles.title, { color: C.text, fontFamily: "Inter_700Bold" }]}>
        Screen not found
      </Text>
      <Pressable
        onPress={() => router.replace("/(tabs)")}
        style={[styles.btn, { backgroundColor: AppColors.teal }]}
      >
        <Text style={[styles.btnText, { fontFamily: "Inter_600SemiBold" }]}>Go Home</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", gap: 20 },
  title: { fontSize: 22 },
  btn: { paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  btnText: { color: "#fff", fontSize: 16 },
});
