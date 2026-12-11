// Offer detail — redesign (redesign-v2). Behaviour preserved from main
// @ efa3ca7: fetchOfferById + place lookup, claim via claimOffer
// (POST /api/offers/claim, signed-in account required), sign-in gate,
// claim states (idle / claiming / done / error). The claim-result card
// below renders inline with the EXACT wording and fields of
// components/ClaimResult (same API messages, nothing invented) — the
// shared ClaimResult component is not part of the redesign-v2 component
// contract, so it is not imported here.
//
// Validity: the Offer type carries no expiry/validity field and the API
// returns live offers only, so an offer opened here is active by
// construction — shown as "عرض نشط". No validity date is shown because
// none exists in the data; none is invented.

import { useCallback, useEffect, useState } from 'react';
import type { JSX } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import {
  BadgeCheck,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Gift,
  MapPin,
  Percent,
} from 'lucide-react-native';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import { formatCooldownArabic, formatNextClaimArabic } from '@/lib/site';
import { claimOffer, fetchOfferById, type ClaimOutcome, type Offer } from '@/lib/offers';
import { fetchPlaceById } from '@/lib/places';
import type { Place } from '@/lib/types';
import { useAuth } from '@/lib/auth';
import { LoadingState } from '@/components/LoadingState';
import { ErrorState } from '@/components/ErrorState';

type ClaimState = 'idle' | 'claiming' | 'done' | 'error';

const CLAIM_STEPS: string[] = [
  'سجّل دخولك بنفس حسابك على موقع بورسعيد هب',
  'امسح QR في المحل',
  'استمتع بالخصم — الزيارات بتتحسب تلقائياً',
];

