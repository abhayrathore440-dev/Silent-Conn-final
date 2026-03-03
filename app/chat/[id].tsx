import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View, Text, TextInput, Pressable, StyleSheet,
  useColorScheme, FlatList, ActivityIndicator, KeyboardAvoidingView, Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router, useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { fetch } from "expo/fetch";
import { useAuth } from "@/context/AuthContext";
import { AppColors } from "@/constants/colors";
import { getApiUrl } from "@/lib/query-client";

interface Message {
  id: string;
  match_id: string;
  sender_id: string;
  content: string;
  message_type: string;
  created_at: string;
}

const PRESET_MESSAGES = ["Hi there!", "How are you?", "Nice to meet you!", "What are you up to?"];
const PRESET_EMOJIS = ["", "", "", "", "", "", "", ""];

function MessageBubble({ msg, isOwn, isDark }: { msg: Message; isOwn: boolean; isDark: boolean }) {
  const C = isDark ? AppColors.dark : AppColors.light;

  return (
    <View style={[styles.bubbleWrap, isOwn && styles.bubbleWrapOwn]}>
      {isOwn ? (
        <LinearGradient
          colors={[AppColors.teal, AppColors.violet]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={[styles.bubble, styles.bubbleOwn]}
        >
          <Text style={[styles.bubbleText, { color: "#fff", fontFamily: "Inter_400Regular" }]}>
            {msg.content}
          </Text>
        </LinearGradient>
      ) : (
        <View style={[styles.bubble, { backgroundColor: C.elevated, borderColor: C.border }]}>
          <Text style={[styles.bubbleText, { color: C.text, fontFamily: "Inter_400Regular" }]}>
            {msg.content}
          </Text>
        </View>
      )}
      <Text style={[styles.bubbleTime, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
        {formatTime(new Date(msg.created_at))}
      </Text>
    </View>
  );
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function ChatDetailScreen() {
  const isDark = useColorScheme() === "dark";
  const C = isDark ? AppColors.dark : AppColors.light;
  const insets = useSafeAreaInsets();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const { token, user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [introvertMode, setIntrovertMode] = useState(false);
  const [showPresets, setShowPresets] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const intervalRef = useRef<any>(null);

  const fetchMessages = useCallback(async () => {
    if (!token || !id) return;
    try {
      const baseUrl = getApiUrl();
      const url = new URL(`/api/messages/${id}`, baseUrl);
      const res = await fetch(url.toString(), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch {}
    setLoading(false);
  }, [token, id]);

  useEffect(() => {
    fetchMessages();
    intervalRef.current = setInterval(fetchMessages, 5000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [fetchMessages]);

  const sendMessage = async (content: string, type = "text") => {
    if (!content.trim() || !token || !id || sending) return;
    setSending(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const tempMsg: Message = {
      id: `temp-${Date.now()}`,
      match_id: id,
      sender_id: user?.id || "",
      content: content.trim(),
      message_type: type,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempMsg]);
    setInput("");
    try {
      const baseUrl = getApiUrl();
      const url = new URL(`/api/messages/${id}`, baseUrl);
      const res = await fetch(url.toString(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content: content.trim(), message_type: type }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.introvert_mode) setIntrovertMode(true);
        setMessages((prev) => prev.filter((m) => m.id !== tempMsg.id));
        Alert.alert("Notice", data.error || "Failed to send");
      } else {
        setMessages((prev) => prev.map((m) => (m.id === tempMsg.id ? data : m)));
      }
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempMsg.id));
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: C.bg }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <View style={[styles.header, { paddingTop: insets.top + 8, borderBottomColor: C.border }]}>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: C.elevated }]}
        >
          <Ionicons name="arrow-back" size={20} color={C.text} />
        </Pressable>
        <View style={styles.headerInfo}>
          <View style={[styles.headerAvatar, { backgroundColor: AppColors.teal + "22" }]}>
            <Text style={[styles.headerAvatarText, { color: AppColors.teal, fontFamily: "Inter_700Bold" }]}>
              {name ? name[0].toUpperCase() : "?"}
            </Text>
          </View>
          <View>
            <Text style={[styles.headerName, { color: C.text, fontFamily: "Inter_600SemiBold" }]}>
              {name || "Anonymous"}
            </Text>
            {introvertMode && (
              <Text style={[styles.introvertLabel, { color: AppColors.violet, fontFamily: "Inter_400Regular" }]}>
                Introvert mode active
              </Text>
            )}
          </View>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={AppColors.teal} />
        </View>
      ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={({ item }) => (
            <MessageBubble msg={item} isOwn={item.sender_id === user?.id} isDark={isDark} />
          )}
          contentContainerStyle={[styles.messageList, { paddingBottom: 8 }]}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              {introvertMode && (
                <View style={[styles.introvertBanner, { backgroundColor: AppColors.violet + "22", borderColor: AppColors.violet + "33" }]}>
                  <Ionicons name="leaf-outline" size={16} color={AppColors.violet} />
                  <Text style={[styles.introvertBannerText, { color: AppColors.violet, fontFamily: "Inter_500Medium" }]}>
                    Introvert Mode — Emoji & preset messages only for the first 5 minutes
                  </Text>
                </View>
              )}
              <Text style={[styles.emptyChatText, { color: C.textMuted, fontFamily: "Inter_400Regular" }]}>
                Say hello!
              </Text>
            </View>
          }
          showsVerticalScrollIndicator={false}
        />
      )}

      {showPresets && (
        <View style={[styles.presetsWrap, { backgroundColor: C.surface, borderTopColor: C.border }]}>
          <ScrollablePresets
            onSelect={(msg) => { sendMessage(msg, "preset"); setShowPresets(false); }}
            isDark={isDark}
            C={C}
          />
        </View>
      )}

      <View style={[styles.inputWrap, { backgroundColor: C.surface, borderTopColor: C.border, paddingBottom: insets.bottom + 8 }]}>
        <Pressable
          style={[styles.presetBtn, { backgroundColor: C.elevated }]}
          onPress={() => setShowPresets(!showPresets)}
        >
          <Ionicons name={showPresets ? "close" : "happy-outline"} size={20} color={showPresets ? AppColors.violet : C.textSecondary} />
        </Pressable>
        <TextInput
          style={[styles.input, { backgroundColor: C.elevated, color: C.text, borderColor: C.border, fontFamily: "Inter_400Regular" }]}
          placeholder={introvertMode ? "Emoji or preset only..." : "Message..."}
          placeholderTextColor={C.placeholder}
          value={input}
          onChangeText={setInput}
          multiline
          returnKeyType="send"
          onSubmitEditing={() => sendMessage(input)}
        />
        <Pressable
          style={[styles.sendBtn, { opacity: input.trim() ? 1 : 0.4 }]}
          onPress={() => sendMessage(input)}
          disabled={!input.trim() || sending}
        >
          <LinearGradient
            colors={[AppColors.teal, AppColors.violet]}
            style={styles.sendGrad}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Ionicons name="send" size={16} color="#fff" />
            )}
          </LinearGradient>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

