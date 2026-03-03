import React, { useState } from "react";
import {
  View, Text, Pressable, StyleSheet, useColorScheme,
  ScrollView, Switch, Alert, ActivityIndicator, TextInput,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "@/context/AuthContext";
import { AppColors } from "@/constants/colors";

function SettingRow({
  icon, label, value, onPress, danger, rightElement, C,
}: {
  icon: string; label: string; value?: string;
  onPress?: () => void; danger?: boolean;
  rightElement?: React.ReactNode; C: any;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.settingRow,
        { backgroundColor: C.surface, borderColor: C.border, opacity: pressed && onPress ? 0.7 : 1 }
      ]}
    >
      <View style={[styles.settingIcon, { backgroundColor: danger ? "#F85149" + "22" : AppColors.teal + "22" }]}>
        <Ionicons name={icon as any} size={18} color={danger ? "#F85149" : AppColors.teal} />
      </View>
      <View style={styles.settingContent}>
        <Text style={[styles.settingLabel, { color: danger ? "#F85149" : C.text, fontFamily: "Inter_500Medium" }]}>
          {label}
        </Text>
        {value ? (
          <Text style={[styles.settingValue, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
            {value}
          </Text>
        ) : null}
      </View>
      {rightElement || (onPress && <Ionicons name="chevron-forward" size={14} color={C.textMuted} />)}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const { user, logout, updateProfile } = useAuth();
  const [saving, setSaving] = useState(false);
  const [editBio, setEditBio] = useState(false);
  const [bio, setBio] = useState(user?.bio || "");
  const [crossPath, setCrossPath] = useState(user?.cross_path_alert ?? false);

  const handlePhotoChange = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!result.canceled && result.assets[0]) {
      await updateProfile({ photo_url: result.assets[0].uri });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const saveBio = async () => {
    setSaving(true);
    try {
      await updateProfile({ bio });
      setEditBio(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {}
    setSaving(false);
  };

  const toggleCrossPath = async (val: boolean) => {
    setCrossPath(val);
    Haptics.selectionAsync();
    try {
      await updateProfile({ cross_path_alert: val });
    } catch {}
  };

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "This will permanently delete your profile, matches, messages, and all data. This cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete Account",
          style: "destructive",
          onPress: async () => {
            try {
              await updateProfile({ onboarding_complete: false });
              await logout();
            } catch {}
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={[styles.headerTitle, { color: C.text, fontFamily: "Inter_700Bold" }]}>
          Profile
        </Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileCard}>
          <Pressable onPress={handlePhotoChange} style={styles.photoWrap}>
            <LinearGradient
              colors={[AppColors.teal, AppColors.violet]}
              style={styles.photoGradient}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            >
              <Text style={[styles.photoInitial, { fontFamily: "Inter_700Bold" }]}>
                {user?.name ? user.name[0].toUpperCase() : "?"}
              </Text>
            </LinearGradient>
            <View style={[styles.photoEditBadge, { backgroundColor: C.bg, borderColor: C.border }]}>
              <Ionicons name="camera" size={12} color={C.text} />
            </View>
          </Pressable>

          <Text style={[styles.profileName, { color: C.text, fontFamily: "Inter_700Bold" }]}>
            {user?.name || "Anonymous"}
          </Text>
          <View style={styles.profileMetaRow}>
            {user?.age && (
              <Text style={[styles.profileMeta, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
                {user.age}
              </Text>
            )}
            {user?.gender && (
              <>
                <Text style={{ color: C.textMuted }}>·</Text>
                <Text style={[styles.profileMeta, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
                  {user.gender}
                </Text>
              </>
            )}
          </View>

          {user?.situation_tags && user.situation_tags.length > 0 && (
            <View style={styles.tagsRow}>
              {user.situation_tags.map((t) => (
                <View key={t} style={[styles.tagChip, { backgroundColor: AppColors.teal + "22" }]}>
                  <Text style={[styles.tagChipText, { color: AppColors.teal, fontFamily: "Inter_500Medium" }]}>
                    {t}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: C.textMuted, fontFamily: "Inter_600SemiBold" }]}>BIO</Text>
          <View style={[styles.bioCard, { backgroundColor: C.surface, borderColor: C.border }]}>
            {editBio ? (
              <>
                <TextInput
                  style={[styles.bioInput, { color: C.text, fontFamily: "Inter_400Regular" }]}
                  value={bio}
                  onChangeText={setBio}
                  multiline
                  maxLength={200}
                  placeholder="Write something about yourself..."
                  placeholderTextColor={C.placeholder}
                  autoFocus
                />
                <View style={styles.bioActions}>
                  <Pressable onPress={() => setEditBio(false)}>
                    <Text style={[styles.bioCancel, { color: C.textSecondary, fontFamily: "Inter_500Medium" }]}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={saveBio}
                    style={[styles.bioSave, { backgroundColor: AppColors.teal }]}
                    disabled={saving}
                  >
                    {saving ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={[styles.bioSaveText, { fontFamily: "Inter_600SemiBold" }]}>Save</Text>
                    )}
                  </Pressable>
                </View>
              </>
            ) : (
              <Pressable onPress={() => setEditBio(true)}>
                <Text style={[styles.bioText, { color: bio ? C.text : C.textMuted, fontFamily: "Inter_400Regular" }]}>
                  {bio || "Tap to add a bio..."}
                </Text>
                <Text style={[styles.bioEdit, { color: AppColors.teal, fontFamily: "Inter_500Medium" }]}>
                  {bio ? "Edit" : "Add bio"}
                </Text>
              </Pressable>
            )}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: C.textMuted, fontFamily: "Inter_600SemiBold" }]}>PRIVACY</Text>
          <SettingRow
            icon="notifications-outline"
            label="Cross Path Alert"
            value={crossPath ? "Enabled" : "Disabled"}
            C={C}
            rightElement={
              <Switch
                value={crossPath}
                onValueChange={toggleCrossPath}
                trackColor={{ false: C.border, true: AppColors.teal + "88" }}
                thumbColor={crossPath ? AppColors.teal : C.textMuted}
              />
            }
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: C.textMuted, fontFamily: "Inter_600SemiBold" }]}>ACCOUNT</Text>
          <SettingRow
            icon="mail-outline"
            label="Email"
            value={user?.email}
            C={C}
          />
          <View style={{ height: 10 }} />
          <SettingRow
            icon="log-out-outline"
            label="Sign Out"
            onPress={handleLogout}
            C={C}
          />
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: C.textMuted, fontFamily: "Inter_600SemiBold" }]}>DANGER ZONE</Text>
          <SettingRow
            icon="trash-outline"
            label="Delete Account"
            onPress={handleDeleteAccount}
            danger
            C={C}
          />
        </View>

        <View style={styles.footer}>
          <LinearGradient
            colors={[AppColors.teal, AppColors.violet]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.footerBadge}
          >
            <Ionicons name="radio-outline" size={14} color="#fff" />
            <Text style={[styles.footerBadgeText, { fontFamily: "Inter_600SemiBold" }]}>
              Silent Connections
            </Text>
          </LinearGradient>
          <Text style={[styles.footerVersion, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
            Version 1.0.0 · Privacy First
          </Text>
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, paddingBottom: 16 },
  headerTitle: { fontSize: 28 },
  scrollContent: { paddingHorizontal: 20 },
  profileCard: { alignItems: "center", paddingVertical: 24 },
  photoWrap: { position: "relative", marginBottom: 14 },
  photoGradient: { width: 88, height: 88, borderRadius: 44, alignItems: "center", justifyContent: "center" },
  photoInitial: { fontSize: 38, color: "#fff" },
  photoEditBadge: {
    position: "absolute", bottom: 0, right: 0,
    width: 28, height: 28, borderRadius: 14,
    alignItems: "center", justifyContent: "center", borderWidth: 2,
  },
  profileName: { fontSize: 22, marginBottom: 4 },
  profileMetaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  profileMeta: { fontSize: 14 },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, justifyContent: "center" },
  tagChip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  tagChipText: { fontSize: 12 },
  section: { marginBottom: 24 },
  sectionLabel: { fontSize: 11, letterSpacing: 0.8, marginBottom: 10 },
  bioCard: { borderRadius: 14, borderWidth: 1, padding: 14 },
  bioInput: { fontSize: 14, lineHeight: 20, minHeight: 80 },
  bioText: { fontSize: 14, lineHeight: 20 },
  bioEdit: { fontSize: 13, marginTop: 8 },
  bioActions: { flexDirection: "row", justifyContent: "flex-end", alignItems: "center", gap: 12, marginTop: 12 },
  bioCancel: { fontSize: 14 },
  bioSave: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10 },
  bioSaveText: { color: "#fff", fontSize: 14 },
  settingRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 14, borderRadius: 14, borderWidth: 1,
  },
  settingIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  settingContent: { flex: 1 },
  settingLabel: { fontSize: 15 },
  settingValue: { fontSize: 12, marginTop: 1 },
  footer: { alignItems: "center", paddingVertical: 20, gap: 8 },
  footerBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20 },
  footerBadgeText: { color: "#fff", fontSize: 12 },
  footerVersion: { fontSize: 12 },
});
