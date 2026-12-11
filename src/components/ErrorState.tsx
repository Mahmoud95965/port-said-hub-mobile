// Error state: alert icon, title, optional subtitle, and a retry button
// rendered only when `onRetry` is provided.

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RefreshCw } from 'lucide-react-native';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import { LucideIcon } from './lucideIcon';

interface Props {
  title: string;
  subtitle?: string;
  onRetry?: () => void;
}

export function ErrorState({ title, subtitle, onRetry }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.iconCircle}>
        <LucideIcon name="CircleAlert" size={32} color={colors.danger} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {onRetry ? (
        <Pressable
          onPress={onRetry}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          accessibilityRole="button">
          <RefreshCw size={18} color={colors.white} />
          <Text style={styles.buttonText}>حاول تاني</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xxl },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft,
    marginBottom: spacing.lg,
  },
  title: { fontSize: 17, fontFamily: fonts.bold, color: colors.text, textAlign: 'center' },
  subtitle: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.sm,
    lineHeight: 21,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
    marginTop: spacing.xl,
  },
  buttonText: { fontSize: 15, fontFamily: fonts.bold, color: colors.white },
  pressed: { opacity: 0.8 },
});
