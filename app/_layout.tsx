import { useEffect } from 'react';
import { I18nManager } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import {
  useFonts,
  Tajawal_400Regular,
  Tajawal_500Medium,
  Tajawal_700Bold,
  Tajawal_800ExtraBold,
} from '@expo-google-fonts/tajawal';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_700Bold,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import { colors, fonts } from '@/lib/theme';
import { AppHeader } from '@/components/AppHeader';
import { AuthProvider } from '@/lib/auth';

// Arabic-first RTL for the whole app (same as the website's RTL layout).
// Must run before the first render; takes effect after the next reload.
if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  // Redesign v2: Tajawal (Arabic UI) + Inter (Latin/digits) + IBM Plex
  // Sans Arabic (display headings). The splash stays visible until the
  // fonts are ready (or have failed, so a font error can never leave the
  // app stuck on the splash screen).
  const [fontsLoaded, fontError] = useFonts({
    Tajawal_400Regular,
    Tajawal_500Medium,
    Tajawal_700Bold,
    Tajawal_800ExtraBold,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <AuthProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.navyDeep },
          headerTintColor: colors.white,
          headerTitleStyle: { fontFamily: fonts.extraBold, fontWeight: '800' },
          contentStyle: { backgroundColor: colors.paper },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="assistant"
          options={{
            title: 'مساعد بورسعيد الذكي',
            headerTitle: () => <AppHeader title="مساعد بورسعيد الذكي" />,
            headerBackTitle: 'رجوع',
          }}
        />
        <Stack.Screen
          name="auth/callback"
          options={{
            title: 'تسجيل الدخول بـ Google',
            headerTitle: () => <AppHeader title="تسجيل الدخول بـ Google" />,
            headerBackTitle: 'رجوع',
          }}
        />
        <Stack.Screen
          name="place/[id]"
          options={{
            title: 'تفاصيل المكان',
            headerTitle: () => <AppHeader title="تفاصيل المكان" />,
            headerBackTitle: 'رجوع',
          }}
        />
        <Stack.Screen
          name="offer/[id]"
          options={{
            title: 'تفاصيل العرض',
            headerTitle: () => <AppHeader title="تفاصيل العرض" />,
            headerBackTitle: 'رجوع',
          }}
        />
        <Stack.Screen
          name="scan"
          options={{
            title: 'مسح QR',
            headerTitle: () => <AppHeader title="مسح QR" />,
            headerBackTitle: 'رجوع',
          }}
        />
        <Stack.Screen
          name="map"
          options={{
            title: 'الخريطة',
            headerTitle: () => <AppHeader title="الخريطة" />,
            headerBackTitle: 'رجوع',
          }}
        />
        <Stack.Screen
          name="transport"
          options={{
            title: 'المواصلات',
            headerTitle: () => <AppHeader title="المواصلات" />,
            headerBackTitle: 'رجوع',
          }}
        />
        <Stack.Screen
          name="feedback"
          options={{
            title: 'شكاوى واقتراحات',
            headerTitle: () => <AppHeader title="شكاوى واقتراحات" />,
            headerBackTitle: 'رجوع',
          }}
        />
        <Stack.Screen
          name="admin"
          options={{
            title: 'لوحة تحكم المسؤول',
            headerTitle: () => <AppHeader title="لوحة تحكم المسؤول" />,
            headerBackTitle: 'رجوع',
          }}
        />
        <Stack.Screen
          name="partners"
          options={{
            title: 'بوابة التجار',
            headerTitle: () => <AppHeader title="بوابة التجار" />,
            headerBackTitle: 'رجوع',
          }}
        />
        <Stack.Screen
          name="partner-claims"
          options={{
            title: 'مطالبات العرض',
            headerTitle: () => <AppHeader title="مطالبات العرض" />,
            headerBackTitle: 'رجوع',
          }}
        />
      </Stack>
    </AuthProvider>
  );
}
