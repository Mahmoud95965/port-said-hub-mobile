// White offer card for the redesigned Home / Offers screens.
//
// Uses the real `Offer` type from src/lib/offers.ts — merchant_name,
// title_ar, discount_percent, tiers. The Offer record has NO expiry or
// validity field in the live API, so expiry is NEVER invented here:
// `expired` and `validText` are optional caller-provided overrides only
// (a caller that knows an end date passes it; otherwise the card simply
// shows no validity line and no expired state).

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ChevronLeft, Clock3 } from 'lucide-react-native';
import { colors, fonts, radii, shadows, spacing } from '@/lib/theme';
import type { Offer } from '@/lib/offers';

interface Props {
  offer: Offer;
  /** Business display name; falls back to offer.merchant_name. */
  placeName?: string;
  onPress?: () => void;
  /** Caller-known expired state only — never derived from invented dates. */
  expired?: boolean;
  /** Caller-known validity text, e.g. "ساري حتى 31 ديسمبر". */
  validText?: string | null;
}

export function OfferCard({ offer, placeName, onPress, expired, validText }: Props) {
  const maxTierDiscount =
    offer.tiers.length > 0 ? Math.max(...offer.tiers.map((t) => t.discount)) : 0;
  const bestDiscount = Math.max(offer.discount_percent, maxTierDiscount);
  const hasTiers = offer.tiers.length > 0;
  const isExpired = expired === true;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, isExpired && styles.cardExpired, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={offer.title_ar}>
      <View style={styles.topRow}>
        <View style={styles.texts}>
          <Text style={[styles.business, isExpired && styles.mutedText]} numberOfLines={1}>
            {placeName ?? offer.merchant_name}
          </Text>
          <Text style={[styles.title, isExpired && styles.mutedText]} numberOfLines={2}>
            {offer.title_ar}
          </Text>
        </View>
        {isExpired ? (
          <View style={styles.expiredBadge}>
            <Text style={styles.expiredBadgeText}>منتهي</Text>
          </View>
        ) : bestDiscount > 0 ? (
          <View style={styles.discountBadge}>
            <Text style={styles.discountBadgeText}>{hasTiers ? `حتى ${bestDiscount}%` : `${bestDiscount}%`}</Text>
          </View>
        ) : null}
      </View>
      {validText ? (
        <View style={styles.validityRow}>
          <Clock3 size={14} color={colors.textSecondary} />
          <Text style={styles.validityText} numberOfLines={1}>
            {validText}
          </Text>
        </View>
      ) : null}
      {onPress ? (
        <View style={styles.ctaRow}>
          <Text style={[styles.cta, isExpired && styles.mutedText]}>عرض التفاصيل</Text>
          <ChevronLeft size={18} color={isExpired ? colors.textSecondary : colors.primary} />
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
    ...shadows.card,
  },
  cardExpired: { opacity: 0.6, backgroundColor: colors.surface2 },
  pressed: { transform: [{ scale: 0.98 }] },
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  texts: { flex: 1 },
  business: { fontSize: 13, fontFamily: fonts.medium, color: colors.textSecondary },
  title: { fontSize: 16, fontFamily: fonts.bold, color: colors.text, marginTop: 2 },
  mutedText: { color: colors.textSecondary },
  discountBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  discountBadgeText: { fontSize: 14, fontFamily: fonts.extraBold, color: colors.white },
  expiredBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.danger,
  },
  expiredBadgeText: { fontSize: 13, fontFamily: fonts.bold, color: colors.danger },
  validityRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginTop: spacing.sm },
  validityText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary },
  ctaRow: { flexDirection: 'row', alignItems: 'center', gap: 2, marginTop: spacing.sm },
  cta: { fontSize: 14, fontFamily: fonts.bold, color: colors.primary },
});
