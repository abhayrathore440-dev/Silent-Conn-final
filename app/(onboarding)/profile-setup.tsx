import React, { useState } from "react";
import {
  View, Text, TextInput, Pressable, StyleSheet,
  useColorScheme, ScrollView, KeyboardAvoidingView, Platform,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { AppColors } from "@/constants/colors";

const GENDERS = ["Man", "Woman", "Non-binary", "Prefer not to say"];

export default function ProfileSetupScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [error, setError] = useState("");

  const handleNext = () => {
    if (!name.trim()) { setError("Please enter your name"); return; }
    const ageNum = parseInt(age, 10);
    if (!age || isNaN(ageNum) || ageNum < 18 || ageNum > 100) {
      setError("Age must be between 18 and 100");
      return;
    }
    if (!gender) { setError("Please select your gender"); return; }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    router.push({
      pathname: "/(onboarding)/situation",
      params: { name: name.trim(), age, gender },
    });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.bg }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.container, { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 24 }]}>
          <View style={styles.stepIndicator}>
            {[1, 2, 3, 4, 5].map((s) => (
              <View
                key={s}
                style={[
                  styles.stepDot,
                  { backgroundColor: s <= 2 ? AppColors.teal : C.border },
                  s === 2 && { width: 24 },
                ]}
              />
            ))}
          </View>

          <Text style={[styles.title, { color: C.text, fontFamily: "Inter_700Bold" }]}>
            Your Profile
          </Text>
          <Text style={[styles.subtitle, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
            Tell us a little about yourself
          </Text>

          <View style={styles.form}>
            <Text style={[styles.label, { color: C.textSecondary, fontFamily: "Inter_500Medium" }]}>Name</Text>
            <View style={[styles.inputWrap, { backgroundColor: C.inputBg, borderColor: C.border }]}>
              <Ionicons name="person-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: C.text, fontFamily: "Inter_400Regular" }]}
                placeholder="Your first name"
                placeholderTextColor={C.placeholder}
                value={name}
                onChangeText={setName}
                maxLength={30}
                autoCapitalize="words"
              />
            </View>

            <Text style={[styles.label, { color: C.textSecondary, fontFamily: "Inter_500Medium", marginTop: 20 }]}>Age</Text>
            <View style={[styles.inputWrap, { backgroundColor: C.inputBg, borderColor: C.border }]}>
              <Ionicons name="calendar-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: C.text, fontFamily: "Inter_400Regular" }]}
                placeholder="Your age"
                placeholderTextColor={C.placeholder}
                value={age}
                onChangeText={setAge}
                keyboardType="number-pad"
                maxLength={3}
              />
            </View>

            <Text style={[styles.label, { color: C.textSecondary, fontFamily: "Inter_500Medium", marginTop: 20 }]}>Gender</Text>
            <View style={styles.genderRow}>
              {GENDERS.map((g) => (
                <Pressable
                  key={g}
                  onPress={() => { setGender(g); Haptics.selectionAsync(); }}
                  style={[
                    styles.genderChip,
                    {
                      backgroundColor: gender === g ? AppColors.teal + "22" : C.inputBg,
                      borderColor: gender === g ? AppColors.teal : C.border,
                    }
                  ]}
                >
                  <Text style={[
                    styles.genderText,
                    { color: gender === g ? AppColors.teal : C.text, fontFamily: "Inter_500Medium" }
                  ]}>
                    {g}
                  </Text>
                </Pressable>
              ))}
            </View>

            {error ? (
              <View style={styles.errorWrap}>
                <Ionicons name="alert-circle" size={14} color={C.danger} />
                <Text style={[styles.errorText, { color: C.danger, fontFamily: "Inter_400Regular" }]}>{error}</Text>
              </View>
            ) : null}
          </View>

          <Pressable
            style={({ pressed }) => [styles.primaryBtnWrap, { opacity: pressed ? 0.85 : 1 }]}
            onPress={handleNext}
          >
            <LinearGradient
              colors={[AppColors.teal, AppColors.violet]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.primaryBtn}
            >
              <Text style={[styles.primaryBtnText, { fontFamily: "Inter_600SemiBold" }]}>Continue</Text>
              <Ionicons name="arrow-forward" size={18} color="#fff" />
            </LinearGradient>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 28 },
  stepIndicator: { flexDirection: "row", gap: 6, marginBottom: 32 },
  stepDot: { height: 4, width: 10, borderRadius: 2 },
  title: { fontSize: 26, marginBottom: 6 },
  subtitle: { fontSize: 14, marginBottom: 32 },
  form: { flex: 1 },
  label: { fontSize: 13, marginBottom: 8 },
  inputWrap: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 14, height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15 },
  genderRow: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  genderChip: {
    paddingHorizontal: 16, paddingVertical: 10,
    borderRadius: 20, borderWidth: 1,
  },
  genderText: { fontSize: 14 },
  errorWrap: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 14 },
  errorText: { fontSize: 13 },
  primaryBtnWrap: { borderRadius: 16, overflow: "hidden", marginTop: 24 },
  primaryBtn: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryBtnText: { color: "#fff", fontSize: 16 },
});
