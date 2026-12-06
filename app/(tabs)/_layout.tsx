import { Tabs } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { colors } from '@/lib/theme';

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
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="home" size={size} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'استكشف',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="compass" size={size} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="offers"
        options={{
          title: 'العروض',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="percent" size={size} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="assistant"
        options={{
          title: 'المساعد',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="robot" size={size} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="transport"
        options={{
          title: 'المواصلات',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="bus" size={size} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'حسابي',
          tabBarIcon: ({ color, size }) => (
            <FontAwesome5 name="user" size={size} color={color} solid />
          ),
        }}
      />
    </Tabs>
  );
}
