// AI assistant — the website's AssistantChat as a full screen
// (POST /api/assistant, src/lib/assistant.ts).
//
// Round-4: moved OUT of the tabs group into a Stack screen. As a
// hidden tab (href: null) expo-router 58 made the route unreachable —
// router.push('/assistant') bounced back to Home, so the floating
// button only "refreshed" the home page. As a Stack screen the same
// push opens it.
//
// Same behaviour as the website: concise replies from live DB data
// only, per-user (the server reads the signed-in account from the
// ps_session cookie — sign-in required), quick prompts, optional
// GPS location for "nearest" questions, suggested places as cards
// (tap one to open its detail), and the server's map action as an
// explicit button (the website auto-navigates after its typewriter
// finishes; on a phone an explicit button is clearer).
// Rate limits are enforced server-side (10/min per user) and the
// server's own message is shown verbatim.

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import { colors } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import {
  askAssistant,
  PRIMARY_PROMPTS,
  SECONDARY_PROMPTS,
  type AssistantMapAction,
  type SuggestedPlace,
} from '@/lib/assistant';

interface ChatMessage {
  id: string;
  role: 'me' | 'bot';
  text: string;
  suggestedPlaces?: SuggestedPlace[];
  mapAction?: AssistantMapAction | null;
  isError?: boolean;
}

const WELCOME: ChatMessage = {
  id: 'welcome-1',
  role: 'bot',
  text: 'أهلاً بيك في Port Said Hub! 👋 أنا مساعدك البورسعيدي الذكي.\n\nجاهز لمساعدتك في:\n• اقتراح أفضل المطاعم والكافيهات والمعالم 🌊\n• تحديد موقعك بالـ GPS وحساب المسافة لأقرب الأماكن 📍\n• معلومات الخروجات والمواصلات ⭐\n\nاضغط على أي سؤال سريع بالأسفل أو اكتب استفسارك مباشرة 👇',
};

function mapActionLabel(action: AssistantMapAction): string {
  if (action.kind === 'focusPlace') return 'عرض المكان على الخريطة';
  if (action.kind === 'showPlaces') return 'عرض الأماكن على الخريطة';
  if (action.kind === 'showCategory') return 'عرض التصنيف على الخريطة';
  return 'عرض الطريق على الخريطة';
}

function runMapAction(action: AssistantMapAction): void {
  if (action.kind === 'focusPlace') {
    router.push({ pathname: '/map', params: { place: action.placeId } });
  } else if (action.kind === 'showPlaces') {
    router.push('/map');
  } else if (action.kind === 'showCategory') {
    router.push({ pathname: '/map', params: { cat: action.cat } });
  } else {
    router.push({ pathname: '/map', params: { from: action.from, to: action.to } });
  }
}

// Message ids — module scope (not the render phase): the
// react-hooks/purity rule treats Date.now() inside the component as
// impure, so ids are built here instead.
let msgCounter = 0;
function nextMsgId(prefix: string): string {
  msgCounter += 1;
  return `${prefix}-${Date.now()}-${msgCounter}`;
}

