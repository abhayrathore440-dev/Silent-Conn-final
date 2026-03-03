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

export default function LoginScreen() {
  const { login } = useAuth();
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const passRef = useRef<TextInput>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError("Please enter your email and password");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setError("");
    setLoading(true);
    try {
      await login(email.trim(), password);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e: any) {
      setError(e.message || "Login failed");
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
          <View style={styles.header}>
            <LinearGradient
              colors={[AppColors.teal, AppColors.violet]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logoGradient}
            >
              <Ionicons name="radio-outline" size={32} color="#fff" />
            </LinearGradient>
            <Text style={[styles.appName, { color: C.text, fontFamily: "Inter_700Bold" }]}>
              Silent Connections
            </Text>
            <Text style={[styles.tagline, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
              Find people nearby, silently
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={[styles.label, { color: C.textSecondary, fontFamily: "Inter_500Medium" }]}>
              Email
            </Text>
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
                autoComplete="email"
                returnKeyType="next"
                onSubmitEditing={() => passRef.current?.focus()}
              />
            </View>

            <Text style={[styles.label, { color: C.textSecondary, fontFamily: "Inter_500Medium", marginTop: 16 }]}>
              Password
            </Text>
            <View style={[styles.inputWrap, { backgroundColor: C.inputBg, borderColor: C.border }]}>
              <Ionicons name="lock-closed-outline" size={18} color={C.textMuted} style={styles.inputIcon} />
              <TextInput
                ref={passRef}
                style={[styles.input, { color: C.text, fontFamily: "Inter_400Regular" }]}
                placeholder="Enter password"
                placeholderTextColor={C.placeholder}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                returnKeyType="done"
                onSubmitEditing={handleLogin}
              />
              <Pressable onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                <Ionicons name={showPass ? "eye-outline" : "eye-off-outline"} size={18} color={C.textMuted} />
              </Pressable>
            </View>

            {error ? (
              <View style={styles.errorWrap}>
                <Ionicons name="alert-circle" size={14} color={C.danger} />
                <Text style={[styles.errorText, { color: C.danger, fontFamily: "Inter_400Regular" }]}>
                  {error}
                </Text>
              </View>
            ) : null}

            <Pressable
              style={({ pressed }) => [styles.primaryBtnWrap, { opacity: pressed ? 0.85 : 1, marginTop: 28 }]}
              onPress={handleLogin}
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
                  <Text style={[styles.primaryBtnText, { fontFamily: "Inter_600SemiBold" }]}>
                    Sign In
                  </Text>
                )}
              </LinearGradient>
            </Pressable>
          </View>

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
              New here?
            </Text>
            <Pressable onPress={() => router.replace("/(auth)/register")}>
              <Text style={[styles.footerLink, { color: AppColors.teal, fontFamily: "Inter_600SemiBold" }]}>
                {" "}Create an account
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
  header: { alignItems: "center", marginBottom: 48 },
  logoGradient: {
    width: 72, height: 72, borderRadius: 22,
    alignItems: "center", justifyContent: "center",
    marginBottom: 16,
  },
  appName: { fontSize: 26, marginBottom: 6 },
  tagline: { fontSize: 15 },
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
