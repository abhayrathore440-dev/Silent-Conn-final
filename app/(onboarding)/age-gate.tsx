import React, { useRef } from "react";
import { View, Text, Pressable, StyleSheet, useColorScheme, Animated } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { AppColors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";

export default function AgeGateScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const { logout } = useAuth();
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const shake = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  return (
    <View style={[styles.container, { backgroundColor: C.bg, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.stepIndicator}>
        {[1, 2, 3, 4, 5].map((s) => (
          <View
            key={s}
            style={[
              styles.stepDot,
              { backgroundColor: s === 1 ? AppColors.teal : C.border },
              s === 1 && { width: 24 },
            ]}
          />
        ))}
      </View>

      <View style={styles.content}>
        <LinearGradient
          colors={[AppColors.teal + "22", AppColors.violet + "22"]}
          style={styles.iconWrap}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        >
          <Ionicons name="shield-checkmark-outline" size={48} color={AppColors.teal} />
        </LinearGradient>

        <Text style={[styles.title, { color: C.text, fontFamily: "Inter_700Bold" }]}>
          Age Verification
        </Text>
        <Text style={[styles.description, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
          Silent Connections is for adults only. You must be 18 years or older to use this app.
        </Text>
        <Text style={[styles.description, { color: C.textSecondary, fontFamily: "Inter_400Regular", marginTop: 8 }]}>
          This platform is designed for respectful, private connections. We take your safety seriously.
        </Text>
      </View>

      <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
        <Pressable
          style={({ pressed }) => [styles.primaryBtnWrap, { opacity: pressed ? 0.85 : 1 }]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push("/(onboarding)/profile-setup");
          }}
        >
          <LinearGradient
            colors={[AppColors.teal, AppColors.violet]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.primaryBtn}
          >
            <Text style={[styles.primaryBtnText, { fontFamily: "Inter_600SemiBold" }]}>
              I am 18 or older — Continue
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </LinearGradient>
        </Pressable>

        <Pressable
          style={styles.secondaryBtn}
          onPress={shake}
        >
          <Text style={[styles.secondaryBtnText, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
            I am under 18 — Exit
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 28 },
  stepIndicator: { flexDirection: "row", gap: 6, marginBottom: 48 },
  stepDot: { height: 4, width: 10, borderRadius: 2 },
  content: { flex: 1, justifyContent: "center", alignItems: "center" },
  iconWrap: {
    width: 100, height: 100, borderRadius: 30,
    alignItems: "center", justifyContent: "center", marginBottom: 28,
  },
  title: { fontSize: 28, textAlign: "center", marginBottom: 16 },
  description: { fontSize: 15, textAlign: "center", lineHeight: 22, marginBottom: 4 },
  primaryBtnWrap: { borderRadius: 16, overflow: "hidden", marginBottom: 12 },
  primaryBtn: {
    height: 56, flexDirection: "row",
    alignItems: "center", justifyContent: "center", gap: 8,
  },
  primaryBtnText: { color: "#fff", fontSize: 16 },
  secondaryBtn: { height: 50, alignItems: "center", justifyContent: "center" },
  secondaryBtnText: { fontSize: 14 },
});
