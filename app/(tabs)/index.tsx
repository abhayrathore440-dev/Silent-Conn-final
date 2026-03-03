import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View, Text, Pressable, StyleSheet, useColorScheme, Alert,
  ScrollView, ActivityIndicator,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useAnimatedStyle, useSharedValue, withRepeat,
  withTiming, withSequence, interpolate, Easing,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import { fetch } from "expo/fetch";
import { useAuth } from "@/context/AuthContext";
import { AppColors } from "@/constants/colors";
import { getApiUrl } from "@/lib/query-client";

interface NearbyUser {
  anonymousId: string;
  alreadyLiked: boolean;
}

function RadarRing({ delay, size }: { delay: number; size: number }) {
  const opacity = useSharedValue(0.6);
  const scale = useSharedValue(0.3);

  useEffect(() => {
    const timeout = setTimeout(() => {
      opacity.value = withRepeat(
        withSequence(
          withTiming(0.6, { duration: 0 }),
          withTiming(0, { duration: 2200, easing: Easing.out(Easing.exp) })
        ),
        -1,
        false
      );
      scale.value = withRepeat(
        withSequence(
          withTiming(0.3, { duration: 0 }),
          withTiming(1, { duration: 2200, easing: Easing.out(Easing.exp) })
        ),
        -1,
        false
      );
    }, delay);
    return () => clearTimeout(timeout);
  }, []);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      style={[
        style,
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 1.5,
          borderColor: AppColors.teal,
        },
      ]}
    />
  );
}

