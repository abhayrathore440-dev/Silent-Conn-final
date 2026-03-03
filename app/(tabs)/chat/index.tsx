import React from "react";
import {
  View, Text, Pressable, StyleSheet, useColorScheme,
  FlatList, ActivityIndicator, RefreshControl,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useQuery } from "@tanstack/react-query";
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
  last_message: string | null;
  last_message_at: string | null;
  created_at: string;
  chat_unlocked_at: string;
}

function ChatRow({ match, onPress }: { match: Match; onPress: () => void }) {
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
        styles.chatRow,
        { backgroundColor: C.surface, borderColor: C.border, opacity: pressed ? 0.8 : 1 }
      ]}
    >
      <View style={[styles.avatar, { backgroundColor: AppColors.teal + "22" }]}>
        <Text style={[styles.avatarText, { color: AppColors.teal, fontFamily: "Inter_700Bold" }]}>
          {match.name ? match.name[0].toUpperCase() : "?"}
        </Text>
      </View>
      <View style={styles.chatInfo}>
        <View style={styles.chatTopRow}>
          <Text style={[styles.chatName, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
            {match.name}
          </Text>
          <View style={styles.chatMeta}>
            {isIntrovert && (
              <Ionicons name="leaf-outline" size={12} color={AppColors.violet} />
            )}
            <Text style={[styles.chatTime, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
              {timeAgo}
            </Text>
          </View>
        </View>
        <Text
          style={[styles.lastMsg, { color: match.last_message ? C.textSecondary : C.textMuted, fontFamily: "Inter_400Regular" }]}
          numberOfLines={1}
        >
          {match.last_message || (isIntrovert ? "Introvert mode — emoji only" : "Say something...")}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={14} color={C.textMuted} />
    </Pressable>
  );
}

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "now";
  if (diffMins < 60) return `${diffMins}m`;
  const h = Math.floor(diffMins / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export default function ChatListScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const { token } = useAuth();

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
          Chats
        </Text>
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
            <Ionicons name="chatbubbles-outline" size={36} color={AppColors.teal} />
          </LinearGradient>
          <Text style={[styles.emptyTitle, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
            No conversations yet
          </Text>
          <Text style={[styles.emptyDesc, { color: C.textSecondary, fontFamily: "Inter_400Regular" }]}>
            Get a mutual match to unlock chat. Go to Matches to start.
          </Text>
        </View>
      ) : (
        <FlatList
          data={matches}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => (
            <ChatRow
              match={item}
              onPress={() => router.push({ pathname: "/chat/[id]", params: { id: item.id, name: item.name } })}
            />
          )}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl refreshing={!!isRefetching} onRefresh={refetch} tintColor={AppColors.teal} />
          }
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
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
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyState: { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 40 },
  emptyIcon: { width: 80, height: 80, borderRadius: 24, alignItems: "center", justifyContent: "center", marginBottom: 20 },
  emptyTitle: { fontSize: 18, marginBottom: 8 },
  emptyDesc: { fontSize: 14, textAlign: "center", lineHeight: 20 },
  list: { paddingHorizontal: 20, paddingTop: 8 },
  chatRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 14, borderRadius: 16, borderWidth: 1,
  },
  avatar: { width: 50, height: 50, borderRadius: 25, alignItems: "center", justifyContent: "center" },
  avatarText: { fontSize: 20 },
  chatInfo: { flex: 1 },
  chatTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  chatName: { fontSize: 15 },
  chatMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  chatTime: { fontSize: 11 },
  lastMsg: { fontSize: 13, marginTop: 3 },
});
