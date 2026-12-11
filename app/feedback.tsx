// Feedback — the website's FeedbackView as a screen
// (POST /api/feedback, src/lib/feedback.ts).
//
// Submit-only: the website exposes no endpoint to list the user's
// own feedback (only the POST route exists), so the app does not
// show a list — it sends the message with the signed-in account and
// shows the server's own confirmation. Sign-in is required.

import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { router } from 'expo-router';
import { colors } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import { submitFeedback, type FeedbackKind } from '@/lib/feedback';

export default function FeedbackScreen() {
  const { user, loading } = useAuth();
  const [kind, setKind] = useState<FeedbackKind>('suggestion');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ text: string; ok: boolean } | null>(null);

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
        <FontAwesome5 name="comment-dots" size={44} color={colors.navy} />
        <Text style={styles.gateTitle}>شكاوى واقتراحات</Text>
        <Text style={styles.gateText}>سجّل الدخول الأول عشان تبعت ملاحظتك باسم حسابك.</Text>
        <Pressable style={styles.gateButton} onPress={() => router.push('/(tabs)/account')}>
          <Text style={styles.gateButtonText}>تسجيل الدخول</Text>
        </Pressable>
      </View>
    );
  }

  const handleSubmit = async () => {
    if (message.trim().length < 5) {
      setStatus({ text: 'اكتب رسالة من 5 حروف على الأقل.', ok: false });
      return;
    }
    setSubmitting(true);
    setStatus(null);
    const result = await submitFeedback(kind, message);
    setSubmitting(false);
    if (result.ok) {
      setMessage('');
      setStatus({
        text:
          kind === 'complaint'
            ? 'وصلتنا شكوتك، هنراجعها بأسرع وقت ونحلها 🙏'
            : 'شكرًا على اقتراحك الرائع 💡 وصلنا وهندرسه فوراً!',
        ok: true,
      });
    } else {
      setStatus({ text: result.message ?? 'تعذّر الإرسال، حاول مجدداً.', ok: false });
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <FontAwesome5 name="arrow-right" size={15} color={colors.navy} solid />
        <Text style={styles.backText}>رجوع</Text>
      </Pressable>

      <Text style={styles.title}>شكاوى واقتراحات</Text>
      <Text style={styles.subtitle}>
        رأيك بيطوّر Port Said Hub. قولنا إيه اللي مضايقك أو حابب نضيفه وفريقنا بيقرأ كل رسالة.
      </Text>

      <View style={styles.kindSwitch}>
        <Pressable
          style={[styles.kindButton, kind === 'suggestion' && styles.kindButtonActive]}
          onPress={() => setKind('suggestion')}>
          <FontAwesome5 name="lightbulb" size={15} color={kind === 'suggestion' ? colors.white : colors.muted} solid />
          <Text style={[styles.kindText, kind === 'suggestion' && styles.kindTextActive]}>اقتراح فكرة</Text>
        </Pressable>
        <Pressable
          style={[styles.kindButton, kind === 'complaint' && styles.kindButtonActive]}
          onPress={() => setKind('complaint')}>
          <FontAwesome5 name="exclamation-triangle" size={15} color={kind === 'complaint' ? colors.white : colors.muted} solid />
          <Text style={[styles.kindText, kind === 'complaint' && styles.kindTextActive]}>شكوى أو مشكلة</Text>
        </Pressable>
      </View>

      <Text style={styles.label}>رسالتك بالتفصيل</Text>
      <TextInput
        style={styles.messageInput}
        value={message}
        onChangeText={setMessage}
        multiline
        numberOfLines={6}
        maxLength={1000}
        textAlign="right"
        textAlignVertical="top"
        placeholder="اكتب هنا بالتفصيل كل ما تريد إخبارنا به وسنتابع معك..."
        placeholderTextColor={colors.muted}
      />
      <View style={styles.counterRow}>
        <Text style={styles.counter}>{message.length} / 1000</Text>
        <Text style={styles.counter}>الحد الأدنى 5 حروف</Text>
      </View>

      {status ? (
        <View style={[styles.statusBox, status.ok ? styles.statusOk : styles.statusBad]}>
          <Text style={[styles.statusText, status.ok ? styles.statusTextOk : styles.statusTextBad]}>
            {status.text}
          </Text>
        </View>
      ) : null}

      <Pressable
        style={[styles.submitButton, submitting && styles.buttonDisabled]}
        onPress={() => void handleSubmit()}
        disabled={submitting}>
        {submitting ? (
          <ActivityIndicator color={colors.white} />
        ) : (
          <>
            <FontAwesome5 name="paper-plane" size={15} color={colors.white} solid />
            <Text style={styles.submitText}>إرسال الرسالة</Text>
          </>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, gap: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, padding: 24, gap: 12 },
  gateTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  gateText: { fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 22 },
  gateButton: { backgroundColor: colors.teal, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 28, marginTop: 6 },
  gateButtonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 4 },
  backText: { fontSize: 14, fontWeight: '800', color: colors.navy },
  title: { fontSize: 22, fontWeight: '900', color: colors.ink, textAlign: 'right' },
  subtitle: { fontSize: 14, color: colors.muted, lineHeight: 22, textAlign: 'right' },
  kindSwitch: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 4,
    gap: 4,
    marginTop: 6,
  },
  kindButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 10,
    paddingVertical: 12,
  },
  kindButtonActive: { backgroundColor: colors.navy },
  kindText: { fontSize: 14, fontWeight: '800', color: colors.muted },
  kindTextActive: { color: colors.white },
  label: { fontSize: 14, fontWeight: '800', color: colors.ink, textAlign: 'right', marginTop: 6 },
  messageInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink,
    minHeight: 140,
  },
  counterRow: { flexDirection: 'row', justifyContent: 'space-between' },
  counter: { fontSize: 12, color: colors.muted },
  statusBox: { borderRadius: 12, padding: 12, borderWidth: 1 },
  statusOk: { backgroundColor: '#E6F7F4', borderColor: colors.teal },
  statusBad: { backgroundColor: '#FDECEA', borderColor: colors.danger },
  statusText: { fontSize: 14, textAlign: 'center', lineHeight: 22 },
  statusTextOk: { color: colors.tealDark },
  statusTextBad: { color: colors.danger },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.teal,
    borderRadius: 14,
    paddingVertical: 15,
    marginTop: 6,
  },
  buttonDisabled: { opacity: 0.6 },
  submitText: { color: colors.white, fontSize: 16, fontWeight: '800' },
});
