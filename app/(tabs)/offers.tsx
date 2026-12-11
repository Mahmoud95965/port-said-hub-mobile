// Offers — redesign (redesign-v2). Behaviour preserved from main @ efa3ca7:
// live offers only, from GET /api/offers via fetchOffers (the list needs no
// sign-in; claiming does). Scan button opens /scan, featured = first live
// offer, tiers listed verbatim, claim button opens the offer detail.
// No offer data is invented: discount, tiers, merchant and cooldown all
// come from the API response.
//
// Expiry honesty: the Offer type carries NO expiry/validity field and the
// API returns live offers only, so every offer in this list is active by
// construction. isOfferExpired() below honours `ends_at` / `is_active` IF
// the backend ever returns them — it never invents a date.

import { useCallback, useEffect, useMemo, useState } from 'react';
import type { JSX } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Clock, QrCode, Search } from 'lucide-react-native';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import { formatCooldownArabic } from '@/lib/site';
import { fetchOffers, type Offer } from '@/lib/offers';
import { useAuth } from '@/lib/auth';
import { OfferCard } from '@/components/OfferCard';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';
import { SectionHeader } from '@/components/SectionHeader';

const STEPS: string[] = [
  'سجّل دخولك بنفس حسابك على موقع بورسعيد هب',
  'امسح QR في المحل',
  'استمتع بالخصم — الزيارات بتتحسب تلقائياً',
];

type OfferFilter = 'all' | 'active' | 'expired';

/** Defensive only: honours real validity fields if the API ever sends
 *  them. With the current API shape this always returns false — expired
 *  offers simply never reach this list. */
type OfferWithValidity = Offer & { ends_at?: string | null; is_active?: boolean | null };

function isOfferExpired(offer: Offer): boolean {
  const o: OfferWithValidity = offer;
  if (o.is_active === false) return true;
  if (typeof o.ends_at === 'string' && o.ends_at) {
    const end: number = Date.parse(o.ends_at);
    if (!Number.isNaN(end) && end < Date.now()) return true;
  }
  return false;
}

const FILTERS: { value: OfferFilter; label: string }[] = [
  { value: 'all', label: 'الكل' },
  { value: 'active', label: 'نشطة' },
  { value: 'expired', label: 'منتهية' },
];

