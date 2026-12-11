// Merchant claims for one offer — the website's
// /partners/offers/[id]/claims page as a screen
// (GET /api/partners/offers/[id]/claims — src/lib/partners.ts).
//
// The offer must be assigned to THIS merchant (the server checks
// merchant_offers from the sealed session) — otherwise 403. Each
// claim shows name + email (no phone, no device id).

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { router, useLocalSearchParams } from 'expo-router';
import { colors } from '@/lib/theme';
import { fetchMerchantOfferClaims, type PartnerOfferClaims } from '@/lib/partners';

function firstParam(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export default function PartnerClaimsScreen() {
  const { offerId } = useLocalSearchParams<{ offerId: string }>();
  const id = firstParam(offerId);
  const [data, setData] = useState<PartnerOfferClaims | null>(null);
  // The missing-id case is derived state, not an effect update.
  const [loading, setLoading] = useState(!!id);
  const [error, setError] = useState<string | null>(id ? null : 'معرّف العرض مطلوب.');

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    fetchMerchantOfferClaims(id).then((r) => {
      if (cancelled) return;
      if (r.ok) setData(r.data);
      else setError(r.message);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <FontAwesome5 name="arrow-right" size={15} color={colors.navy} solid />
        <Text style={styles.backText}>رجوع للوحة التحكم</Text>
      </Pressable>

      {loading ? (
        <ActivityIndicator size="large" color={colors.gold} style={styles.loader} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : data ? (
        <>
          <Text style={styles.title}>{data.offer.title_ar}</Text>
          <Text style={styles.subtitle}>
            {data.offer.merchant_name} · خصم {data.offer.discount_percent}% ·{' '}
            {data.offer.is_active ? 'نشط' : 'موقوف'} · إجمالي المطالبات: {data.total}
          </Text>
          {data.byTier.length > 0 ? (
            <View style={styles.tiersBox}>
              {data.byTier.map((t) => (
                <Text key={t.tier_index} style={styles.tierRow}>
                  شريحة {t.tier_index + 1}
                  {data.offer.tiers[t.tier_index]?.label
                    ? ` (${data.offer.tiers[t.tier_index].label})`
                    : ''}
                  : {t.count}
                </Text>
              ))}
            </View>
          ) : null}
          {data.claims.length === 0 ? (
            <Text style={styles.empty}>لسه مفيش مطالبات على العرض ده.</Text>
          ) : (
            data.claims.map((c, i) => (
              <View key={`${c.claimed_at}-${i}`} style={styles.card}>
                <Text style={styles.claimName}>{c.customer_name}</Text>
                {c.email ? <Text style={styles.claimMeta}>{c.email}</Text> : null}
                <Text style={styles.claimMeta}>
                  زيارة رقم {c.visit_number} · شريحة {c.tier_index + 1} · خصم {c.discount_applied}%
                  {c.free_hour ? ' + ساعة مجانية' : ''}
                </Text>
                <Text style={styles.claimMeta}>
                  {c.claimed_at ? new Date(c.claimed_at).toLocaleString('ar-EG', { timeZone: 'Africa/Cairo' }) : ''}
                </Text>
              </View>
            ))
          )}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, gap: 10 },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 4 },
  backText: { fontSize: 14, fontWeight: '800', color: colors.navy },
  loader: { marginVertical: 24 },
  error: { color: colors.danger, fontSize: 14, textAlign: 'center', lineHeight: 22 },
  empty: { color: colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  title: { fontSize: 20, fontWeight: '900', color: colors.ink, textAlign: 'right' },
  subtitle: { fontSize: 14, color: colors.muted, lineHeight: 22, textAlign: 'right' },
  tiersBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  tierRow: { fontSize: 13, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
    gap: 4,
  },
  claimName: { fontSize: 15, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  claimMeta: { fontSize: 13, color: colors.muted, textAlign: 'right', lineHeight: 19 },
});
