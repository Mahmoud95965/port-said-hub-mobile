// Offer detail — tiers, place link and the same claim as the website's
// scan page (POST /api/offers/claim, signed-in account required).

import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { colors, shadows } from '@/lib/theme';
import { formatCooldownArabic } from '@/lib/site';
import { claimOffer, fetchOfferById, type ClaimOutcome, type Offer } from '@/lib/offers';
import { fetchPlaceById } from '@/lib/places';
import type { Place } from '@/lib/types';
import { useAuth } from '@/lib/auth';
import ClaimResultCard from '@/components/ClaimResult';

type ClaimState = 'idle' | 'claiming' | 'done' | 'error';

export default function OfferDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [claimState, setClaimState] = useState<ClaimState>('idle');
  const [claimOutcome, setClaimOutcome] = useState<Extract<ClaimOutcome, { ok: true }> | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchOfferById(id)
      .then((data) => {
        setOffer(data);
        if (!data) {
          setError('العرض غير موجود');
          return;
        }
        if (data.place_id) {
          fetchPlaceById(data.place_id)
            .then(setPlace)
            .catch(() => {});
        }
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'تعذر تحميل العرض'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleClaim = useCallback(async () => {
    if (!offer) return;
    setClaimState('claiming');
    setClaimError(null);
    setClaimOutcome(null);
    const outcome = await claimOffer(offer.id);
    if (outcome.ok) {
      setClaimOutcome(outcome);
      setClaimState('done');
    } else {
      setClaimError(outcome.message);
      setClaimState('error');
      if (outcome.needsSignIn) {
        // Session expired or missing — the Account tab will re-check it.
      }
    }
  }, [offer]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }
  if (error || !offer) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error ?? 'العرض غير موجود'}</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.badgeRow}>
        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>خصم {offer.discount_percent}%</Text>
        </View>
        <Text style={styles.merchant}>{offer.merchant_name}</Text>
      </View>
      <Text style={styles.title}>{offer.title_ar}</Text>
      {offer.description_ar ? <Text style={styles.description}>{offer.description_ar}</Text> : null}
      {offer.claim_cooldown_hours > 0 ? (
        <Text style={styles.cooldown}>قاعدة المطالبة: {formatCooldownArabic(offer.claim_cooldown_hours)}</Text>
      ) : null}

      {offer.tiers.length > 0 ? (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>شرائح الزيارات</Text>
          {offer.tiers.map((tier, i) => (
            <View key={`${tier.label}-${i}`} style={styles.tier}>
              <View style={styles.tierTop}>
                <View style={styles.tierNum}>
                  <Text style={styles.tierNumText}>{i + 1}</Text>
                </View>
                <Text style={styles.tierDiscount}>
                  {tier.discount}%{tier.free_hour ? ' + ساعة مجانية' : ''}
                </Text>
                <Text style={styles.tierIndex}>الشريحة {i + 1}</Text>
              </View>
              <Text style={styles.tierLabel}>{tier.label}</Text>
              {tier.requires_photo ? (
                <Text style={styles.tierNote}>
                  الشريحة دي بتتاخد بكتابة كومنت عن المحل في صفحة المحل، مش بالمسح.
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      {place ? (
        <Pressable style={styles.placeCard} onPress={() => router.push(`/place/${place.id}`)}>
          <FontAwesome5 name="map-marker-alt" size={16} color={colors.teal} solid />
          <View style={styles.placeText}>
            <Text style={styles.placeName}>{place.name}</Text>
            <Text style={styles.placeArea}>{place.area} — دوس لعرض تفاصيل المكان</Text>
          </View>
        </Pressable>
      ) : null}

      {claimState === 'done' && claimOutcome ? <ClaimResultCard outcome={claimOutcome} /> : null}
      {claimState === 'error' && claimError ? (
        <View style={styles.errorBox}>
          <Text style={styles.error}>{claimError}</Text>
        </View>
      ) : null}

      {user ? (
        <Pressable
          style={[styles.claimButton, claimState === 'claiming' && styles.buttonDisabled]}
          onPress={() => void handleClaim()}
          disabled={claimState === 'claiming'}>
          {claimState === 'claiming' ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.claimButtonText}>احصل على العرض</Text>
          )}
        </Pressable>
      ) : (
        <Pressable style={styles.claimButton} onPress={() => router.push('/(tabs)/account')}>
          <Text style={styles.claimButtonText}>سجّل دخولك الأول عشان تحصل على العرض</Text>
        </Pressable>
      )}
      <Text style={styles.hint}>
        المطالبة من حسابك — الاسم بيتاخد من حسابك تلقائي، والتاجر بيشوف الاسم بس.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, gap: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
  error: { color: colors.danger, fontSize: 15, textAlign: 'center' },
  badgeRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  discountBadge: { backgroundColor: colors.gold, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  discountText: { color: colors.navyDeep, fontSize: 13, fontWeight: '900' },
  merchant: { fontSize: 15, fontWeight: '800', color: colors.navy },
  title: { fontSize: 22, fontWeight: '900', color: colors.ink, textAlign: 'right' },
  description: { fontSize: 15, color: colors.ink, lineHeight: 24, textAlign: 'right' },
  cooldown: { fontSize: 14, fontWeight: '700', color: colors.teal, textAlign: 'right' },
  section: { gap: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '900', color: colors.ink, textAlign: 'right' },
  tier: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 14,
    ...shadows.card,
  },
  tierTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tierNum: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierNumText: { fontSize: 14, fontWeight: '900', color: colors.navyDeep },
  tierDiscount: { flex: 1, fontSize: 17, fontWeight: '900', color: colors.teal },
  tierIndex: { fontSize: 13, fontWeight: '700', color: colors.muted },
  tierLabel: { fontSize: 14, color: colors.ink, lineHeight: 22, marginTop: 8, textAlign: 'right' },
  tierNote: { fontSize: 13, color: colors.navyDeep, marginTop: 6, textAlign: 'right' },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 14,
    ...shadows.card,
  },
  placeText: { flex: 1 },
  placeName: { fontSize: 15, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  placeArea: { fontSize: 13, color: colors.muted, marginTop: 2, textAlign: 'right' },
  errorBox: {
    backgroundColor: colors.danger + '1A',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 14,
    padding: 14,
  },
  claimButton: {
    backgroundColor: colors.navy,
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
    ...shadows.raised,
  },
  buttonDisabled: { opacity: 0.6 },
  claimButtonText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  hint: { fontSize: 13, color: colors.muted, textAlign: 'center', lineHeight: 20 },
});