function NearbyCard({
  user,
  index,
  onLike,
  likingId,
}: {
  user: NearbyUser;
  index: number;
  onLike: (id: string) => void;
  likingId: string | null;
}) {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const scale = useSharedValue(1);
  const isLiking = likingId === user.anonymousId;

  const animStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[styles.nearbyCard, animStyle, { backgroundColor: C.surface, borderColor: C.border }]}>
      <View style={[styles.anonAvatar, { backgroundColor: AppColors.teal + "22" }]}>
        <Ionicons name="person" size={22} color={AppColors.teal} />
        <View style={[styles.onlineDot, { backgroundColor: AppColors.teal }]} />
      </View>
      <View style={styles.nearbyInfo}>
        <Text style={[styles.nearbyLabel, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
          Someone nearby
        </Text>
        <Text style={[styles.nearbySubLabel, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
          Available {index + 1}
        </Text>
      </View>
      <Pressable
        onPress={() => {
          scale.value = withSequence(
            withTiming(0.9, { duration: 80 }),
            withTiming(1, { duration: 80 })
          );
          onLike(user.anonymousId);
        }}
        disabled={user.alreadyLiked || isLiking}
        style={[
          styles.likeBtn,
          {
            backgroundColor: user.alreadyLiked ? AppColors.teal + "22" : C.elevated,
            borderColor: user.alreadyLiked ? AppColors.teal : C.border,
          }
        ]}
      >
        {isLiking ? (
          <ActivityIndicator size="small" color={AppColors.teal} />
        ) : (
          <Ionicons
            name={user.alreadyLiked ? "heart" : "heart-outline"}
            size={20}
            color={user.alreadyLiked ? AppColors.teal : C.textSecondary}
          />
        )}
      </Pressable>
    </Animated.View>
  );
}

export default function RadarScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const [status, setStatus] = useState<"idle" | "loading" | "active" | "error">("idle");
  const [nearbyUsers, setNearbyUsers] = useState<NearbyUser[]>([]);
  const [nearbyCount, setNearbyCount] = useState(0);
  const [likingId, setLikingId] = useState<string | null>(null);
  const [locationError, setLocationError] = useState("");
  const [matchAlert, setMatchAlert] = useState<string | null>(null);
  const intervalRef = useRef<any>(null);
  const radarPulse = useSharedValue(1);

  const updatePresence = useCallback(async () => {
    if (!token) return;
    try {
      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const baseUrl = getApiUrl();
      const url = new URL("/api/presence", baseUrl);
      await fetch(url.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ lat: loc.coords.latitude, lng: loc.coords.longitude }),
      });
      const nearbyUrl = new URL("/api/nearby", baseUrl);
      const nearbyRes = await fetch(nearbyUrl.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await nearbyRes.json();
      setNearbyUsers(data.users || []);
      setNearbyCount(data.count || 0);
    } catch (err) {
      console.error("Presence update error:", err);
    }
  }, [token]);

  const startRadar = async () => {
    setStatus("loading");
    setLocationError("");
    try {
      const { status: permStatus } = await Location.requestForegroundPermissionsAsync();
      if (permStatus !== "granted") {
        setLocationError("Location permission denied. Silent Connections needs your approximate location to find nearby people.");
        setStatus("error");
        return;
      }
      await updatePresence();
      setStatus("active");
      radarPulse.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 1000 }),
          withTiming(1, { duration: 1000 })
        ),
        -1,
        true
      );
      intervalRef.current = setInterval(updatePresence, 30000);
    } catch (err) {
      setStatus("error");
      setLocationError("Failed to start radar. Please try again.");
    }
  };

  const stopRadar = async () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setStatus("idle");
    setNearbyUsers([]);
    setNearbyCount(0);
    radarPulse.value = withTiming(1, { duration: 300 });
    if (token) {
      const baseUrl = getApiUrl();
      const url = new URL("/api/presence", baseUrl);
      await fetch(url.toString(), {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
    }
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const sendLike = async (toUserId: string) => {
    if (!token || likingId) return;
    setLikingId(toUserId);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const baseUrl = getApiUrl();
      const url = new URL("/api/likes", baseUrl);
      const res = await fetch(url.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ toUserId }),
      });
      const data = await res.json();
      if (data.matched) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setMatchAlert("It's a match! You can now chat.");
        setTimeout(() => setMatchAlert(null), 4000);
      }
      setNearbyUsers((prev) =>
        prev.map((u) => (u.anonymousId === toUserId ? { ...u, alreadyLiked: true } : u))
      );
    } catch (err) {
      console.error("Like error:", err);
    } finally {
      setLikingId(null);
    }
  };

  const radarStyle = useAnimatedStyle(() => ({
    transform: [{ scale: radarPulse.value }],
  }));

  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={[styles.headerTitle, { color: C.text, fontFamily: "Inter_700Bold" }]}>
          Radar
        </Text>
        {status === "active" && (
          <View style={[styles.activeBadge, { backgroundColor: AppColors.teal + "22" }]}>
            <View style={[styles.activeDot, { backgroundColor: AppColors.teal }]} />
            <Text style={[styles.activeBadgeText, { color: AppColors.teal, fontFamily: "Inter_600SemiBold" }]}>
              Active
            </Text>
          </View>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
        <View style={styles.radarSection}>
          <Animated.View style={[styles.radarWrap, radarStyle]}>
            {status === "active" && (
              <>
                <RadarRing delay={0} size={200} />
                <RadarRing delay={800} size={260} />
                <RadarRing delay={1600} size={320} />
              </>
            )}
            <LinearGradient
              colors={status === "active" ? [AppColors.teal + "33", AppColors.violet + "22"] : [C.elevated, C.surface]}
              style={[styles.radarCore, { borderColor: status === "active" ? AppColors.teal + "66" : C.border }]}
            >
              {status === "loading" ? (
                <ActivityIndicator size="large" color={AppColors.teal} />
              ) : (
                <Ionicons
                  name="radio-outline"
                  size={40}
                  color={status === "active" ? AppColors.teal : C.textMuted}
                />
              )}
              <Text style={[styles.radarCount, {
                color: status === "active" ? AppColors.teal : C.textMuted,
                fontFamily: "Inter_700Bold"
              }]}>
                {status === "active" ? nearbyCount : "—"}
              </Text>
              <Text style={[styles.radarLabel, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
                {status === "active"
                  ? nearbyCount === 1 ? "person nearby" : "people nearby"
                  : "radar off"}
              </Text>
            </LinearGradient>
          </Animated.View>

          {status === "error" && locationError ? (
            <View style={[styles.errorCard, { backgroundColor: C.danger + "11", borderColor: C.danger + "33" }]}>
              <Ionicons name="alert-circle-outline" size={16} color={C.danger} />
              <Text style={[styles.errorText, { color: C.danger, fontFamily: "Inter_400Regular" }]}>
                {locationError}
              </Text>
            </View>
          ) : null}

          <Pressable
            style={({ pressed }) => [styles.radarBtn, { opacity: pressed ? 0.85 : 1 }]}
            onPress={status === "active" ? stopRadar : startRadar}
            disabled={status === "loading"}
          >
            <LinearGradient
              colors={status === "active" ? ["#F85149", "#FF6B6B"] : [AppColors.teal, AppColors.violet]}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={styles.radarBtnGrad}
            >
              <Ionicons
                name={status === "active" ? "stop-circle-outline" : "play-outline"}
                size={20}
                color="#fff"
              />
              <Text style={[styles.radarBtnText, { fontFamily: "Inter_600SemiBold" }]}>
                {status === "active" ? "Stop Radar" : status === "loading" ? "Starting..." : "Start Radar"}
              </Text>
            </LinearGradient>
          </Pressable>
        </View>

        {matchAlert && (
          <View style={[styles.matchAlert, { backgroundColor: AppColors.teal + "22", borderColor: AppColors.teal + "66" }]}>
            <Ionicons name="heart" size={18} color={AppColors.teal} />
            <Text style={[styles.matchAlertText, { color: AppColors.teal, fontFamily: "Inter_600SemiBold" }]}>
              {matchAlert}
            </Text>
          </View>
        )}

        {status === "active" && nearbyUsers.length > 0 && (
          <View style={styles.nearbySection}>
            <Text style={[styles.sectionTitle, { color: C.textSecondary, fontFamily: "Inter_600SemiBold" }]}>
              NEARBY NOW
            </Text>
            {nearbyUsers.map((user, i) => (
              <NearbyCard key={user.anonymousId} user={user} index={i} onLike={sendLike} likingId={likingId} />
            ))}
          </View>
        )}

        {status === "active" && nearbyUsers.length === 0 && (
          <View style={styles.emptyNearby}>
            <Ionicons name="search-outline" size={28} color={C.textMuted} />
            <Text style={[styles.emptyText, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
              No one nearby right now
            </Text>
            <Text style={[styles.emptySubText, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
              Keep radar active — people come and go
            </Text>
          </View>
        )}

        {status === "idle" && (
          <View style={styles.idleHints}>
            {[
              { icon: "eye-off-outline", text: "Your identity stays hidden until mutual match" },
              { icon: "location-outline", text: "Only approximate location is used" },
              { icon: "timer-outline", text: "Presence auto-expires after 30 minutes" },
            ].map((h) => (
              <View key={h.icon} style={[styles.hintRow, { borderColor: C.border }]}>
                <View style={[styles.hintIcon, { backgroundColor: AppColors.teal + "11" }]}>
                  <Ionicons name={h.icon as any} size={16} color={AppColors.teal} />
                </View>
                <Text style={[styles.hintText, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
                  {h.text}
                </Text>
              </View>
            ))}
          </View>
        )}

        <View style={{ height: 120 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: 24, paddingBottom: 12,
    justifyContent: "space-between",
  },
  headerTitle: { fontSize: 28 },
  activeBadge: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20,
  },
  activeDot: { width: 7, height: 7, borderRadius: 4 },
  activeBadgeText: { fontSize: 13 },
  scrollContent: { paddingHorizontal: 24 },
  radarSection: { alignItems: "center", paddingVertical: 24 },
  radarWrap: { alignItems: "center", justifyContent: "center", width: 320, height: 320 },
  radarCore: {
    width: 140, height: 140, borderRadius: 70,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1.5, gap: 4,
  },
  radarCount: { fontSize: 28 },
  radarLabel: { fontSize: 12 },
  errorCard: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    padding: 12, borderRadius: 12, borderWidth: 1, marginTop: 8,
    width: "100%",
  },
  errorText: { fontSize: 13, flex: 1, lineHeight: 18 },
  radarBtn: { borderRadius: 16, overflow: "hidden", width: "100%", marginTop: 8 },
  radarBtnGrad: { height: 52, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  radarBtnText: { color: "#fff", fontSize: 16 },
  matchAlert: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 14, borderRadius: 14, borderWidth: 1, marginBottom: 16,
  },
  matchAlertText: { fontSize: 15 },
  nearbySection: { width: "100%" },
  sectionTitle: { fontSize: 12, letterSpacing: 1, marginBottom: 12 },
  nearbyCard: {
    flexDirection: "row", alignItems: "center",
    padding: 14, borderRadius: 16, borderWidth: 1, marginBottom: 10, gap: 12,
  },
  anonAvatar: {
    width: 44, height: 44, borderRadius: 22,
    alignItems: "center", justifyContent: "center", position: "relative",
  },
  onlineDot: {
    position: "absolute", bottom: 1, right: 1,
    width: 10, height: 10, borderRadius: 5,
    borderWidth: 1.5, borderColor: "#0D1117",
  },
  nearbyInfo: { flex: 1 },
  nearbyLabel: { fontSize: 15 },
  nearbySubLabel: { fontSize: 12, marginTop: 2 },
  likeBtn: {
    width: 40, height: 40, borderRadius: 12,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1,
  },
  emptyNearby: { alignItems: "center", paddingVertical: 32, gap: 8 },
  emptyText: { fontSize: 16 },
  emptySubText: { fontSize: 13 },
  idleHints: { gap: 10, marginTop: 8 },
  hintRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 14, borderRadius: 14, borderWidth: 1,
  },
  hintIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  hintText: { fontSize: 13, flex: 1, lineHeight: 18 },
});
