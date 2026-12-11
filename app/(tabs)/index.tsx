import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { CategoryGrid } from '@/components/CategoryGrid';
import { PlaceCard } from '@/components/PlaceCard';
import { RailCard } from '@/components/RailCard';
import { SectionHeader } from '@/components/SectionHeader';
import { SkeletonCard, SkeletonRail } from '@/components/Skeleton';
import { fetchOffers, type Offer } from '@/lib/offers';
import { PRIMARY_PROMPTS } from '@/lib/assistant';
import {
  categoryCounts,
  fetchPlaces,
  nearestPlaces,
  topRatedPlaces,
  type NearbyPlace,
} from '@/lib/places';
import { colors, radius, shadows, type, type CategoryCode } from '@/lib/theme';
import { LOGO_MARK_URI } from '@/lib/logoImage';
import type { Place } from '@/lib/types';

type NearbyState = 'idle' | 'prompt' | 'loading' | 'ready' | 'denied' | 'error';

export default function HomeScreen() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offerPlaceIds, setOfferPlaceIds] = useState<ReadonlySet<string>>(new Set());
  const [offers, setOffers] = useState<Offer[]>([]);
  const [nearbyState, setNearbyState] = useState<NearbyState>('idle');
  const [nearby, setNearby] = useState<NearbyPlace[]>([]);

  const load = useCallback(async () => {
    try {
      const data = await fetchPlaces(200);
      setPlaces(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تحميل الأماكن');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Initial load: setState happens inside the promise continuations,
  // not synchronously in the effect body.
  useEffect(() => {
    let cancelled = false;
    fetchPlaces(200)
      .then((data) => {
        if (!cancelled) {
          setPlaces(data);
          setError(null);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'تعذر تحميل الأماكن');
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Live offer place ids (best effort) — only for the gold "عرض" dot.
  useEffect(() => {
    let cancelled = false;
    fetchOffers()
      .then((fetched) => {
        if (!cancelled) {
          setOffers(fetched);
          setOfferPlaceIds(new Set(fetched.map((o) => o.place_id).filter((id): id is string => id !== null)));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOffers([]);
          setOfferPlaceIds(new Set());
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const featured = offers.length > 0 ? offers[0] : null;
  const featuredMax = featured
    ? featured.tiers.length > 0
      ? Math.max(...featured.tiers.map((t) => t.discount))
      : featured.discount_percent
    : 0;

  const counts = useMemo(() => categoryCounts(places), [places]);
  const topRated = useMemo(() => topRatedPlaces(places), [places]);
  const latest = useMemo(() => places.slice(0, 5), [places]);

  const loadNearby = useCallback(async () => {
    setNearbyState('loading');
    try {
      const pos = await Location.getCurrentPositionAsync({});
      setNearby(nearestPlaces(places, pos.coords.latitude, pos.coords.longitude, 5));
      setNearbyState('ready');
    } catch {
      setNearbyState('error');
    }
  }, [places]);

  const requestNearby = useCallback(async () => {
    setNearbyState('loading');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setNearbyState('denied');
        return;
      }
      await loadNearby();
    } catch {
      setNearbyState('error');
    }
  }, [loadNearby]);

  // "قريب منك": if location was already granted (e.g. from the transport
  // screen), load nearby places automatically; otherwise show the enable
  // card and only ask when the user taps it. Location is used for this
  // section only — never for offer claiming.
  useEffect(() => {
    if (places.length === 0 || nearbyState !== 'idle') return;
    let cancelled = false;
    Location.getForegroundPermissionsAsync()
      .then((perm) => {
        if (cancelled) return;
        if (perm.status === 'granted') {
          setNearbyState('loading');
          Location.getCurrentPositionAsync({})
            .then((pos) => {
              if (cancelled) return;
              setNearby(nearestPlaces(places, pos.coords.latitude, pos.coords.longitude, 5));
              setNearbyState('ready');
            })
            .catch(() => {
              if (!cancelled) setNearbyState('error');
            });
        } else {
          setNearbyState('prompt');
        }
      })
      .catch(() => {
        if (!cancelled) setNearbyState('prompt');
      });
    return () => {
      cancelled = true;
    };
  }, [places, nearbyState]);

  const openCategory = (code: CategoryCode) => {
    if (code === 'offers') {
      router.push('/offers');
      return;
    }
    if (code === 'bus') {
      router.push('/transport');
      return;
    }
    router.push({ pathname: '/explore', params: { cat: code } });
  };

  const openPlace = (p: Place) => router.push(`/place/${p.id}`);

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void load();
            }}
          />
        }>
        {/* Round-4 bold hero: full-bleed navy gradient (edge to edge under
            the navy tab header), oversized 32/900 title with a gold rule,
            big white search pill, three LARGE gold buttons. */}
        <LinearGradient
          colors={[colors.navyDeep, colors.navy, colors.navyBright]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <View style={styles.heroTop}>
            <Image source={{ uri: LOGO_MARK_URI }} style={styles.heroLogo} />
            <View style={styles.heroText}>
              <Text style={styles.heroTitle}>بورسعيد هب</Text>
              <View style={styles.heroRule} />
              <Text style={styles.heroSubtitle}>دليلك لبورسعيد — أماكن، مطاعم، عروض ومواصلات</Text>
            </View>
          </View>
          <Pressable style={styles.searchBox} onPress={() => router.push('/explore')}>
            <FontAwesome5 name="search" size={16} color={colors.muted} />
            <Text style={styles.searchPlaceholder}>ابحث عن مكان أو حي…</Text>
          </Pressable>
          <View style={styles.quickRow}>
            <Pressable style={styles.quickButton} onPress={() => router.push('/offers')}>
              <FontAwesome5 name="percent" size={16} color={colors.navyDeep} solid />
              <Text style={styles.quickText}>العروض</Text>
            </Pressable>
            <Pressable style={styles.quickButton} onPress={() => router.push('/transport')}>
              <FontAwesome5 name="bus" size={16} color={colors.navyDeep} solid />
              <Text style={styles.quickText}>المواصلات</Text>
            </Pressable>
            <Pressable
              style={styles.quickButton}
              onPress={() => router.push({ pathname: '/explore', params: { sort: 'top' } })}>
              <FontAwesome5 name="star" size={16} color={colors.navyDeep} solid />
              <Text style={styles.quickText}>الأعلى تقييماً</Text>
            </Pressable>
          </View>
        </LinearGradient>

        {loading ? (
          <>
            <SkeletonRail />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </>
        ) : error ? (
          <View style={styles.center}>
            <Text style={styles.error}>{error}</Text>
            <Pressable style={styles.retryButton} onPress={() => void load()}>
              <Text style={styles.retryText}>إعادة المحاولة</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {/* Round-4 featured band: the real live offer (offers[0], +90
                today) as a full-width gold/dark card directly under the
                hero. Tapping it opens the offer detail. */}
            {featured ? (
              <Pressable
                style={({ pressed }) => [styles.featuredBand, pressed && styles.pressed]}
                onPress={() => router.push(`/offer/${featured.id}`)}>
                <LinearGradient
                  colors={[colors.navyDeep, colors.navyBright]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.featuredGradient}>
                  <View style={styles.featuredBadge}>
                    <Text style={styles.featuredBadgeText}>عرض مميز</Text>
                  </View>
                  <Text style={styles.featuredMerchant}>{featured.merchant_name}</Text>
                  <Text style={styles.featuredTitle} numberOfLines={2}>
                    {featured.title_ar}
                  </Text>
                  <Text style={styles.featuredBig}>حتى {featuredMax}%</Text>
                  <Text style={styles.featuredCta}>اطالب بالعرض ←</Text>
                </LinearGradient>
              </Pressable>
            ) : null}

            {/* Round-4 AI hint: opens the assistant with a REAL quick
                prompt (the first primary prompt from the assistant lib)
                already asked — nothing invented. */}
            <Pressable
              style={({ pressed }) => [styles.askChip, pressed && styles.pressed]}
              onPress={() =>
                router.push({ pathname: '/assistant', params: { ask: PRIMARY_PROMPTS[0].text } })
              }>
              <FontAwesome5 name="robot" size={15} color={colors.tealDark} solid />
              <Text style={styles.askChipText} numberOfLines={1}>
                جرّب تسأل: {PRIMARY_PROMPTS[0].label}
              </Text>
              <FontAwesome5 name="chevron-left" size={11} color={colors.muted} solid />
            </Pressable>

            <SectionHeader title="التصنيفات" />
            <CategoryGrid onSelect={openCategory} counts={counts} />

            {topRated.length > 0 ? (
              <>
                <SectionHeader
                  title="الأعلى تقييماً"
                  count={topRated.length}
                  onSeeAll={() => router.push({ pathname: '/explore', params: { sort: 'top' } })}
                />
                <FlatList
                  horizontal
                  data={topRated}
                  keyExtractor={(item) => item.id}
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={192}
                  decelerationRate="fast"
                  contentContainerStyle={styles.rail}
                  renderItem={({ item }) => <RailCard place={item} onPress={openPlace} />}
                />
              </>
            ) : null}

            <SectionHeader title="قريب منك" />
            {nearbyState === 'prompt' ? (
              <View style={styles.nearbyPrompt}>
                <FontAwesome5 name="location-arrow" size={20} color={colors.teal} solid />
                <Text style={styles.nearbyPromptText}>
                  فعّل الموقع عشان تشوف الأماكن القريبة منك — مرتبة بالمسافة.
                </Text>
                <Pressable style={styles.enableButton} onPress={() => void requestNearby()}>
                  <Text style={styles.enableButtonText}>فعّل الموقع</Text>
                </Pressable>
              </View>
            ) : nearbyState === 'loading' ? (
              <View style={styles.railRow}>
                <SkeletonRail />
                <SkeletonRail />
              </View>
            ) : nearbyState === 'ready' ? (
              nearby.length > 0 ? (
                <FlatList
                  horizontal
                  data={nearby}
                  keyExtractor={(item) => item.place.id}
                  showsHorizontalScrollIndicator={false}
                  snapToInterval={192}
                  decelerationRate="fast"
                  contentContainerStyle={styles.rail}
                  renderItem={({ item }) => (
                    <RailCard place={item.place} distanceKm={item.distanceKm} onPress={openPlace} />
                  )}
                />
              ) : (
                <Text style={styles.empty}>مفيش أماكن بإحداثيات قريبة منك حالياً.</Text>
              )
            ) : nearbyState === 'denied' ? (
              <View style={styles.nearbyPrompt}>
                <FontAwesome5 name="location-arrow" size={20} color={colors.muted} solid />
                <Text style={styles.nearbyPromptText}>
                  تم رفض إذن الموقع — فعّله من إعدادات التطبيق عشان تشوف الأماكن القريبة منك.
                </Text>
                <Pressable style={styles.enableButton} onPress={() => void requestNearby()}>
                  <Text style={styles.enableButtonText}>حاول تاني</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.nearbyPrompt}>
                <FontAwesome5 name="location-arrow" size={20} color={colors.muted} solid />
                <Text style={styles.nearbyPromptText}>تعذر تحديد موقعك الحالي — جرّب تاني.</Text>
                <Pressable style={styles.enableButton} onPress={() => void requestNearby()}>
                  <Text style={styles.enableButtonText}>حاول تاني</Text>
                </Pressable>
              </View>
            )}

            <SectionHeader
              title="أحدث الأماكن"
              onSeeAll={() => router.push('/explore')}
            />
            {latest.length === 0 ? (
              <Text style={styles.empty}>لا توجد أماكن حاليًا</Text>
            ) : (
              latest.map((p) => (
                <PlaceCard
                  key={p.id}
                  place={p}
                  hasOffer={offerPlaceIds.has(p.id)}
                  onPress={openPlace}
                />
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Floating assistant button — the assistant is a Stack screen now
          (app/assistant.tsx), so this push opens it. Round-3: smaller (52)
          and lifted clear of the tab bar, with the scroll content padded
          150 below so the last cards never sit underneath it at rest. */}
      <Pressable
        style={({ pressed }) => [styles.fab, pressed && styles.fabPressed]}
        onPress={() => router.push('/assistant')}>
        <FontAwesome5 name="robot" size={20} color={colors.navyDeep} solid />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 150 },
  hero: {
    marginHorizontal: -16,
    marginTop: -16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    padding: 22,
    paddingTop: 24,
    marginBottom: 16,
    ...shadows.raised,
  },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  heroLogo: { width: 48, height: 48, borderRadius: 12 },
  heroText: { flex: 1 },
  heroTitle: { fontSize: 32, fontWeight: '900', color: colors.white, textAlign: 'right' },
  heroRule: {
    width: 48,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.gold,
    alignSelf: 'flex-end',
    marginTop: 8,
  },
  heroSubtitle: { fontSize: type.body, color: colors.goldLight, marginTop: 8, textAlign: 'right', lineHeight: 20 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 18,
    ...shadows.raised,
  },
  searchPlaceholder: { flex: 1, fontSize: 15, color: colors.muted, textAlign: 'right' },
  quickRow: { flexDirection: 'row', gap: 8, marginTop: 14 },
  quickButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.gold,
    borderRadius: radius.pill,
    paddingVertical: 14,
  },
  quickText: { fontSize: 14, fontWeight: '800', color: colors.navyDeep },
  featuredBand: {
    borderRadius: radius.card,
    overflow: 'hidden',
    marginBottom: 12,
    ...shadows.feature,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  featuredGradient: { padding: 18 },
  featuredBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.gold,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  featuredBadgeText: { fontSize: 12, fontWeight: '900', color: colors.navyDeep },
  featuredMerchant: { fontSize: 15, fontWeight: '800', color: colors.goldLight, marginTop: 12, textAlign: 'right' },
  featuredTitle: { fontSize: 20, fontWeight: '900', color: colors.white, marginTop: 4, textAlign: 'right', lineHeight: 28 },
  featuredBig: { fontSize: 36, fontWeight: '900', color: colors.white, marginTop: 8, textAlign: 'right' },
  featuredCta: { fontSize: 13, fontWeight: '800', color: colors.goldLight, marginTop: 8, textAlign: 'right' },
  askChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.teal + '1A',
    borderWidth: 1,
    borderColor: colors.teal + '40',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
  },
  askChipText: { flex: 1, fontSize: 13, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  rail: { paddingBottom: 4, marginBottom: 16 },
  railRow: { flexDirection: 'row', marginBottom: 16 },
  nearbyPrompt: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    padding: 16,
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
    ...shadows.card,
  },
  nearbyPromptText: { fontSize: 14, color: colors.ink, textAlign: 'center', lineHeight: 22 },
  enableButton: {
    backgroundColor: colors.teal,
    borderRadius: radius.pill,
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  enableButtonText: { color: colors.white, fontSize: 14, fontWeight: '800' },
  center: { alignItems: 'center', marginTop: 32, gap: 12 },
  error: { color: colors.danger, fontSize: 15, textAlign: 'center' },
  retryButton: { backgroundColor: colors.navy, borderRadius: radius.small, paddingHorizontal: 20, paddingVertical: 10 },
  retryText: { color: colors.white, fontWeight: '800' },
  empty: { color: colors.muted, textAlign: 'center', marginVertical: 20 },
  fab: {
    position: 'absolute',
    bottom: 24,
    end: 16,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.gold,
    borderWidth: 2,
    borderColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.raised,
  },
  fabPressed: { transform: [{ scale: 0.94 }] },
});
