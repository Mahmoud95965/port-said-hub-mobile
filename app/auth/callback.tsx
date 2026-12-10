// OAuth return for Google sign-in — catches the `portsaidhub://auth/callback`
// deep link.
//
// Without this route, Expo Router had nowhere to send the return link and
// showed +not-found ("غير موجود") while the sign-in never completed: the
// PKCE code stayed in the URL and openAuthSessionAsync resolved without
// one. This route reads the code from the link and completes the sign-in
// through the same shared helper signInWithGoogle uses, so the code is
// exchanged at most once (see completeGoogleSignIn in src/lib/auth).

import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { colors } from '@/lib/theme';
import { useAuth } from '@/lib/auth';

export default function GoogleCallbackScreen() {
  const { completeGoogleSignIn } = useAuth();
  const { code: codeParam, error: errorParam } = useLocalSearchParams<{
    code?: string | string[];
    error?: string | string[];
  }>();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Runs once per mount — the deep link opens this route a single time.
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current) return;
    const code = Array.isArray(codeParam) ? codeParam[0] : codeParam;
    const error = Array.isArray(errorParam) ? errorParam[0] : errorParam;
    // Don't arm the guard until a `code` or `error` is actually present:
    // arming it on a mount with empty params would lock the effect out and
    // swallow a code that arrives a render later.
    if (!code && !error) return;
    startedRef.current = true;
    (async () => {
      if (Platform.OS === 'web') {
        setErrorMessage(
          'تسجيل الدخول بـ Google متاح من تطبيق الموبايل — جرّبه من التطبيق مش من المتصفح.',
        );
        return;
      }
      if (error) {
        setErrorMessage('تم إلغاء تسجيل الدخول بـ Google أو تعذّر إكماله.');
        return;
      }
      if (!code) {
        setErrorMessage('تعذّر إكمال تسجيل الدخول بـ Google — جرّب تاني.');
        return;
      }
      const result = await completeGoogleSignIn(code);
      if (result.ok) {
        router.replace('/');
        return;
      }
      if (result.needsRegistration) {
        // The Account screen pre-fills the register form from
        // pendingGoogleRegistration (set by the shared completion).
        router.replace('/(tabs)/account');
        return;
      }
      setErrorMessage(result.message ?? 'تعذّر تسجيل الدخول بـ Google.');
    })();
  }, [codeParam, errorParam, completeGoogleSignIn]);

  if (errorMessage) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>تعذّر تسجيل الدخول</Text>
        <Text style={styles.message}>{errorMessage}</Text>
        <Pressable style={styles.button} onPress={() => router.replace('/(tabs)/account')}>
          <Text style={styles.buttonText}>الرجوع إلى حسابي</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.gold} />
      <Text style={styles.message}>جارٍ إكمال تسجيل الدخول...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 20,
    backgroundColor: colors.paper,
  },
  title: { fontSize: 20, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  message: { fontSize: 15, color: colors.muted, textAlign: 'center', lineHeight: 24 },
  button: {
    backgroundColor: colors.navy,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 24,
    marginTop: 6,
  },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
});
