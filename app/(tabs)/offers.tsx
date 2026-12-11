// Live offers — same public endpoint the website's OffersView uses
// (GET /api/offers). The list itself needs no sign-in; claiming an
// offer does (the claim endpoint requires the signed-in account).

import { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { SkeletonBlock } from '@/components/Skeleton';
import { colors, radius, shadows } from '@/lib/theme';
import { formatCooldownArabic } from '@/lib/site';
import { fetchOffers, type Offer } from '@/lib/offers';
import { useAuth } from '@/lib/auth';

const STEPS = [
  'سجّل دخولك بنفس حسابك على موقع بورسعيد هب',
  'امسح QR في المحل',
  'استمتع بالخصم — الزيارات بتتحسب تلقائياً',
];

export default function OffersScreen() {
  const router = useRouter();
  const { user } = useAuth();
  // null = not loaded yet; loading is derived at render time so the
  // initial fetch can run from an effect without a synchronous setState
  // in it (react-hooks/set-state-in-effect).
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // All setState calls happen in promise continuations (after the first
  // await) — never synchronously, so an effect may call this.
  const load = useCallback(async () => {
    try {
      const data = await fetchOffers();
      setOffers(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تحميل العروض');
    }
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void load().finally(() => setRefreshing(false));
  }, [load]);

  // Initial load: promise continuations only (stage-1 pattern) — the
  // effect never calls setState synchronously.
  useEffect(() => {
    let cancelled = false;
    fetchOffers()
      .then((data) => {
        if (!cancelled) {
          setOffers(data);
          setError(null);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'تعذر تحميل العروض');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const renderOffer = ({ item }: { item: Offer }) => (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      onPress={() => router.push(`/offer/${item.id}`)}>
      <View style={styles.cardTop}>
        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>خصم {item.discount_percent}%</Text>
        </View>
        <View style={styles.merchantBox}>
          <FontAwesome5 name="store" size={13} color={colors.navy} solid />
          <Text style={styles.merchant}>{item.merchant_name}</Text>
        </View>
      </View>
      <Text style={styles.title}>{item.title_ar}</Text>
      {item.description_ar ? (
        <Text style={styles.description} numberOfLines={2}>
          {item.description_ar}
        </Text>
      ) : null}
      <View style={styles.meta}>
        <Text style={styles.metaText}>
          {item.tiers.length > 0 ? `${item.tiers.length} شرائح زيارات` : 'عرض مباشر'}
        </Text>
        {item.claim_cooldown_hours > 0 ? (
          <Text style={styles.metaText}> · {formatCooldownArabic(item.claim_cooldown_hours)}</Text>
        ) : null}
      </View>
    </Pressable>
  );

  const featured = offers && offers.length > 0 ? offers[0] : null;
  const rest = offers && offers.length > 1 ? offers.slice(1) : [];
  // Headline discount = the best tier (honest "up to": the exact tier
  // discounts are listed right below). Falls back to the offer's own
  // discount when it has no tiers.
  const featuredMax =
    featured && featured.tiers.length > 0
      ? Math.max(...featured.tiers.map((t) => t.discount))
      : (featured?.discount_percent ?? 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}>
      <Pressable style={styles.scanButton} onPress={() => router.push('/scan')}>
        <FontAwesome5 name="qrcode" size={18} color={colors.white} solid />
        <Text style={styles.scanButtonText}>مسح QR من المحل</Text>
      </Pressable>

      {!user ? (
        <Pressable style={styles.signInHint} onPress={() => router.push('/(tabs)/account')}>
          <Text style={styles.signInHintText}>
            سجّل دخولك عشان تطالب بالعروض — بنفس حسابك على موقع بورسعيد هب.
          </Text>
        </Pressable>
      ) : null}

      {offers === null && error === null ? (
        <View style={styles.loadingBox}>
          <SkeletonBlock style={styles.loadingHero} />
          <SkeletonBlock style={styles.loadingLine} />
          <SkeletonBlock style={[styles.loadingLine, styles.loadingLineShort]} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={() => void load()}>
            <Text style={styles.retryText}>إعادة المحاولة</Text>
          </Pressable>
        </View>
      ) : offers === null || offers.length === 0 ? (
        <View style={styles.center}>
          <FontAwesome5 name="percent" size={40} color={colors.gold} solid />
          <Text style={styles.empty}>مفيش عروض نشطة دلوقتي — تابعنا، العروض الجديدة بتنزل هنا.</Text>
        </View>
      ) : (
        <>
          {featured ? (
            <View style={styles.featured}>
              <LinearGradient
                colors={[colors.gold, colors.navyDeep]}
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
                  <Text style={styles.featuredCooldown}>
                    {formatCooldownArabic(featured.claim_cooldown_hours)} بين كل مطالبة والتانية
                  </Text>
                ) : null}
              </LinearGradient>
              <View style={styles.featuredBody}>
                {featured.tiers.length > 0 ? (
                  featured.tiers.map((tier, i) => (
                    <View key={`${tier.label}-${i}`} style={styles.tierRow}>
                      <Text style={styles.tierNum}>{i + 1}</Text>
                      {/* Round-3: no numberOfLines — the full tier text wraps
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
            <View style={styles.list}>
              {rest.map((o) => (
                <View key={o.id}>{renderOffer({ item: o })}</View>
              ))}
            </View>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, paddingBottom: 32 },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.navy,
    borderRadius: radius.thumb,
    paddingVertical: 15,
    marginBottom: 12,
    ...shadows.raised,
  },
  scanButtonText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  signInHint: {
    backgroundColor: colors.gold + '33',
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: radius.small,
    padding: 12,
    marginBottom: 12,
  },
  signInHintText: { color: colors.navyDeep, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  loadingBox: { gap: 12, marginTop: 8 },
  loadingHero: { height: 200, borderRadius: radius.card },
  loadingLine: { height: 16, borderRadius: 8 },
  loadingLineShort: { width: '60%' },
  list: { paddingBottom: 8, gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    padding: 16,
    ...shadows.card,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  discountBadge: { backgroundColor: colors.gold, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  discountText: { color: colors.navyDeep, fontSize: 13, fontWeight: '900' },
  merchantBox: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  merchant: { fontSize: 14, fontWeight: '800', color: colors.navy },
  title: { fontSize: 17, fontWeight: '900', color: colors.ink, marginTop: 10, textAlign: 'right' },
  description: { fontSize: 14, color: colors.muted, lineHeight: 22, marginTop: 6, textAlign: 'right' },
  meta: { flexDirection: 'row', marginTop: 10 },
  metaText: { fontSize: 13, fontWeight: '700', color: colors.teal },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  error: { color: colors.danger, fontSize: 15, textAlign: 'center' },
  empty: { color: colors.muted, fontSize: 15, textAlign: 'center', lineHeight: 24 },
  retryButton: { backgroundColor: colors.navy, borderRadius: radius.small, paddingHorizontal: 20, paddingVertical: 10 },
  retryText: { color: colors.white, fontWeight: '800' },
  featured: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    overflow: 'hidden',
    marginBottom: 12,
    ...shadows.raised,
  },
  featuredHeader: { padding: 18, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
  featuredBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  featuredBadgeText: { fontSize: 12, fontWeight: '900', color: colors.navyDeep },
  featuredMerchant: { fontSize: 15, fontWeight: '800', color: colors.goldLight, marginTop: 12, textAlign: 'right' },
  featuredTitle: { fontSize: 20, fontWeight: '900', color: colors.white, marginTop: 4, textAlign: 'right', lineHeight: 28 },
  featuredBig: { fontSize: 44, fontWeight: '900', color: colors.white, marginTop: 8, textAlign: 'right' },
  featuredCooldown: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 4, textAlign: 'right' },
  featuredBody: { padding: 16, gap: 10 },
  tierRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  tierNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.navy,
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 24,
  },
  tierText: { flex: 1, fontSize: 14, color: colors.ink, lineHeight: 22, textAlign: 'right' },
  claimButton: {
    backgroundColor: colors.teal,
    borderRadius: radius.thumb,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 6,
  },
  claimText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  stepsCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    padding: 16,
    gap: 10,
    marginBottom: 12,
    ...shadows.card,
  },
  stepsTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, textAlign: 'right', marginBottom: 2 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.goldSoft,
    color: colors.navyDeep,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 24,
  },
  stepText: { flex: 1, fontSize: 14, color: colors.ink, textAlign: 'right', lineHeight: 20 },
});
