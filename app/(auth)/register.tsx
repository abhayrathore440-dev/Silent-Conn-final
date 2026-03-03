import React, { useState, useRef } from "react";
import {
  View, Text, TextInput, Pressable, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator,
  useColorScheme, ScrollView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { useAuth } from "@/context/AuthContext";
import { AppColors } from "@/constants/colors";

export default function RegisterScreen() {
  const { register } = useAuth();
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const passRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const handleRegister = async () => {
    if (!email.trim() || !password || !confirmPass) {
      setError("All fields are required");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (password !== confirmPass) {
      setError("Passwords do not match");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setError("");
    setLoading(true);
    try {
      await register(email.trim(), password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setError(e.message || "Registration failed");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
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
        <View style={[styles.container, { paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24 }]}>
          <Pressable
            style={[styles.backBtn, { backgroundColor: C.elevated, borderColor: C.border }]}
            onPress={() => router.replace("/(auth)/login")}
          >
            <Ionicons name="arrow-back" size={20} color={C.text} />
          </Pressable>

          <View style={styles.header}>
            <LinearGradient
              colors={[AppColors.teal, AppColors.violet]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logoGradient}
            >
              <Ionicons name="person-add-outline" size={28} color="#fff" />
            </LinearGradient>
            <Text style={[styles.title, { color: C.text, fontFamily: "Inter_700Bold" }]}>
              Create Account
            </Text>
            <Text style={[styles.subtitle, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
              Join Silent Connections
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={[styles.label, { color: C.textSecondary, fontFamily: "Inter_500Medium" }]}>Email</Text>
            <View style={[styles.inputWrap, { backgroundColor: C.inputBg, borderColor: C.border }]}>
              <Ionicons name="mail-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
              <TextInput
                style={[styles.input, { color: C.text, fontFamily: "Inter_400Regular" }]}
                placeholder="you@email.com"
                placeholderTextColor={C.placeholder}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="next"
                onSubmitEditing={() => passRef.current?.focus()}
              />
            </View>

            <Text style={[styles.label, { color: C.textSecondary, fontFamily: "Inter_500Medium", marginTop: 16 }]}>Password</Text>
            <View style={[styles.inputWrap, { backgroundColor: C.inputBg, borderColor: C.border }]}>
              <Ionicons name="lock-closed-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
              <TextInput
                ref={passRef}
                style={[styles.input, { color: C.text, fontFamily: "Inter_400Regular" }]}
                placeholder="Min 8 characters"
                placeholderTextColor={C.placeholder}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                returnKeyType="next"
                onSubmitEditing={() => confirmRef.current?.focus()}
              />
              <Pressable onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                <Ionicons name={showPass ? "eye-outline" : "eye-off-outline"} size={18} color={C.textMuted} />
              </Pressable>
            </View>

            <Text style={[styles.label, { color: C.textSecondary, fontFamily: "Inter_500Medium", marginTop: 16 }]}>Confirm Password</Text>
            <View style={[styles.inputWrap, { backgroundColor: C.inputBg, borderColor: C.border }]}>
              <Ionicons name="lock-closed-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
              <TextInput
                ref={confirmRef}
                style={[styles.input, { color: C.text, fontFamily: "Inter_400Regular" }]}
                placeholder="Re-enter password"
                placeholderTextColor={C.placeholder}
                value={confirmPass}
                onChangeText={setConfirmPass}
                secureTextEntry={!showPass}
                returnKeyType="done"
                onSubmitEditing={handleRegister}
              />
            </View>

            {error ? (
              <View style={styles.errorWrap}>
                <Ionicons name="alert-circle" size={14} color={C.danger} />
                <Text style={[styles.errorText, { color: C.danger, fontFamily: "Inter_400Regular" }]}>{error}</Text>
              </View>
            ) : null}

            <Pressable
              style={({ pressed }) => [styles.primaryBtnWrap, { opacity: pressed ? 0.85 : 1, marginTop: 28 }]}
              onPress={handleRegister}
              disabled={loading}
            >
              <LinearGradient
                colors={[AppColors.teal, AppColors.violet]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtn}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={[styles.primaryBtnText, { fontFamily: "Inter_600SemiBold" }]}>Create Account</Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
              Already have an account?
            </Text>
            <Pressable onPress={() => router.replace("/(auth)/login")}>
              <Text style={[styles.footerLink, { color: AppColors.teal, fontFamily: "Inter_600SemiBold" }]}>
                {" "}Sign In
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 28 },
  backBtn: {
    width: 40, height: 40, borderRadius: 10, borderWidth: 1,
    alignItems: "center", justifyContent: "center", marginBottom: 24,
  },
  header: { alignItems: "center", marginBottom: 40 },
  logoGradient: {
    width: 64, height: 64, borderRadius: 18,
    alignItems: "center", justifyContent: "center", marginBottom: 14,
  },
  title: { fontSize: 24, marginBottom: 6 },
  subtitle: { fontSize: 14 },
  form: {},
  label: { fontSize: 13, marginBottom: 8 },
  inputWrap: {
    flexDirection: "row", alignItems: "center",
    borderRadius: 12, borderWidth: 1,
    paddingHorizontal: 14, height: 52,
  },
  inputIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15 },
  eyeBtn: { padding: 4 },
  errorWrap: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  errorText: { fontSize: 13 },
  primaryBtnWrap: { borderRadius: 14, overflow: "hidden" },
  primaryBtn: { height: 54, alignItems: "center", justifyContent: "center" },
  primaryBtnText: { color: "#fff", fontSize: 16 },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: "auto", paddingTop: 32 },
  footerText: { fontSize: 14 },
  footerLink: { fontSize: 14 },
});
