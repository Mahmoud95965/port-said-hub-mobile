import { Tabs } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { colors } from '@/lib/theme';
import { AppHeader } from '@/components/AppHeader';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        headerStyle: { backgroundColor: colors.navyDeep },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '800' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'الرئيسية',
          headerTitle: () => <AppHeader title="بورسعيد هب" />,
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="home" size={size} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'استكشف',
          headerTitle: () => <AppHeader title="استكشف بورسعيد" />,
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="compass" size={size} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="offers"
        options={{
          title: 'العروض',
          headerTitle: () => <AppHeader title="العروض والخصومات" />,
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="percent" size={size} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="assistant"
        options={{
          title: 'المساعد',
          headerTitle: () => <AppHeader title="مساعد بورسعيد الذكي" />,
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="robot" size={size} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="transport"
        options={{
          title: 'المواصلات',
          headerTitle: () => <AppHeader title="المواصلات" />,
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="bus" size={size} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'حسابي',
          headerTitle: () => <AppHeader title="حسابي" />,
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="user" size={size} color={color} solid />
          ),
        }}
      />
    </Tabs>
  );
}
