import React, { useState } from "react";
import {
  View, Text, Pressable, StyleSheet, useColorScheme, ScrollView,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { AppColors } from "@/constants/colors";

const SITUATIONS = [
  { label: "Cafe", icon: "cafe-outline" },
  { label: "Train / Metro", icon: "train-outline" },
  { label: "Mall", icon: "bag-outline" },
  { label: "College", icon: "school-outline" },
  { label: "Street Food", icon: "restaurant-outline" },
  { label: "Park", icon: "leaf-outline" },
  { label: "Library", icon: "book-outline" },
  { label: "Gym", icon: "barbell-outline" },
  { label: "Bus Stop", icon: "bus-outline" },
  { label: "Airport", icon: "airplane-outline" },
  { label: "Hospital", icon: "medical-outline" },
  { label: "Office", icon: "briefcase-outline" },
];

export default function SituationScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ name: string; age: string; gender: string }>();
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState("");

  const toggle = (tag: string) => {
    Haptics.selectionAsync();
    setSelected((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleNext = () => {
    if (selected.length === 0) {
      setError("Select at least one situation");
      return;
    }
    router.push({
      pathname: "/(onboarding)/photo",
      params: { ...params, situation_tags: selected.join(",") },
    });
  };

  return (
    <View style={[styles.container, { backgroundColor: C.bg, paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.stepIndicator}>
        {[1, 2, 3, 4, 5].map((s) => (
          <View
            key={s}
            style={[
              styles.stepDot,
              { backgroundColor: s <= 3 ? AppColors.teal : C.border },
              s === 3 && { width: 24 },
            ]}
          />
        ))}
      </View>

      <Text style={[styles.title, { color: C.text, fontFamily: "Inter_700Bold" }]}>
        Where Are You?
      </Text>
      <Text style={[styles.subtitle, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
        Select your current situation. Others in the same context can discover you.
      </Text>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.grid}
      >
        {SITUATIONS.map((s) => {
          const isSelected = selected.includes(s.label);
          return (
            <Pressable
              key={s.label}
              onPress={() => toggle(s.label)}
              style={[
                styles.chip,
                {
                  backgroundColor: isSelected ? AppColors.teal + "22" : C.inputBg,
                  borderColor: isSelected ? AppColors.teal : C.border,
                }
              ]}
            >
              <Ionicons
                name={s.icon as any}
                size={20}
                color={isSelected ? AppColors.teal : C.textMuted}
              />
              <Text style={[
                styles.chipText,
                { color: isSelected ? AppColors.teal : C.text, fontFamily: "Inter_500Medium" }
              ]}>
                {s.label}
              </Text>
              {isSelected && (
                <View style={styles.checkMark}>
                  <Ionicons name="checkmark" size={12} color={AppColors.teal} />
                </View>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      {error ? (
        <View style={styles.errorWrap}>
          <Ionicons name="alert-circle" size={14} color={C.danger} />
          <Text style={[styles.errorText, { color: C.danger, fontFamily: "Inter_400Regular" }]}>{error}</Text>
        </View>
      ) : null}

      <Pressable
        style={({ pressed }) => [styles.primaryBtnWrap, { opacity: pressed ? 0.85 : 1 }]}
        onPress={handleNext}
      >
        <LinearGradient
          colors={[AppColors.teal, AppColors.violet]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={styles.primaryBtn}
        >
          <Text style={[styles.primaryBtnText, { fontFamily: "Inter_600SemiBold" }]}>
            Continue {selected.length > 0 ? `(${selected.length} selected)` : ""}
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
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
  scroll: { flex: 1 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10, paddingBottom: 16 },
  chip: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 14, paddingVertical: 12,
    borderRadius: 14, borderWidth: 1.5,
    minWidth: "47%",
  },
  chipText: { fontSize: 14, flex: 1 },
  checkMark: {
    width: 18, height: 18, borderRadius: 9,
    borderWidth: 1, borderColor: AppColors.teal,
    alignItems: "center", justifyContent: "center",
  },
  errorWrap: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 12 },
  errorText: { fontSize: 13 },
  primaryBtnWrap: { borderRadius: 16, overflow: "hidden" },
  primaryBtn: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryBtnText: { color: "#fff", fontSize: 16 },
});
