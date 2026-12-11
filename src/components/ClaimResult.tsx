// Shared claim-result card — same wording as the website's scan page
// and OfferScannerModal. Every message comes from the API; nothing here
// invents a discount, a tier or a visit number.

import { StyleSheet, Text, View } from 'react-native';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { colors } from '@/lib/theme';
import { formatNextClaimArabic } from '@/lib/site';
import type { ClaimOutcome } from '@/lib/offers';

export default function ClaimResultCard({ outcome }: { outcome: Extract<ClaimOutcome, { ok: true }> }) {
  const { claim } = outcome;
  return (
    <View style={styles.card}>
      <FontAwesome5
        name={outcome.already_claimed_today || outcome.already_claimed ? 'check-circle' : 'gift'}
        size={36}
        color={colors.teal}
        solid
      />
      {outcome.already_claimed_today ? (
        <Text style={styles.title}>خدت العرض ده قبل كده النهارده</Text>
      ) : (
        <Text style={styles.title}>مبروك! خصم {claim.discount}%{claim.free_hour ? ' + ساعة مجانية' : ''}</Text>
      )}
      {claim.tier_label ? <Text style={styles.tier}>{claim.tier_label}</Text> : null}
      {outcome.already_claimed_today ? (
        <Text style={styles.line}>
          خصمك النهارده كان {claim.discount}%{claim.free_hour ? ' + ساعة مجانية' : ''} — {claim.tier_label}
        </Text>
      ) : null}
      {outcome.already_claimed_today && outcome.next_claim_at ? (
        <Text style={styles.line}>
          تقدر تستخدم العرض تاني {formatNextClaimArabic(outcome.next_claim_at)}
        </Text>
      ) : null}
      {outcome.already_claimed && !outcome.already_claimed_today ? (
        <Text style={styles.line}>اتسجلت من شوية — دي نفس زيارتك، متسجلتش مرتين.</Text>
      ) : null}
      {claim.visit_number ? (
        <Text style={styles.line}>دي زيارتك رقم {claim.visit_number} للعرض ده.</Text>
      ) : null}
      {claim.customer_name ? (
        <Text style={styles.line}>اتسجلت باسم حسابك: {claim.customer_name} — التاجر بيشوف الاسم والإيميل.</Text>
      ) : null}
      {claim.photo_tier ? (
        <Text style={styles.photoTier}>
          عايز خصم {claim.photo_tier.discount}%{claim.photo_tier.free_hour ? ' + ساعة مجانية' : ''}؟ اكتب
          كومنت عن المحل في صفحة المحل.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.teal,
    borderRadius: 16,
    padding: 18,
    alignItems: 'center',
    gap: 8,
  },
  title: { fontSize: 19, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  tier: { fontSize: 14, fontWeight: '700', color: colors.muted, textAlign: 'center' },
  line: { fontSize: 14, color: colors.ink, textAlign: 'center', lineHeight: 22 },
  photoTier: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.navyDeep,
    textAlign: 'center',
    lineHeight: 22,
    backgroundColor: colors.gold + '33',
    borderRadius: 10,
    padding: 10,
  },
});
