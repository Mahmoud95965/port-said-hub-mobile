import { Tabs } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { colors } from '@/lib/theme';
import { AppHeader } from '@/components/AppHeader';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.navyDeep,
        tabBarInactiveTintColor: colors.muted,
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
          tabBarIcon: ({ color, size, focused }) => (
            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
              <FontAwesome5 name="home" size={size} color={color} solid />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="explore"
        options={{
          title: 'استكشف',
          headerTitle: () => <AppHeader title="استكشف بورسعيد" />,
          tabBarIcon: ({ color, size, focused }) => (
            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
              <FontAwesome5 name="compass" size={size} color={color} solid />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="offers"
        options={{
          title: 'العروض',
          headerTitle: () => <AppHeader title="العروض والخصومات" />,
          tabBarIcon: ({ color, size, focused }) => (
            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
              <FontAwesome5 name="percent" size={size} color={color} solid />
            </View>
          ),
        }}
      />
      {/* Assistant is a floating button on Home now, not a tab — href: null
          keeps the route (and its header) while hiding it from the bar. */}
      <Tabs.Screen
        name="assistant"
        options={{
          title: 'المساعد',
          headerTitle: () => <AppHeader title="مساعد بورسعيد الذكي" />,
          tabBarIcon: ({ color, size, focused }) => (
            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
              <FontAwesome5 name="robot" size={size} color={color} solid />
            </View>
          ),
          href: null,
        }}
      />
      <Tabs.Screen
        name="transport"
        options={{
          title: 'المواصلات',
          headerTitle: () => <AppHeader title="المواصلات" />,
          tabBarIcon: ({ color, size, focused }) => (
            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
              <FontAwesome5 name="bus" size={size} color={color} solid />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: 'حسابي',
          headerTitle: () => <AppHeader title="حسابي" />,
          tabBarIcon: ({ color, size, focused }) => (
            <View style={[styles.iconWrap, focused && styles.iconWrapActive]}>
              <FontAwesome5 name="user" size={size} color={color} solid />
            </View>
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
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  iconWrapActive: { backgroundColor: colors.goldSoft },
});
