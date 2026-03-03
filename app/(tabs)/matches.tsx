import React from "react";
import {
  View, Text, Pressable, StyleSheet, useColorScheme,
  FlatList, ActivityIndicator, RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { fetch } from "expo/fetch";
import { useAuth } from "@/context/AuthContext";
import { AppColors } from "@/constants/colors";
import { getApiUrl } from "@/lib/query-client";

interface Match {
  id: string;
  other_user_id: string;
  name: string;
  photo_url: string | null;
  age: number | null;
  gender: string | null;
  situation_tags: string[] | null;
  last_message: string | null;
  last_message_at: string | null;
  created_at: string;
  chat_unlocked_at: string;
}

function MatchCard({ match, onPress }: { match: Match; onPress: () => void }) {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const unlockTime = new Date(match.chat_unlocked_at);
  const fiveMinLater = new Date(unlockTime.getTime() + 5 * 60 * 1000);
  const isIntrovert = new Date() < fiveMinLater;
  const timeAgo = match.last_message_at
    ? formatTimeAgo(new Date(match.last_message_at))
    : formatTimeAgo(new Date(match.created_at));

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.matchCard,
        { backgroundColor: C.surface, borderColor: C.border, opacity: pressed ? 0.8 : 1 }
      ]}
    >
      <View style={[styles.matchAvatar, { backgroundColor: AppColors.teal + "22" }]}>
        <Text style={[styles.avatarInitial, { color: AppColors.teal, fontFamily: "Inter_700Bold" }]}>
          {match.name ? match.name[0].toUpperCase() : "?"}
        </Text>
        <View style={[styles.onlineDot, { backgroundColor: AppColors.teal }]} />
      </View>
      <View style={styles.matchInfo}>
        <View style={styles.matchNameRow}>
          <Text style={[styles.matchName, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
            {match.name || "Anonymous"}
          </Text>
          <Text style={[styles.matchTime, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
            {timeAgo}
          </Text>
        </View>
        <View style={styles.matchMeta}>
          {match.age && (
            <Text style={[styles.matchTag, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
              {match.age}
            </Text>
          )}
          {match.situation_tags && match.situation_tags.length > 0 && (
            <View style={[styles.tagChip, { backgroundColor: AppColors.teal + "22" }]}>
              <Text style={[styles.tagChipText, { color: AppColors.teal, fontFamily: "Inter_500Medium" }]}>
                {match.situation_tags[0]}
              </Text>
            </View>
          )}
          {isIntrovert && (
            <View style={[styles.tagChip, { backgroundColor: AppColors.violet + "22" }]}>
              <Ionicons name="leaf-outline" size={10} color={AppColors.violet} />
              <Text style={[styles.tagChipText, { color: AppColors.violet, fontFamily: "Inter_500Medium" }]}>
                Introvert
              </Text>
            </View>
          )}
        </View>
        {match.last_message ? (
          <Text style={[styles.lastMessage, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]} numberOfLines={1}>
            {match.last_message}
          </Text>
        ) : (
          <Text style={[styles.lastMessage, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
            Say hello...
          </Text>
        )}
      </View>
      <Ionicons name="chevron-forward" size={16} color={C.textMuted} />
    </Pressable>
  );
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h`;
  return `${Math.floor(diffHours / 24)}d`;
}

export default function MatchesScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  const qc = useQueryClient();

  const { data: matches, isLoading, refetch, isRefetching } = useQuery<Match[]>({
    queryKey: ["/api/matches"],
    queryFn: async () => {
      const baseUrl = getApiUrl();
      const url = new URL("/api/matches", baseUrl);
      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      return data;
    },
    enabled: !!token,
  });

  return (
    <View style={[styles.container, { backgroundColor: C.bg }]}>
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <Text style={[styles.headerTitle, { color: C.text, fontFamily: "Inter_700Bold" }]}>
          Matches
        </Text>
        {matches && matches.length > 0 && (
          <View style={[styles.countBadge, { backgroundColor: AppColors.teal + "22" }]}>
            <Text style={[styles.countText, { color: AppColors.teal, fontFamily: "Inter_700Bold" }]}>
              {matches.length}
            </Text>
          </View>
        )}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={AppColors.teal} size="large" />
        </View>
      ) : !matches || matches.length === 0 ? (
        <View style={styles.emptyState}>
          <LinearGradient
            colors={[AppColors.teal + "22", AppColors.violet + "11"]}
            style={styles.emptyIcon}
          >
            <Ionicons name="heart-outline" size={36} color={AppColors.teal} />
          </LinearGradient>
          <Text style={[styles.emptyTitle, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
            No matches yet
          </Text>
          <Text style={[styles.emptyDesc, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
            Enable radar and send interest to nearby people. When it's mutual, you'll appear here.
          </Text>
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => (
            <MatchCard
              match={item}
              onPress={() => router.push({ pathname: "/chat/[id]", params: { id: item.id, name: item.name } })}
            />
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={!!isRefetching}
              onRefresh={refetch}
              tintColor={AppColors.teal}
            />
          }
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListFooterComponent={<View style={{ height: 120 }} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: 24, paddingBottom: 16,
  },
  headerTitle: { fontSize: 28 },
  countBadge: {
    width: 28, height: 28, borderRadius: 14,
    alignItems: "center", justifyContent: "center",
  },
  countText: { fontSize: 13 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  emptyTitle: { fontSize: 18, marginBottom: 8 },
  emptyDesc: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  list: { paddingHorizontal: 20, paddingTop: 8 },
  matchCard: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 14, borderRadius: 16, borderWidth: 1,
  },
  matchAvatar: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: "center", justifyContent: "center", position: "relative",
  },
  avatarInitial: { fontSize: 22 },
  onlineDot: {
    position: "absolute", bottom: 1, right: 1,
    width: 12, height: 12, borderRadius: 6,
    borderWidth: 2, borderColor: "#0D1117",
  },
  matchInfo: { flex: 1 },
  matchNameRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  matchName: { fontSize: 16 },
  matchTime: { fontSize: 11 },
  matchMeta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 3 },
  matchTag: { fontSize: 12 },
  tagChip: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8 },
  tagChipText: { fontSize: 11 },
  lastMessage: { fontSize: 13, marginTop: 4 },
});
