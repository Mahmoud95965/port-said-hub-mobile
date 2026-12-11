import { Tabs } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { StyleSheet } from 'react-native';
import { colors } from '@/lib/theme';
import { AppHeader } from '@/components/AppHeader';

// Round-4: tab icons are BARE — no wrapper View. The old padded
// iconWrap (~45x35) overflowed React Navigation's fixed 31x28 icon
// container and the glyphs rendered as clipped fragments on Android.
// The active pill now comes from the navigator's own
// tabBarActiveBackgroundColor option. The assistant is NOT a tab here
// anymore: it lives as a Stack screen (app/assistant.tsx) opened by
// the floating button on Home — as a hidden tab (href: null)
// expo-router 58 made its route unreachable.

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.navyDeep,
        tabBarInactiveTintColor: colors.muted,
        tabBarActiveBackgroundColor: colors.goldSoft,
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.tabLabel,
        headerStyle: { backgroundColor: colors.navyDeep },
        headerTintColor: colors.white,
        headerTitleStyle: { fontWeight: '800' },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'الرئيسية',
          headerTitle: () => <AppHeader title="بورسعيد هب" />,
          tabBarIcon: ({ color }) => (
            <FontAwesome5 name="home" size={22} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'استكشف',
          headerTitle: () => <AppHeader title="استكشف بورسعيد" />,
          tabBarIcon: ({ color }) => (
            <FontAwesome5 name="compass" size={22} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="offers"
        options={{
          title: 'العروض',
          headerTitle: () => <AppHeader title="العروض والخصومات" />,
          tabBarIcon: ({ color }) => (
            <FontAwesome5 name="percent" size={22} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="transport"
        options={{
          title: 'المواصلات',
          headerTitle: () => <AppHeader title="المواصلات" />,
          tabBarIcon: ({ color }) => (
            <FontAwesome5 name="bus" size={22} color={color} solid />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'حسابي',
          headerTitle: () => <AppHeader title="حسابي" />,
          tabBarIcon: ({ color }) => (
            <FontAwesome5 name="user" size={22} color={color} solid />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    height: 64,
    backgroundColor: colors.surface,
    borderTopColor: colors.line,
    paddingTop: 6,
    paddingBottom: 8,
  },
  tabLabel: { fontSize: 11, fontWeight: '800' },
});