export default function AssistantScreen() {
  const { user, loading } = useAuth();
  // Deep link from Home's "جرّب تسأل" chip: ?ask=<a real quick prompt>.
  const { ask } = useLocalSearchParams<{ ask?: string }>();
  const [messages, setMessages] = useState<ChatMessage[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [showMorePrompts, setShowMorePrompts] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  const scrollToEnd = () => {
    listRef.current?.scrollToEnd({ animated: true });
  };

  // useCallback so the ?ask auto-send effect below doesn't re-run
  // on every render (its deps include handleSend).
  const handleSend = useCallback(
    async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;
    setInput('');
    const userMsg: ChatMessage = { id: nextMsgId('usr'), role: 'me', text };
    const history = [...messages, userMsg].slice(-7, -1).map((m) => ({ role: m.role, text: m.text }));
    setMessages((prev) => [...prev, userMsg]);
    setSending(true);
    const result = await askAssistant(text, history, userLocation);
    setSending(false);
    if (result.ok) {
      const botMsg: ChatMessage = {
        id: nextMsgId('bot'),
        role: 'bot',
        text: result.data.reply || 'أنا معك! اسألني عن أي مكان في بورسعيد.',
        suggestedPlaces: result.data.suggestedPlaces,
        mapAction: result.data.mapAction,
      };
      setMessages((prev) => [...prev, botMsg]);
      if (result.data.userDistrict) {
        setLocationNote(`موقعك في: ${result.data.userDistrict}`);
      }
    } else {
      setMessages((prev) => [
        ...prev,
        {
          id: nextMsgId('bot-err'),
          role: 'bot',
          text: `عفواً: ${result.message}`,
          isError: true,
        },
      ]);
    }
    },
    [input, sending, messages, userLocation],
  );

  const handleReset = () => {
    setMessages([
      {
        id: nextMsgId('new'),
        role: 'bot',
        text: 'بدأنا محادثة جديدة! 🌊 اسألني عن أي مكان في بورسعيد أو اضغط على «📍» لمشاركة موقعك وحساب الأقرب إليك.',
      },
    ]);
  };

  // Auto-send the ?ask prompt once (Home chip). Guarded by a ref so
  // the effect re-running on handleSend's new identity never resends.
  const askedRef = useRef(false);
  useEffect(() => {
    if (typeof ask === 'string' && ask.trim() && user && !askedRef.current) {
      askedRef.current = true;
      void handleSend(ask);
    }
  }, [ask, user, handleSend]);

  const handleGetLocation = () => {
    setLocating(true);
    setLocationNote(null);
    Location.requestForegroundPermissionsAsync()
      .then((perm) => {
        if (perm.status !== 'granted') {
          setLocationNote('تم رفض إذن الموقع.');
          setLocating(false);
          return null;
        }
        return Location.getCurrentPositionAsync({});
      })
      .then((pos) => {
        if (!pos) return;
        setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocationNote('تم تحديد موقعك — اسأل عن أقرب الأماكن ليك.');
        setLocating(false);
      })
      .catch(() => {
        setLocationNote('تعذر تحديد موقعك الحالي.');
        setLocating(false);
      });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <FontAwesome5 name="robot" size={44} color={colors.navy} />
        <Text style={styles.gateTitle}>مساعد بورسعيد الذكي</Text>
        <Text style={styles.gateText}>
          المساعد بيجاوب من بياناتك وحسابك — سجّل الدخول الأول عشان يستخدمه.
        </Text>
        <Pressable style={styles.gateButton} onPress={() => router.push('/(tabs)/account')}>
          <Text style={styles.gateButtonText}>تسجيل الدخول</Text>
        </Pressable>
      </View>
    );
  }

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isBot = item.role === 'bot';
    return (
      <View style={[styles.msgRow, isBot ? styles.msgRowBot : styles.msgRowMe]}>
        <View
          style={[
            styles.bubble,
            isBot ? styles.bubbleBot : styles.bubbleMe,
            item.isError ? styles.bubbleError : null,
          ]}>
          <Text style={[styles.bubbleText, !isBot && styles.bubbleTextMe]}>{item.text}</Text>
          {isBot && item.suggestedPlaces && item.suggestedPlaces.length > 0 ? (
            <View style={styles.placesBox}>
              <Text style={styles.placesTitle}>الأماكن المقترحة:</Text>
              {item.suggestedPlaces.map((pl) => (
                <Pressable
                  key={pl.id}
                  style={styles.placeCard}
                  onPress={() => router.push(`/place/${pl.id}`)}>
                  <View style={styles.placeTextBox}>
                    <Text style={styles.placeName}>{pl.n}</Text>
                    <Text style={styles.placeArea}>{pl.a}</Text>
                  </View>
                  <View style={styles.placeBadges}>
                    {typeof pl.distanceKm === 'number' ? (
                      <Text style={styles.placeBadge}>{pl.distanceKm} كم</Text>
                    ) : null}
                    {pl.disc ? <Text style={styles.placeBadge}>خصم {pl.disc}%</Text> : null}
                  </View>
                </Pressable>
              ))}
            </View>
          ) : null}
          {isBot && item.mapAction ? (
            <Pressable style={styles.actionButton} onPress={() => runMapAction(item.mapAction!)}>
              <FontAwesome5 name="map-marked-alt" size={14} color={colors.white} solid />
              <Text style={styles.actionButtonText}>{mapActionLabel(item.mapAction)}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTitleBox}>
          <FontAwesome5 name="robot" size={18} color={colors.navy} solid />
          <Text style={styles.headerTitle}>مساعد بورسعيد الذكي</Text>
        </View>
        <Pressable style={styles.resetButton} onPress={handleReset}>
          <FontAwesome5 name="redo" size={14} color={colors.muted} solid />
          <Text style={styles.resetText}>جديدة</Text>
        </Pressable>
      </View>

      {locationNote ? (
        <View style={styles.locationNoteBox}>
          <Text style={styles.locationNote}>{locationNote}</Text>
        </View>
      ) : null}

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={scrollToEnd}
        ListFooterComponent={
          sending ? (
            <View style={styles.typing}>
              <ActivityIndicator size="small" color={colors.teal} />
              <Text style={styles.typingText}>المساعد يكتب الآن...</Text>
            </View>
          ) : undefined
        }
      />

      <View style={styles.promptsBox}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.promptsRow}>
          {PRIMARY_PROMPTS.map((p) => (
            <Pressable key={p.label} style={styles.promptChip} onPress={() => void handleSend(p.text)}>
              <Text style={styles.promptText}>{p.label}</Text>
            </Pressable>
          ))}
          <Pressable style={styles.promptChip} onPress={() => setShowMorePrompts((v) => !v)}>
            <Text style={styles.promptText}>{showMorePrompts ? 'أقل' : 'المزيد'}</Text>
          </Pressable>
        </ScrollView>
        {showMorePrompts ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.promptsRow}>
            {SECONDARY_PROMPTS.map((p) => (
              <Pressable key={p.label} style={styles.promptChip} onPress={() => void handleSend(p.text)}>
                <Text style={styles.promptText}>{p.label}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
      </View>

      <View style={styles.inputRow}>
        <Pressable
          style={[styles.locateButton, userLocation ? styles.locateButtonOn : null]}
          onPress={handleGetLocation}
          disabled={locating}>
          {locating ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <FontAwesome5 name="location-arrow" size={15} color={colors.white} solid />
          )}
        </Pressable>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="اسأل عن أي مكان أو مطعم في بورسعيد..."
          placeholderTextColor={colors.muted}
          textAlign="right"
          returnKeyType="send"
          onSubmitEditing={() => void handleSend()}
        />
        <Pressable
          style={[styles.sendButton, (!input.trim() || sending) && styles.buttonDisabled]}
          onPress={() => void handleSend()}
          disabled={!input.trim() || sending}>
          <FontAwesome5 name="paper-plane" size={15} color={colors.white} solid />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, padding: 24, gap: 12 },
  gateTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  gateText: { fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 22 },
  gateButton: { backgroundColor: colors.teal, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 28, marginTop: 6 },
  gateButtonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerTitleBox: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 16, fontWeight: '900', color: colors.ink },
  resetButton: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6 },
  resetText: { fontSize: 13, fontWeight: '800', color: colors.muted },
  locationNoteBox: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  locationNote: { fontSize: 12, color: colors.tealDark, textAlign: 'center' },
  listContent: { padding: 14, gap: 10 },
  msgRow: { flexDirection: 'row' },
  msgRowBot: { justifyContent: 'flex-start' },
  msgRowMe: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '86%', borderRadius: 16, padding: 12 },
  bubbleBot: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderTopRightRadius: 4 },
  bubbleMe: { backgroundColor: colors.navy, borderTopLeftRadius: 4 },
  bubbleError: { backgroundColor: '#FDECEA', borderColor: colors.danger },
  bubbleText: { fontSize: 14, color: colors.ink, lineHeight: 22, textAlign: 'right' },
  bubbleTextMe: { color: colors.white },
  placesBox: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.line, gap: 8 },
  placesTitle: { fontSize: 12, fontWeight: '800', color: colors.tealDark, textAlign: 'right' },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 10,
    gap: 8,
  },
  placeTextBox: { flex: 1 },
  placeName: { fontSize: 14, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  placeArea: { fontSize: 12, color: colors.muted, textAlign: 'right', marginTop: 2 },
  placeBadges: { flexDirection: 'row', gap: 6 },
  placeBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.tealDark,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.teal,
    borderRadius: 12,
    paddingVertical: 10,
    marginTop: 10,
  },
  actionButtonText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  typing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  typingText: { fontSize: 12, fontWeight: '800', color: colors.muted },
  promptsBox: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.line, paddingVertical: 8, gap: 6 },
  promptsRow: { paddingHorizontal: 12, gap: 8 },
  promptChip: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  promptText: { fontSize: 12, fontWeight: '800', color: colors.ink },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  locateButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.muted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locateButtonOn: { backgroundColor: colors.teal },
  input: {
    flex: 1,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: colors.ink,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: { opacity: 0.4 },
});
