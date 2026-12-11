// Gradient category tile for the redesigned Home grid.
// Colour/gradient placeholders only — no photos, per the redesign brief.
// `icon` is a lucide icon key (see ./lucideIcon.tsx); unknown keys fall
// back to Sparkles. `wide` spans the full row (feature tile).

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, fonts, radii, shadows, spacing } from '@/lib/theme';
import { LucideIcon } from './lucideIcon';

interface Props {
  label: string;
  count?: number;
  /** Lucide icon key, e.g. "UtensilsCrossed" or "Palmtree". */
  icon: string;
  color: string;
  color2?: string;
  onPress: () => void;
  /** Full-width feature tile (biggest real category). */
  wide?: boolean;
}

export function CategoryCard({ label, count, icon, color, color2, onPress, wide }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.tile, wide ? styles.tileWide : styles.tileHalf, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={label}>
      <LinearGradient
        colors={[color, color2 ?? color]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={wide ? styles.gradientWide : styles.gradient}>
        <LucideIcon name={icon} size={28} color={colors.white} />
        <Text style={wide ? styles.labelWide : styles.label} numberOfLines={2}>
          {label}
        </Text>
        {count != null ? (
          <View style={styles.countPill}>
            <Text style={styles.countPillText}>{count} مكان</Text>
          </View>
        ) : null}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
    ...shadows.card,
  },
  tileHalf: { width: '48%' },
  tileWide: { width: '100%', ...shadows.raised },
  pressed: { transform: [{ scale: 0.97 }] },
  gradient: {
    flex: 1,
    minHeight: 116,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.sm,
    gap: spacing.sm,
  },
  gradientWide: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.xl,
  },
  label: {
    fontSize: 15,
    fontFamily: fonts.bold,
    color: colors.white,
    textAlign: 'center',
  },
  labelWide: { flex: 1, fontSize: 18, fontFamily: fonts.extraBold, color: colors.white },
  countPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  countPillText: { fontSize: 12, fontFamily: fonts.bold, color: colors.white },
});