export default function OfferDetailScreen(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [claimState, setClaimState] = useState<ClaimState>('idle');
  const [claimOutcome, setClaimOutcome] = useState<Extract<ClaimOutcome, { ok: true }> | null>(null);
  const [claimError, setClaimError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchOfferById(id)
      .then((data: Offer | null) => {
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
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'تعذر تحميل العرض'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleClaim = useCallback(async (): Promise<void> => {
    if (!offer) return;
    setClaimState('claiming');
    setClaimError(null);
    setClaimOutcome(null);
    const outcome: ClaimOutcome = await claimOffer(offer.id);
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
        <LoadingState />
      </View>
    );
  }
  if (error || !offer) {
    return (
      <View style={styles.center}>
        <ErrorState title="تعذّر تحميل العرض" subtitle={error ?? 'العرض غير موجود'} onRetry={() => router.back()} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient
        colors={[colors.primary, colors.primaryDeep]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}>
        <View style={styles.heroTopRow}>
          <View style={styles.discountBadge}>
            <Percent size={13} color={colors.primaryDeep} />
            <Text style={styles.discountText}>خصم {offer.discount_percent}%</Text>
          </View>
          <View style={styles.statusPill}>
            <BadgeCheck size={13} color={colors.success} />
            <Text style={styles.statusText}>عرض نشط</Text>
          </View>
        </View>
        <Text style={styles.merchant}>{offer.merchant_name}</Text>
        <Text style={styles.title}>{offer.title_ar}</Text>
        {offer.description_ar ? <Text style={styles.description}>{offer.description_ar}</Text> : null}
        {offer.claim_cooldown_hours > 0 ? (
          <View style={styles.cooldownRow}>
            <Clock size={13} color="rgba(255,255,255,0.85)" />
            <Text style={styles.cooldown}>
              قاعدة المطالبة: {formatCooldownArabic(offer.claim_cooldown_hours)}
            </Text>
          </View>
        ) : null}
      </LinearGradient>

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
          <MapPin size={16} color={colors.primary} />
          <View style={styles.placeText}>
            <Text style={styles.placeName}>{place.name}</Text>
            <Text style={styles.placeArea}>{place.area} — دوس لعرض تفاصيل المكان</Text>
          </View>
          <ChevronLeft size={14} color={colors.textSecondary} />
        </Pressable>
      ) : null}

      <View style={styles.stepsCard}>
        <Text style={styles.sectionTitle}>إزاي تطالب بالعرض؟</Text>
        {CLAIM_STEPS.map((step, i) => (
          <View key={step} style={styles.stepRow}>
            <Text style={styles.stepNum}>{i + 1}</Text>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}
      </View>

      {claimState === 'done' && claimOutcome ? (
        <ClaimResultInline outcome={claimOutcome} />
      ) : null}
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
            <ActivityIndicator color={colors.surface} />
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
        المطالبة من حسابك — الاسم بيتاخد من حسابك تلقائي، والتاجر بيشوف الاسم والإيميل.
      </Text>
    </ScrollView>
  );
}

/**
 * Inline copy of components/ClaimResult — same wording as the website's
 * scan page and OfferScannerModal. Every message comes from the API;
 * nothing here invents a discount, a tier or a visit number.
 */
function ClaimResultInline({
  outcome,
}: {
  outcome: Extract<ClaimOutcome, { ok: true }>;
}): JSX.Element {
  const { claim } = outcome;
  return (
    <View style={styles.resultCard}>
      {outcome.already_claimed_today || outcome.already_claimed ? (
        <CheckCircle2 size={36} color={colors.primary} />
      ) : (
        <Gift size={36} color={colors.primary} />
      )}
      {outcome.already_claimed_today ? (
        <Text style={styles.resultTitle}>خدت العرض ده قبل كده النهارده</Text>
      ) : (
        <Text style={styles.resultTitle}>
          مبروك! خصم {claim.discount}%{claim.free_hour ? ' + ساعة مجانية' : ''}
        </Text>
      )}
      {claim.tier_label ? <Text style={styles.resultTier}>{claim.tier_label}</Text> : null}
      {outcome.already_claimed_today ? (
        <Text style={styles.resultLine}>
          خصمك النهارده كان {claim.discount}%{claim.free_hour ? ' + ساعة مجانية' : ''} — {claim.tier_label}
        </Text>
      ) : null}
      {outcome.already_claimed_today && outcome.next_claim_at ? (
        <Text style={styles.resultLine}>
          تقدر تستخدم العرض تاني {formatNextClaimArabic(outcome.next_claim_at)}
        </Text>
      ) : null}
      {outcome.already_claimed && !outcome.already_claimed_today ? (
        <Text style={styles.resultLine}>اتسجلت من شوية — دي نفس زيارتك، متسجلتش مرتين.</Text>
      ) : null}
      {claim.visit_number ? (
        <Text style={styles.resultLine}>دي زيارتك رقم {claim.visit_number} للعرض ده.</Text>
      ) : null}
      {claim.customer_name ? (
        <Text style={styles.resultLine}>
          اتسجلت باسم حسابك: {claim.customer_name} — التاجر بيشوف الاسم والإيميل.
        </Text>
      ) : null}
      {claim.photo_tier ? (
        <Text style={styles.resultPhotoTier}>
          عايز خصم {claim.photo_tier.discount}%{claim.photo_tier.free_hour ? ' + ساعة مجانية' : ''}؟ اكتب
          كومنت عن المحل في صفحة المحل.
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.xl, gap: 14 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: spacing.lg },
  hero: { borderRadius: radii.lg, padding: spacing.lg },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  discountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  discountText: { color: colors.primaryDeep, fontSize: 13, fontFamily: fonts.bold },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  statusText: { color: colors.success, fontSize: 12, fontFamily: fonts.bold },
  merchant: { fontSize: 15, fontFamily: fonts.bold, color: 'rgba(255,255,255,0.85)', marginTop: spacing.md, textAlign: 'right' },
  title: { fontSize: 22, fontFamily: fonts.extraBold, color: colors.surface, textAlign: 'right', lineHeight: 30, marginTop: spacing.xs },
  description: { fontSize: 15, fontFamily: fonts.regular, color: 'rgba(255,255,255,0.92)', lineHeight: 24, textAlign: 'right', marginTop: spacing.sm },
  cooldownRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  cooldown: { fontSize: 13, fontFamily: fonts.bold, color: 'rgba(255,255,255,0.85)' },
  section: { gap: 10 },
  sectionTitle: { fontSize: 17, fontFamily: fonts.extraBold, color: colors.text, textAlign: 'right' },
  tier: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: 14,
  },
  tierTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  tierNum: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierNumText: { fontSize: 14, fontFamily: fonts.bold, color: colors.surface },
  tierDiscount: { flex: 1, fontSize: 17, fontFamily: fonts.extraBold, color: colors.primary },
  tierIndex: { fontSize: 13, fontFamily: fonts.bold, color: colors.textSecondary },
  tierLabel: { fontSize: 14, fontFamily: fonts.regular, color: colors.text, lineHeight: 22, marginTop: 8, textAlign: 'right' },
  tierNote: { fontSize: 13, fontFamily: fonts.regular, color: colors.primaryDeep, marginTop: 6, textAlign: 'right' },
  placeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: 14,
  },
  placeText: { flex: 1 },
  placeName: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  placeArea: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 2, textAlign: 'right' },
  stepsCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: 10,
  },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#DBEAFE',
    color: colors.primaryDeep,
    fontSize: 13,
    fontFamily: fonts.bold,
    textAlign: 'center',
    lineHeight: 24,
  },
  stepText: { flex: 1, fontSize: 14, fontFamily: fonts.regular, color: colors.text, textAlign: 'right', lineHeight: 20 },
  resultCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: radii.lg,
    padding: spacing.lg,
    alignItems: 'center',
    gap: 8,
  },
  resultTitle: { fontSize: 19, fontFamily: fonts.extraBold, color: colors.text, textAlign: 'center' },
  resultTier: { fontSize: 14, fontFamily: fonts.bold, color: colors.textSecondary, textAlign: 'center' },
  resultLine: { fontSize: 14, fontFamily: fonts.regular, color: colors.text, textAlign: 'center', lineHeight: 22 },
  resultPhotoTier: {
    fontSize: 14,
    fontFamily: fonts.bold,
    color: colors.primaryDeep,
    textAlign: 'center',
    lineHeight: 22,
    backgroundColor: '#DBEAFE',
    borderRadius: 10,
    padding: 10,
  },
  errorBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: radii.md,
    padding: 14,
  },
  error: { color: colors.danger, fontSize: 15, fontFamily: fonts.regular, textAlign: 'center' },
  claimButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.6 },
  claimButtonText: { color: colors.surface, fontSize: 16, fontFamily: fonts.bold },
  hint: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
