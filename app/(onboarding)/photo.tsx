import React, { useState } from "react";
import {
  View, Text, Pressable, StyleSheet, useColorScheme, Image, ActivityIndicator,
} from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";
import * as Haptics from "expo-haptics";
import { AppColors } from "@/constants/colors";

export default function PhotoScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    name: string; age: string; gender: string; situation_tags: string;
  }>();
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pickImage = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      setPhotoUri(result.assets[0].uri);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleNext = () => {
    router.push({
      pathname: "/(onboarding)/preferences",
      params: { ...params, photo_url: photoUri || "" },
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
              { backgroundColor: s <= 4 ? AppColors.teal : C.border },
              s === 4 && { width: 24 },
            ]}
          />
        ))}
      </View>

      <Text style={[styles.title, { color: C.text, fontFamily: "Inter_700Bold" }]}>
        Profile Photo
      </Text>
      <Text style={[styles.subtitle, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
        Add a photo so matches can recognize you. It stays hidden until you mutually match.
      </Text>

      <View style={styles.photoSection}>
        <Pressable onPress={pickImage} style={styles.photoWrap}>
          {photoUri ? (
            <Image source={{ uri: photoUri }} style={styles.photo} />
          ) : (
            <LinearGradient
              colors={[C.inputBg, C.elevated]}
              style={[styles.photoPlaceholder, { borderColor: C.border }]}
            >
              <Ionicons name="camera-outline" size={40} color={C.textMuted} />
              <Text style={[styles.photoHint, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
                Tap to add photo
              </Text>
            </LinearGradient>
          )}
          <View style={[styles.cameraBtn, { backgroundColor: AppColors.teal }]}>
            <Ionicons name="camera" size={16} color="#fff" />
          </View>
        </Pressable>

        <Text style={[styles.photoNote, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
          Your photo is only revealed to mutual matches
        </Text>
      </View>

      <View style={styles.actions}>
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
              {photoUri ? "Continue" : "Skip for now"}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </LinearGradient>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 28 },
  stepIndicator: { flexDirection: "row", gap: 6, marginBottom: 28 },
  stepDot: { height: 4, width: 10, borderRadius: 2 },
  title: { fontSize: 26, marginBottom: 6 },
  subtitle: { fontSize: 14, lineHeight: 20, marginBottom: 40 },
  photoSection: { flex: 1, alignItems: "center", justifyContent: "center" },
  photoWrap: { position: "relative", marginBottom: 16 },
  photo: { width: 180, height: 180, borderRadius: 90 },
  photoPlaceholder: {
    width: 180, height: 180, borderRadius: 90,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderStyle: "dashed", gap: 8,
  },
  photoHint: { fontSize: 13 },
  cameraBtn: {
    position: "absolute", bottom: 8, right: 8,
    width: 36, height: 36, borderRadius: 18,
    alignItems: "center", justifyContent: "center",
    shadowColor: "#000", shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3, shadowRadius: 4, elevation: 4,
  },
  photoNote: { fontSize: 13, textAlign: "center" },
  actions: {},
  primaryBtnWrap: { borderRadius: 16, overflow: "hidden" },
  primaryBtn: { height: 56, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primaryBtnText: { color: "#fff", fontSize: 16 },
});
