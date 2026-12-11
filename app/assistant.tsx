// AI assistant — redesign (redesign-v2). UI ONLY: the chat chrome was
// restyled to the new system (white chat, primary user bubbles, primary
// send button). Behaviour preserved verbatim from main @ efa3ca7:
// POST /api/assistant via askAssistant (src/lib/assistant.ts) with the
// ps_session cookie, sign-in gate, ?ask= deep-link auto-send, GPS
// location for "nearest" questions, suggested places as cards (tap to
// open the place), the server's map action as an explicit button, quick
// prompts from PRIMARY_PROMPTS / SECONDARY_PROMPTS (no invented prompts),
// typing state, reset.
//
// Structured data: the API returns reply (text) + suggestedPlaces +
// mapAction + userDistrict — there is NO itinerary structure in the
// response, so nothing itinerary-shaped is rendered; the structured
// suggested-place cards are the structured rendering.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { JSX } from 'react';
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
import { router, useLocalSearchParams } from 'expo-router';
import * as Location from 'expo-location';
import {
  Bot,
  LocateFixed,
  MapPin,
  RotateCcw,
  Send,
} from 'lucide-react-native';
import { colors, fonts, radii } from '@/lib/theme';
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

export default function AssistantScreen(): JSX.Element {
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
  // Ref typed on the one FlatList method this screen uses, so it stays
  // valid without depending on FlatList's generic component type.
  const listRef = useRef<FlatList<ChatMessage> | null>(null);

  const scrollToEnd = (): void => {
    listRef.current?.scrollToEnd({ animated: true });
  };

  // useCallback so the ?ask auto-send effect below doesn't re-run
  // on every render (its deps include handleSend).
  const handleSend = useCallback(
    async (rawText?: string): Promise<void> => {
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

  const handleReset = (): void => {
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

  const handleGetLocation = (): void => {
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
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <View style={styles.gateIcon}>
          <Bot size={44} color={colors.primary} />
        </View>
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

  const renderMessage = ({ item }: { item: ChatMessage }): JSX.Element => {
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
              <MapPin size={14} color={colors.surface} />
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
          <View style={styles.headerIcon}>
            <Bot size={18} color={colors.surface} />
          </View>
          <View>
            <Text style={styles.headerTitle}>مساعد بورسعيد الذكي</Text>
            <Text style={styles.headerSubtitle}>بيجاوب من أماكن ومواصلات حقيقية</Text>
          </View>
        </View>
        <Pressable style={styles.resetButton} onPress={handleReset}>
          <RotateCcw size={14} color={colors.textSecondary} />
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
        keyExtractor={(m: ChatMessage) => m.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.listContent}
        onContentSizeChange={scrollToEnd}
        ListFooterComponent={
          sending ? (
            <View style={styles.typing}>
              <ActivityIndicator size="small" color={colors.primary} />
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
            <ActivityIndicator size="small" color={colors.surface} />
          ) : (
            <LocateFixed size={15} color={colors.surface} />
          )}
        </Pressable>
        <TextInput
          style={styles.input}
          value={input}
          onChangeText={setInput}
          placeholder="اسأل عن أي مكان أو مطعم في بورسعيد..."
          placeholderTextColor={colors.textSecondary}
          textAlign="right"
          returnKeyType="send"
          onSubmitEditing={() => void handleSend()}
        />
        <Pressable
          style={[styles.sendButton, (!input.trim() || sending) && styles.buttonDisabled]}
          onPress={() => void handleSend()}
          disabled={!input.trim() || sending}>
          <Send size={15} color={colors.surface} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: 24, gap: 12 },
  gateIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  gateTitle: { fontSize: 20, fontFamily: fonts.extraBold, color: colors.text, textAlign: 'center' },
  gateText: { fontSize: 14, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
  gateButton: { backgroundColor: colors.primary, borderRadius: radii.md, paddingVertical: 13, paddingHorizontal: 28, marginTop: 6 },
  gateButtonText: { color: colors.surface, fontSize: 15, fontFamily: fonts.bold },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerTitleBox: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  headerIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { fontSize: 16, fontFamily: fonts.extraBold, color: colors.text },
  headerSubtitle: { fontSize: 11, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 1 },
  resetButton: { flexDirection: 'row', alignItems: 'center', gap: 6, padding: 6 },
  resetText: { fontSize: 13, fontFamily: fonts.bold, color: colors.textSecondary },
  locationNoteBox: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  locationNote: { fontSize: 12, fontFamily: fonts.bold, color: colors.primaryDeep, textAlign: 'center' },
  listContent: { padding: 14, gap: 10 },
  msgRow: { flexDirection: 'row' },
  msgRowBot: { justifyContent: 'flex-start' },
  msgRowMe: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '86%', borderRadius: radii.lg, padding: 12 },
  bubbleBot: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderTopRightRadius: 4 },
  bubbleMe: { backgroundColor: colors.primary, borderTopLeftRadius: 4 },
  bubbleError: { backgroundColor: '#FEF2F2', borderColor: colors.danger },
  bubbleText: { fontSize: 14, fontFamily: fonts.regular, color: colors.text, lineHeight: 22, textAlign: 'right' },
  bubbleTextMe: { color: colors.surface },
  placesBox: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderTopColor: colors.border, gap: 8 },
  placesTitle: { fontSize: 12, fontFamily: fonts.bold, color: colors.primaryDeep, textAlign: 'right' },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: 10,
    gap: 8,
  },
  placeTextBox: { flex: 1 },
  placeName: { fontSize: 14, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  placeArea: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'right', marginTop: 2 },
  placeBadges: { flexDirection: 'row', gap: 6 },
  placeBadge: {
    fontSize: 11,
    fontFamily: fonts.bold,
    color: colors.primaryDeep,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 10,
    marginTop: 10,
  },
  actionButtonText: { color: colors.surface, fontSize: 13, fontFamily: fonts.bold },
  typing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  typingText: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
  promptsBox: { backgroundColor: colors.surface, borderTopWidth: 1, borderTopColor: colors.border, paddingVertical: 8, gap: 6 },
  promptsRow: { paddingHorizontal: 12, gap: 8 },
  promptChip: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  promptText: { fontSize: 12, fontFamily: fonts.bold, color: colors.text },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  locateButton: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locateButtonOn: { backgroundColor: colors.primary },
  input: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.text,
  },
  sendButton: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: { opacity: 0.4 },
});
