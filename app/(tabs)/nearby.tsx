import React, { useState } from "react";
import {
  View, Text, Pressable, StyleSheet, useColorScheme,
  FlatList, ActivityIndicator, RefreshControl, Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { fetch } from "expo/fetch";
import { useAuth } from "@/context/AuthContext";
import { AppColors } from "@/constants/colors";
import { getApiUrl } from "@/lib/query-client";

interface PastNearby {
  id: string;
  other_user_id: string;
  name: string | null;
  age: number | null;
  gender: string | null;
  situation_tags: string[] | null;
  last_seen_at: string;
  duration_minutes: number;
  i_liked: boolean;
  matched: boolean;
}

function NearbyPersonCard({
  person,
  onLike,
  likingId,
}: {
  person: PastNearby;
  onLike: (id: string) => void;
  likingId: string | null;
}) {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const lastSeen = formatTimeAgo(new Date(person.last_seen_at));
  const isLiking = likingId === person.other_user_id;

  return (
    <View style={[styles.card, { backgroundColor: C.surface, borderColor: C.border }]}>
      <View style={[styles.cardAvatar, { backgroundColor: AppColors.violet + "22" }]}>
        <Ionicons name="person" size={20} color={AppColors.violet} />
      </View>
      <View style={styles.cardInfo}>
        <View style={styles.cardNameRow}>
          <Text style={[styles.cardName, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
            {person.matched ? person.name || "Anonymous" : "Someone nearby"}
          </Text>
          {person.matched && (
            <View style={[styles.matchedBadge, { backgroundColor: AppColors.teal + "22" }]}>
              <Ionicons name="heart" size={10} color={AppColors.teal} />
              <Text style={[styles.matchedText, { color: AppColors.teal, fontFamily: "Inter_500Medium" }]}>
                Matched
              </Text>
            </View>
          )}
        </View>
        <View style={styles.cardMeta}>
          <Ionicons name="time-outline" size={12} color={C.textMuted} />
          <Text style={[styles.cardMetaText, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
            {lastSeen} ago
          </Text>
          {person.duration_minutes > 1 && (
            <>
              <Text style={{ color: C.textMuted }}>·</Text>
              <Text style={[styles.cardMetaText, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
                {person.duration_minutes}m nearby
              </Text>
            </>
          )}
        </View>
        {person.situation_tags && person.situation_tags.length > 0 && (
          <View style={styles.tagsRow}>
            {person.situation_tags.slice(0, 2).map((t) => (
              <View key={t} style={[styles.tagChip, { backgroundColor: AppColors.teal + "11" }]}>
                <Text style={[styles.tagChipText, { color: AppColors.teal, fontFamily: "Inter_500Medium" }]}>
                  {t}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
      {!person.matched && (
        <Pressable
          onPress={() => !person.i_liked && onLike(person.other_user_id)}
          disabled={person.i_liked || isLiking}
          style={[
            styles.likeBtn,
            {
              backgroundColor: person.i_liked ? AppColors.teal + "22" : C.elevated,
              borderColor: person.i_liked ? AppColors.teal : C.border,
            }
          ]}
        >
          {isLiking ? (
            <ActivityIndicator size="small" color={AppColors.teal} />
          ) : (
            <Ionicons
              name={person.i_liked ? "heart" : "heart-outline"}
              size={18}
              color={person.i_liked ? AppColors.teal : C.textSecondary}
            />
          )}
        </Pressable>
      )}
    </View>
  );
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m`;
  const h = Math.floor(diffMins / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export default function NearbyScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const qc = useQueryClient();
  const [likingId, setLikingId] = useState<string | null>(null);

  const { data: pastNearby, isLoading, refetch, isRefetching } = useQuery<PastNearby[]>({
    queryKey: ["/api/past-nearby"],
    queryFn: async () => {
      const baseUrl = getApiUrl();
      const url = new URL("/api/past-nearby", baseUrl);
      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    enabled: !!token,
  });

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
        Alert.alert("It's a match!", "You can now chat with this person in Matches.");
      }
      qc.invalidateQueries({ queryKey: ["/api/past-nearby"] });
      qc.invalidateQueries({ queryKey: ["/api/matches"] });
    } catch (err) {
      console.error("Like error:", err);
    } finally {
      setLikingId(null);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={[styles.headerTitle, { color: C.text, fontFamily: "Inter_700Bold" }]}>
          Past Nearby
        </Text>
        <Text style={[styles.headerSub, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
          Last 48 hours
        </Text>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={AppColors.teal} size="large" />
        </View>
      ) : !pastNearby || pastNearby.length === 0 ? (
        <View style={styles.emptyState}>
          <LinearGradient
            colors={[AppColors.violet + "22", AppColors.teal + "11"]}
            style={styles.emptyIcon}
          >
            <Ionicons name="time-outline" size={36} color={AppColors.violet} />
          </LinearGradient>
          <Text style={[styles.emptyTitle, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
            No one nearby yet
          </Text>
          <Text style={[styles.emptyDesc, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
            Enable the radar when you're out. People you cross paths with will appear here for 48 hours.
          </Text>
        </View>
      ) : (
        <FlatList
          data={pastNearby}
          keyExtractor={(p) => p.id}
          renderItem={({ item }) => (
            <NearbyPersonCard person={item} onLike={sendLike} likingId={likingId} />
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={!!isRefetching} onRefresh={refetch} tintColor={AppColors.teal} />
          }
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListHeaderComponent={
            <View style={[styles.infoBar, { backgroundColor: AppColors.violet + "11", borderColor: AppColors.violet + "33" }]}>
              <Ionicons name="information-circle-outline" size={14} color={AppColors.violet} />
              <Text style={[styles.infoText, { color: AppColors.violet, fontFamily: "Inter_400Regular" }]}>
                Names are only shown after a mutual match. Identities stay private until then.
              </Text>
            </View>
          }
          ListFooterComponent={<View style={{ height: 120 }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 24, paddingBottom: 16 },
  headerTitle: { fontSize: 28 },
  headerSub: { fontSize: 13, marginTop: 2 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  emptyTitle: { fontSize: 18, marginBottom: 8 },
  emptyDesc: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  list: { paddingHorizontal: 20, paddingTop: 4 },
  infoBar: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 16,
  },
  infoText: { fontSize: 12, flex: 1, lineHeight: 17 },
  card: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 14, borderRadius: 16, borderWidth: 1,
  },
  cardAvatar: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  cardInfo: { flex: 1 },
  cardNameRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardName: { fontSize: 15 },
  matchedBadge: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  matchedText: { fontSize: 11 },
  cardMeta: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 },
  cardMetaText: { fontSize: 12 },
  tagsRow: { flexDirection: "row", gap: 6, marginTop: 6 },
  tagChip: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
  tagChipText: { fontSize: 11 },
  likeBtn: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 1 },
});