function ScrollablePresets({ onSelect, isDark, C }: { onSelect: (msg: string) => void; isDark: boolean; C: any }) {
  return (
    <View style={styles.presetsGrid}>
      {PRESET_EMOJIS.map((e) => (
        <Pressable
          key={e}
          onPress={() => onSelect(e)}
          style={[styles.presetEmoji, { backgroundColor: C.elevated }]}
        >
          <Text style={styles.presetEmojiText}>{e}</Text>
        </Pressable>
      ))}
      {PRESET_MESSAGES.map((m) => (
        <Pressable
          key={m}
          onPress={() => onSelect(m)}
          style={[styles.presetMsg, { backgroundColor: C.elevated, borderColor: C.border }]}
        >
          <Text style={[styles.presetMsgText, { color: C.text, fontFamily: "Inter_400Regular" }]}>{m}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 16, paddingBottom: 12, borderBottomWidth: 1,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
  },
  headerInfo: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  headerAvatarText: { fontSize: 18 },
  headerName: { fontSize: 16 },
  introvertLabel: { fontSize: 11, marginTop: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  messageList: { padding: 16, flexGrow: 1 },
  bubbleWrap: { marginBottom: 12, maxWidth: "78%", alignSelf: "flex-start" },
  bubbleWrapOwn: { alignSelf: "flex-end" },
  bubble: {
    paddingHorizontal: 14, paddingVertical: 10,
    borderRadius: 18, borderWidth: 1, borderColor: "transparent",
  },
  bubbleOwn: { borderRadius: 18, borderWidth: 0 },
  bubbleText: { fontSize: 15, lineHeight: 21 },
  bubbleTime: { fontSize: 10, marginTop: 3, paddingHorizontal: 4 },
  emptyChat: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 40 },
  introvertBanner: {
    flexDirection: "row", gap: 8, alignItems: "flex-start",
    padding: 12, borderRadius: 12, borderWidth: 1, marginBottom: 20,
    marginHorizontal: 20,
  },
  introvertBannerText: { fontSize: 13, flex: 1, lineHeight: 17 },
  emptyChatText: { fontSize: 14 },
  presetsWrap: { borderTopWidth: 1, paddingVertical: 12 },
  presetsGrid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: 12, gap: 8 },
  presetEmoji: { width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  presetEmojiText: { fontSize: 22 },
  presetMsg: {
    paddingHorizontal: 12, paddingVertical: 8,
    borderRadius: 20, borderWidth: 1,
  },
  presetMsgText: { fontSize: 13 },
  inputWrap: {
    flexDirection: "row", alignItems: "flex-end", gap: 10,
    paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1,
  },
  presetBtn: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  input: {
    flex: 1, borderRadius: 20, borderWidth: 1,
    paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 15, maxHeight: 100, minHeight: 40,
  },
  sendBtn: { marginBottom: 2 },
  sendGrad: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
});