export default function OffersScreen(): JSX.Element {
  const router = useRouter();
  const { user } = useAuth();
  // null = not loaded yet; loading is derived at render time so the
  // initial fetch can run from an effect without a synchronous setState
  // in it (react-hooks/set-state-in-effect).
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState<string>('');
  const [filter, setFilter] = useState<OfferFilter>('all');

  // All setState calls happen in promise continuations (after the first
  // await) — never synchronously, so an effect may call this.
  const load = useCallback(async (): Promise<void> => {
    try {
      const data: Offer[] = await fetchOffers();
      setOffers(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تحميل العروض');
    }
  }, []);

  const handleRefresh = useCallback((): void => {
    setRefreshing(true);
    void load().finally(() => setRefreshing(false));
  }, [load]);

  // Initial load: promise continuations only (stage-1 pattern) — the
  // effect never calls setState synchronously.
  useEffect(() => {
    let cancelled = false;
    fetchOffers()
      .then((data: Offer[]) => {
        if (!cancelled) {
          setOffers(data);
          setError(null);
        }
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'تعذر تحميل العروض');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const featured: Offer | null =
    offers && offers.length > 0 ? (offers.find((o: Offer) => !isOfferExpired(o)) ?? null) : null;
  // Headline discount = the best tier (honest "up to": the exact tier
  // discounts are listed right below). Falls back to the offer's own
  // discount when it has no tiers.
  const featuredMax: number =
    featured && featured.tiers.length > 0
      ? Math.max(...featured.tiers.map((t) => t.discount))
      : (featured?.discount_percent ?? 0);

  const visibleOffers: Offer[] = useMemo(() => {
    if (!offers) return [];
    const q: string = query.trim();
    return offers.filter((o: Offer) => {
      const expired: boolean = isOfferExpired(o);
      if (filter === 'active' && expired) return false;
      if (filter === 'expired' && !expired) return false;
      if (!q) return true;
      const haystack: string = `${o.merchant_name} ${o.title_ar} ${o.description_ar ?? ''}`;
      return haystack.includes(q);
    });
  }, [offers, query, filter]);

  const showFeatured: boolean = query.trim() === '' && filter !== 'expired' && featured !== null;
  const rest: Offer[] = showFeatured
    ? visibleOffers.filter((o: Offer) => o.id !== featured!.id)
    : visibleOffers;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <Text style={styles.title}>العروض والخصومات</Text>
      <Text style={styles.subtitle}>عروض حقيقية من محلات بورسعيد — المطالبة من حسابك.</Text>

      <Pressable style={styles.scanButton} onPress={() => router.push('/scan')}>
        <QrCode size={20} color={colors.surface} />
        <Text style={styles.scanButtonText}>مسح QR من المحل</Text>
      </Pressable>

      {!user ? (
        <Pressable style={styles.signInHint} onPress={() => router.push('/(tabs)/account')}>
          <Text style={styles.signInHintText}>
            سجّل دخولك عشان تطالب بالعروض — بنفس حسابك على موقع بورسعيد هب.
          </Text>
        </Pressable>
      ) : null}

      <View style={styles.searchWrap}>
        <Search size={16} color={colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="دوّر على عرض أو محل..."
          placeholderTextColor={colors.textSecondary}
          textAlign="right"
          returnKeyType="search"
        />
      </View>

      <View style={styles.filtersRow}>
        {FILTERS.map((f) => (
          <Pressable
            key={f.value}
            style={[styles.filterChip, filter === f.value && styles.filterChipActive]}
            onPress={() => setFilter(f.value)}>
            <Text style={[styles.filterText, filter === f.value && styles.filterTextActive]}>
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {offers === null && error === null ? (
        <LoadingState />
      ) : error ? (
        <ErrorState title="حصل خطأ" subtitle={error} onRetry={() => void load()} />
      ) : offers === null || offers.length === 0 ? (
        <EmptyState
          icon="Percent"
          title="مفيش عروض نشطة دلوقتي"
          subtitle="تابعنا، العروض الجديدة بتنزل هنا."
        />
      ) : visibleOffers.length === 0 ? (
        <EmptyState
          icon="Percent"
          title={filter === 'expired' ? 'مفيش عروض منتهية معروضة' : 'مفيش عروض مطابقة'}
          subtitle={
            filter === 'expired'
              ? 'العروض المنتهية بتتشال من القايمة تلقائياً — اللي شايفه هنا عروض نشطة بس.'
              : 'جرّب كلمة بحث تانية أو غيّر الفلتر.'
          }
        />
      ) : (
        <>
          {showFeatured && featured ? (
            <View style={styles.featured}>
              <LinearGradient
                colors={[colors.primary, colors.primaryDeep]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.featuredHeader}>
                <View style={styles.featuredBadge}>
                  <Text style={styles.featuredBadgeText}>عرض مميز</Text>
                </View>
                <Text style={styles.featuredMerchant}>{featured.merchant_name}</Text>
                <Text style={styles.featuredTitle}>{featured.title_ar}</Text>
                <Text style={styles.featuredBig}>حتى {featuredMax}%</Text>
                {featured.claim_cooldown_hours > 0 ? (
                  <View style={styles.featuredCooldownRow}>
                    <Clock size={13} color="rgba(255,255,255,0.85)" />
                    <Text style={styles.featuredCooldown}>
                      {formatCooldownArabic(featured.claim_cooldown_hours)} بين كل مطالبة والتانية
                    </Text>
                  </View>
                ) : null}
              </LinearGradient>
              <View style={styles.featuredBody}>
                {featured.tiers.length > 0 ? (
                  featured.tiers.map((tier, i) => (
                    <View key={`${tier.label}-${i}`} style={styles.tierRow}>
                      <Text style={styles.tierNum}>{i + 1}</Text>
                      {/* No numberOfLines — the full tier text wraps
                          instead of truncating with "..." (tier 3 was cut). */}
                      <Text style={styles.tierText}>
                        {tier.label} — خصم {tier.discount}%
                        {tier.free_hour ? ' + ساعة مجانية' : ''}
                        {tier.requires_photo ? ' · يحتاج تأكيد من التاجر' : ''}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.tierText}>عرض مباشر — خصم {featured.discount_percent}%</Text>
                )}
                <Pressable
                  style={styles.claimButton}
                  onPress={() => router.push(`/offer/${featured.id}`)}>
                  <Text style={styles.claimText}>اطالب بالعرض</Text>
                </Pressable>
              </View>
            </View>
          ) : null}

          <View style={styles.stepsCard}>
            <Text style={styles.stepsTitle}>إزاي تطالب بالعرض؟</Text>
            {STEPS.map((step, i) => (
              <View key={step} style={styles.stepRow}>
                <Text style={styles.stepNum}>{i + 1}</Text>
                <Text style={styles.stepText}>{step}</Text>
              </View>
            ))}
          </View>

          {rest.length > 0 ? (
            <>
              <SectionHeader title="كل العروض" count={rest.length} />
              <View style={styles.list}>
                {rest.map((o: Offer) =>
                  isOfferExpired(o) ? (
                    <View key={o.id} style={styles.expiredWrap}>
                      <View style={styles.expiredBadge}>
                        <Text style={styles.expiredBadgeText}>منتهي</Text>
                      </View>
                      <View style={styles.expiredCard}>
                        <OfferCard offer={o} onPress={() => router.push(`/offer/${o.id}`)} />
                      </View>
                    </View>
                  ) : (
                    <OfferCard
                      key={o.id}
                      offer={o}
                      onPress={() => router.push(`/offer/${o.id}`)}
                    />
                  ),
                )}
              </View>
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  title: {
    fontSize: 24,
    fontFamily: fonts.extraBold,
    color: colors.text,
    textAlign: 'right',
  },
  subtitle: {
    fontSize: 14,
    fontFamily: fonts.regular,
    color: colors.textSecondary,
    lineHeight: 22,
    textAlign: 'right',
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 15,
    marginBottom: spacing.md,
  },
  scanButtonText: { color: colors.surface, fontSize: 16, fontFamily: fonts.bold },
  signInHint: {
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: colors.accent,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  signInHintText: {
    color: colors.primaryDeep,
    fontSize: 13,
    fontFamily: fonts.bold,
    textAlign: 'center',
    lineHeight: 20,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 15, fontFamily: fonts.regular, color: colors.text },
  filtersRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: 14, fontFamily: fonts.bold, color: colors.text },
  filterTextActive: { color: colors.surface },
  list: { gap: spacing.md },
  expiredWrap: { position: 'relative' },
  expiredCard: { opacity: 0.55 },
  expiredBadge: {
    position: 'absolute',
    top: 10,
    start: 10,
    zIndex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.textSecondary,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  expiredBadgeText: { fontSize: 12, fontFamily: fonts.bold, color: colors.surface },
  featured: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    overflow: 'hidden',
    marginBottom: spacing.md,
  },
  featuredHeader: { padding: spacing.lg },
  featuredBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  featuredBadgeText: { fontSize: 12, fontFamily: fonts.bold, color: colors.primaryDeep },
  featuredMerchant: {
    fontSize: 15,
    fontFamily: fonts.bold,
    color: 'rgba(255,255,255,0.85)',
    marginTop: spacing.md,
    textAlign: 'right',
  },
  featuredTitle: {
    fontSize: 20,
    fontFamily: fonts.extraBold,
    color: colors.surface,
    marginTop: spacing.xs,
    textAlign: 'right',
    lineHeight: 28,
  },
  featuredBig: {
    fontSize: 44,
    fontFamily: fonts.extraBold,
    color: colors.surface,
    marginTop: spacing.sm,
    textAlign: 'right',
  },
  featuredCooldownRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.xs },
  featuredCooldown: { fontSize: 12, fontFamily: fonts.regular, color: 'rgba(255,255,255,0.85)' },
  featuredBody: { padding: spacing.lg, gap: 10 },
  tierRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  tierNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primary,
    color: colors.surface,
    fontSize: 13,
    fontFamily: fonts.bold,
    textAlign: 'center',
    lineHeight: 24,
  },
  tierText: { flex: 1, fontSize: 14, fontFamily: fonts.regular, color: colors.text, lineHeight: 22, textAlign: 'right' },
  claimButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  claimText: { color: colors.surface, fontSize: 16, fontFamily: fonts.bold },
  stepsCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: 10,
    marginBottom: spacing.md,
  },
  stepsTitle: { fontSize: 16, fontFamily: fonts.extraBold, color: colors.text, textAlign: 'right', marginBottom: 2 },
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
});
