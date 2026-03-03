import React, { useState } from "react";
import {
  View, Text, Pressable, StyleSheet, useColorScheme, Switch, ActivityIndicator, ScrollView,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { AppColors } from "@/constants/colors";
import { useAuth } from "@/context/AuthContext";

export default function PreferencesScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    name: string; age: string; gender: string; situation_tags: string; photo_url: string;
  }>();
  const { updateProfile } = useAuth();
  const [crossPathAlert, setCrossPathAlert] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFinish = async () => {
    setLoading(true);
    setError("");
    try {
      await updateProfile({
        name: params.name,
        age: parseInt(params.age, 10),
        gender: params.gender,
        situation_tags: params.situation_tags?.split(",").filter(Boolean) ?? [],
        photo_url: params.photo_url || null,
        cross_path_alert: crossPathAlert,
        onboarding_complete: true,
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch (e: any) {
      setError(e.message || "Failed to save profile");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: C.bg, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.stepIndicator}>
        {[1, 2, 3, 4, 5].map((s) => (
          <View
            key={s}
            style={[
              styles.stepDot,
              { backgroundColor: AppColors.teal },
              s === 5 && { width: 24 },
            ]}
          />
        ))}
      </View>

      <Text style={[styles.title, { color: C.text, fontFamily: "Inter_700Bold" }]}>
        Privacy Preferences
      </Text>
      <Text style={[styles.subtitle, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
        You're in control of your privacy at all times.
      </Text>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
          <View style={styles.featureRow}>
            <LinearGradient
              colors={[AppColors.teal + "33", AppColors.teal + "11"]}
              style={styles.featureIcon}
            >
              <Ionicons name="location-outline" size={22} color={AppColors.teal} />
            </LinearGradient>
            <View style={styles.featureInfo}>
              <Text style={[styles.featureName, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
                Approximate Location
              </Text>
              <Text style={[styles.featureDesc, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
                Only a rough 30m area is used. Raw GPS is never stored or shared.
              </Text>
            </View>
            <Ionicons name="checkmark-circle" size={22} color={AppColors.teal} />
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border, marginTop: 12 }]}>
          <View style={styles.featureRow}>
            <LinearGradient
              colors={[AppColors.violet + "33", AppColors.violet + "11"]}
              style={styles.featureIcon}
            >
              <Ionicons name="eye-off-outline" size={22} color={AppColors.violet} />
            </LinearGradient>
            <View style={styles.featureInfo}>
              <Text style={[styles.featureName, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
                Anonymous by Default
              </Text>
              <Text style={[styles.featureDesc, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
                Your name and photo are only revealed after a mutual match.
              </Text>
            </View>
            <Ionicons name="checkmark-circle" size={22} color={AppColors.violet} />
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border, marginTop: 12 }]}>
          <View style={styles.featureRow}>
            <LinearGradient
              colors={[AppColors.teal + "33", AppColors.violet + "11"]}
              style={styles.featureIcon}
            >
              <Ionicons name="notifications-outline" size={22} color={AppColors.teal} />
            </LinearGradient>
            <View style={styles.featureInfo}>
              <Text style={[styles.featureName, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
                Cross Path Alert
              </Text>
              <Text style={[styles.featureDesc, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
                Get notified if someone you've crossed paths with is nearby again. Optional.
              </Text>
            </View>
            <Switch
              value={crossPathAlert}
              onValueChange={(v) => { setCrossPathAlert(v); Haptics.selectionAsync(); }}
              trackColor={{ false: C.border, true: AppColors.teal + "88" }}
              thumbColor={crossPathAlert ? AppColors.teal : C.textMuted}
            />
          </View>
        </View>

        <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border, marginTop: 12 }]}>
          <View style={styles.featureRow}>
            <LinearGradient
              colors={["#F8575722", "#F8575711"]}
              style={styles.featureIcon}
            >
              <Ionicons name="timer-outline" size={22} color="#F85757" />
            </LinearGradient>
            <View style={styles.featureInfo}>
              <Text style={[styles.featureName, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
                Auto-Expire Presence
              </Text>
              <Text style={[styles.featureDesc, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
                Your presence automatically disappears after 30 minutes of inactivity.
              </Text>
            </View>
            <Ionicons name="checkmark-circle" size={22} color="#F85757" />
          </View>
        </View>
      </ScrollView>

      {error ? (
        <View style={styles.errorWrap}>
          <Ionicons name="alert-circle" size={14} color={C.danger} />
          <Text style={[styles.errorText, { color: C.danger, fontFamily: "Inter_400Regular" }]}>{error}</Text>
        </View>
      ) : null}

      <Pressable
        style={({ pressed }) => [styles.primaryBtnWrap, { opacity: pressed ? 0.85 : 1 }]}
        onPress={handleFinish}
        disabled={loading}
      >
        <LinearGradient
          colors={[AppColors.teal, AppColors.violet]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={styles.primaryBtn}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={[styles.primaryBtnText, { fontFamily: "Inter_600SemiBold" }]}>Enter Silent Connections</Text>
              <Ionicons name="sparkles-outline" size={18} color="#fff" />
            </>
          )}
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 28 },
  stepIndicator: { flexDirection: "row", gap: 6, marginBottom: 28 },
  stepDot: { height: 4, width: 10, borderRadius: 2 },
  title: { fontSize: 26, marginBottom: 6 },
  subtitle: { fontSize: 14, lineHeight: 20, marginBottom: 24 },
  scroll: { flex: 1, marginBottom: 16 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  featureIcon: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  featureInfo: { flex: 1 },
  featureName: { fontSize: 14, marginBottom: 2 },
  featureDesc: { fontSize: 12, lineHeight: 17 },
  errorWrap: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
  errorText: { fontSize: 13 },
  primaryBtnWrap: { borderRadius: 16, overflow: "hidden" },
  primaryBtn: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryBtnText: { color: "#fff", fontSize: 16 },
});
