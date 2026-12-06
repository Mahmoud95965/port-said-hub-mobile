import { useEffect } from 'react';
import { I18nManager } from 'react-native';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { colors } from '@/lib/theme';
import { AuthProvider } from '@/lib/auth';

// Arabic-first RTL for the whole app (same as the website's RTL layout).
// Must run before the first render; takes effect after the next reload.
if (!I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <AuthProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.navyDeep },
          headerTintColor: colors.white,
          headerTitleStyle: { fontWeight: '800' },
          contentStyle: { backgroundColor: colors.paper },
        }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="place/[id]"
          options={{ title: 'تفاصيل المكان', headerBackTitle: 'رجوع' }}
        />
        <Stack.Screen
          name="offer/[id]"
          options={{ title: 'تفاصيل العرض', headerBackTitle: 'رجوع' }}
        />
        <Stack.Screen
          name="scan"
          options={{ title: 'مسح QR', headerBackTitle: 'رجوع' }}
        />
        <Stack.Screen
          name="map"
          options={{ title: 'الخريطة', headerBackTitle: 'رجوع' }}
        />
      </Stack>
    </AuthProvider>
  );
}
