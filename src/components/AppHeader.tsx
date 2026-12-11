// Shared app header — two modes, one component.
//
// LEGACY MODE (`title`): the adopted Port Said Hub logo mark + screen
// title, used as the native header title on every tab and stack screen
// (app/_layout.tsx and app/(tabs)/_layout.tsx). The logo artwork is the
// adopted logo's emblem, cropped only — NOT recolored or altered — shown
// with rounded corners as a badge on the dark navy header. Kept exactly
// as before so untouched screens keep working.
//
// HOME MODE (no `title`): the redesigned in-content header for the Home
// screen — brand row with a small logo mark + "بورسعيد هب", greeting /
// location line, avatar circle, and a bell that is ONLY rendered when
// `onNotificationPress` is provided (no dead bell).

import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Bell } from 'lucide-react-native';
import { colors, fonts, spacing } from '@/lib/theme';
import { LOGO_MARK_URI } from '@/lib/logoImage';

interface Props {
  /** Legacy stack/tab header mode: screen title next to the logo. */
  title?: string;
  /** Home mode: greeting line, e.g. "مساء الخير". */
  greeting?: string;
  /** Home mode: location line under the brand, e.g. "بورسعيد، مصر". */
  locationLabel?: string;
  /** Home mode: label for the avatar circle (first letter is shown). */
  avatarLabel?: string;
  /** Home mode: avatar tap handler. */
  onAvatarPress?: () => void;
  /** Home mode: when provided, a bell button is rendered. */
  onNotificationPress?: () => void;
}

export function AppHeader({
  title,
  greeting,
  locationLabel,
  avatarLabel,
  onAvatarPress,
  onNotificationPress,
}: Props) {
  // ---- Legacy native-header mode (dark navy background) ----
  if (title !== undefined) {
    return (
      <View style={styles.legacyRow}>
        <Image source={{ uri: LOGO_MARK_URI }} style={styles.legacyLogo} accessibilityLabel="Port Said Hub" />
        <Text style={styles.legacyTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>
    );
  }

  // ---- Redesigned Home header mode (light background) ----
  const initial = (avatarLabel ?? '').trim().charAt(0) || '؟';
  const avatar = (
    <View style={styles.avatar} accessibilityLabel={avatarLabel ?? 'حسابي'}>
      <Text style={styles.avatarText}>{initial}</Text>
    </View>
  );

  return (
    <View style={styles.homeRow}>
      <View style={styles.brand}>
        <Image source={{ uri: LOGO_MARK_URI }} style={styles.homeLogo} accessibilityLabel="Port Said Hub" />
        <View style={styles.brandText}>
          <Text style={styles.brandName} numberOfLines={1}>
            بورسعيد هب
          </Text>
          {greeting ? (
            <Text style={styles.greeting} numberOfLines={1}>
              {greeting}
            </Text>
          ) : locationLabel ? (
            <Text style={styles.greeting} numberOfLines={1}>
              {locationLabel}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.actions}>
        {onNotificationPress ? (
          <Pressable
            onPress={onNotificationPress}
            hitSlop={8}
            style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="الإشعارات">
            <Bell size={22} color={colors.text} />
          </Pressable>
        ) : null}
        {onAvatarPress ? (
          <Pressable
            onPress={onAvatarPress}
            hitSlop={8}
            style={({ pressed }) => [styles.avatarButton, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="حسابي">
            {avatar}
          </Pressable>
        ) : (
          avatar
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Legacy mode
  legacyRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legacyLogo: { width: 36, height: 36, borderRadius: 9 },
  legacyTitle: { fontSize: 17, fontFamily: fonts.extraBold, color: colors.white },
  // Home mode
  homeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  brand: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  homeLogo: { width: 44, height: 44, borderRadius: 12 },
  brandText: { flex: 1 },
  brandName: { fontSize: 20, fontFamily: fonts.extraBold, color: colors.text },
  greeting: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 2 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  avatarButton: { width: 44, height: 44, borderRadius: 22 },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  avatarText: { fontSize: 18, fontFamily: fonts.bold, color: colors.white },
  pressed: { opacity: 0.7 },
});
