// Home — redesign v2.
// Data fetching preserved from the previous Home: places (fetchPlaces),
// live offers (fetchOffers, offers[0] is the real featured offer),
// category counts, top-rated rail (rating >= 4.5 & >= 20 reviews),
// "قريب منك" via expo-location + haversine (permission for this
// section only — never for offer claiming), latest 5 places, auth
// state for the greeting. No fake data, no photos (gradient cards
// only), no points/rewards UI. The old floating assistant button is
// gone — replaced by the AI planning card + the "جرّب تسأل" chip.
// Every navigation to Explore goes through the exploreFilter store
// FIRST (expo-router 58 drops params on pushes to a mounted tab),
// then router.push('/explore').
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Bus, ChevronLeft, LocateFixed, Percent, Sparkles } from 'lucide-react-native';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { AppHeader } from '@/components/AppHeader';
import { CategoryGrid } from '@/components/CategoryGrid';
import { ErrorState } from '@/components/ErrorState';
import { PlaceCard } from '@/components/PlaceCard';
import { RailCard } from '@/components/RailCard';
import { SearchBar } from '@/components/SearchBar';
import { SectionHeader } from '@/components/SectionHeader';
import { SkeletonCard, SkeletonRail } from '@/components/Skeleton';
import { fetchOffers, type Offer } from '@/lib/offers';
import { PRIMARY_PROMPTS } from '@/lib/assistant';
import { useAuth } from '@/lib/auth';
import { setExploreFilter } from '@/lib/exploreFilter';
import {
  categoryCounts,
  fetchPlaces,
  nearestPlaces,
  topRatedPlaces,
  type NearbyPlace,
} from '@/lib/places';
import { colors, fonts, radii, spacing, type CategoryCode } from '@/lib/theme';
import type { Place } from '@/lib/types';

type NearbyState = 'idle' | 'prompt' | 'loading' | 'ready' | 'denied' | 'error';

export default function HomeScreen() {
  const { user } = useAuth();
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offerPlaceIds, setOfferPlaceIds] = useState<ReadonlySet<string>>(new Set());
  const [offers, setOffers] = useState<Offer[]>([]);
  const [nearbyState, setNearbyState] = useState<NearbyState>('idle');
  const [nearby, setNearby] = useState<NearbyPlace[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const firstName: string | null = useMemo(() => {
    const name = user?.name?.trim();
    return name ? name.split(/\s+/)[0] : null;
  }, [user]);
  const greeting = firstName ? `أهلاً ${firstName}` : 'أهلاً بيك في بورسعيد';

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

  // Live offer place ids (best effort) — only for the "عرض" dot.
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
    // Store FIRST, then push — params are dropped on a mounted tab route.
    setExploreFilter({ cat: code, sort: 'newest', query: null });
    router.push('/explore');
  };

  const openPlace = (p: Place) => router.push(`/place/${p.id}`);

  const submitSearch = () => {
    const q = searchQuery.trim();
    setExploreFilter({ query: q || null, cat: null, sort: 'newest' });
    router.push('/explore');
  };

  return (
    <View style={styles.root}>
      <AppHeader
        greeting={greeting}
        locationLabel="بورسعيد"
        avatarLabel={firstName ? firstName.charAt(0) : 'ز'}
        onAvatarPress={() => router.push('/(tabs)/account')}
      />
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
        <SearchBar
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmit={submitSearch}
          placeholder="بتدور على إيه في بورسعيد؟"
        />

        {/* Hero: gradient blue card, no photo. */}
        <LinearGradient
          colors={[colors.primary, colors.primaryDeep]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <Text style={styles.heroTitle}>بورسعيد أقرب ليك</Text>
          <Text style={styles.heroSubtitle}>اكتشف المدينة، عيش تجارب جديدة، واستمتع بأفضل العروض.</Text>
          <View style={styles.quickRow}>
            <Pressable
              style={({ pressed }) => [styles.quickButton, pressed && styles.pressed]}
              onPress={() => router.push('/transport')}>
              <Bus size={16} color={colors.primary} />
              <Text style={styles.quickText}>المواصلات</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.quickButton, pressed && styles.pressed]}
              onPress={() => router.push('/offers')}>
              <Percent size={16} color={colors.primary} />
              <Text style={styles.quickText}>العروض</Text>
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
          <ErrorState title="حصل خطأ" subtitle={error} onRetry={() => void load()} />
        ) : (
          <>
            {/* Featured band: the real live offer (offers[0]) directly
                under the hero. Tapping it opens the offer detail. */}
            {featured ? (
              <Pressable
                style={({ pressed }) => [styles.featuredBand, pressed && styles.pressed]}
                onPress={() => router.push(`/offer/${featured.id}`)}>
                <LinearGradient
                  colors={[colors.primary, colors.primaryDeep]}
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

            {/* AI entry card + "جرّب تسأل" chip (real first primary prompt). */}
            <Pressable
              style={({ pressed }) => [styles.aiCard, pressed && styles.pressed]}
              onPress={() => router.push('/assistant')}>
              <Sparkles size={22} color={colors.primary} />
              <View style={styles.aiText}>
                <Text style={styles.aiTitle}>خلّي جيني يخطط يومك في بورسعيد</Text>
                <Text style={styles.aiSubtitle}>قولنا بتحب إيه ونساعدك تكتشف أفضل الأماكن.</Text>
              </View>
              <ChevronLeft size={16} color={colors.textSecondary} />
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.askChip, pressed && styles.pressed]}
              onPress={() =>
                router.push({ pathname: '/assistant', params: { ask: PRIMARY_PROMPTS[0].text } })
              }>
              <Sparkles size={15} color={colors.primary} />
              <Text style={styles.askChipText} numberOfLines={1}>
                جرّب تسأل: {PRIMARY_PROMPTS[0].label}
              </Text>
              <ChevronLeft size={11} color={colors.textSecondary} />
            </Pressable>

            <SectionHeader title="التصنيفات" />
            <CategoryGrid onSelect={openCategory} counts={counts} />

            {topRated.length > 0 ? (
              <>
                <SectionHeader
                  title="الأعلى تقييماً"
                  count={topRated.length}
                  onSeeAll={() => {
                    setExploreFilter({ cat: null, sort: 'top', query: null });
                    router.push('/explore');
                  }}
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
                <LocateFixed size={20} color={colors.primary} />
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
                <LocateFixed size={20} color={colors.textSecondary} />
                <Text style={styles.nearbyPromptText}>
                  تم رفض إذن الموقع — فعّله من إعدادات التطبيق عشان تشوف الأماكن القريبة منك.
                </Text>
                <Pressable style={styles.enableButton} onPress={() => void requestNearby()}>
                  <Text style={styles.enableButtonText}>حاول تاني</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.nearbyPrompt}>
                <LocateFixed size={20} color={colors.textSecondary} />
                <Text style={styles.nearbyPromptText}>تعذر تحديد موقعك الحالي — جرّب تاني.</Text>
                <Pressable style={styles.enableButton} onPress={() => void requestNearby()}>
                  <Text style={styles.enableButtonText}>حاول تاني</Text>
                </Pressable>
              </View>
            )}

            <SectionHeader
              title="أحدث الأماكن"
              onSeeAll={() => {
                setExploreFilter({ cat: null, sort: 'newest', query: null });
                router.push('/explore');
              }}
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  hero: {
    borderRadius: radii.lg,
    padding: spacing.xl,
    marginTop: spacing.md,
    marginBottom: spacing.lg,
  },
  heroTitle: { fontSize: 28, fontFamily: fonts.extraBold, color: colors.surface, textAlign: 'right' },
  heroSubtitle: { fontSize: 14, fontFamily: fonts.regular, color: '#DBEAFE', marginTop: spacing.sm, textAlign: 'right', lineHeight: 22 },
  quickRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.lg },
  quickButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingVertical: 12,
  },
  quickText: { fontSize: 14, fontFamily: fonts.bold, color: colors.primary },
  featuredBand: { borderRadius: radii.lg, overflow: 'hidden', marginBottom: spacing.md },
  pressed: { transform: [{ scale: 0.97 }] },
  featuredGradient: { padding: spacing.xl },
  featuredBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
  },
  featuredBadgeText: { fontSize: 12, fontFamily: fonts.extraBold, color: colors.primaryDeep },
  featuredMerchant: { fontSize: 15, fontFamily: fonts.bold, color: '#DBEAFE', marginTop: spacing.md, textAlign: 'right' },
  featuredTitle: { fontSize: 20, fontFamily: fonts.extraBold, color: colors.surface, marginTop: 4, textAlign: 'right', lineHeight: 28 },
  featuredBig: { fontSize: 36, fontFamily: fonts.extraBold, color: colors.surface, marginTop: spacing.sm, textAlign: 'right' },
  featuredCta: { fontSize: 13, fontFamily: fonts.bold, color: '#DBEAFE', marginTop: spacing.sm, textAlign: 'right' },
  aiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  aiText: { flex: 1 },
  aiTitle: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  aiSubtitle: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 4, textAlign: 'right', lineHeight: 20 },
  askChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: 12,
    marginBottom: spacing.lg,
  },
  askChipText: { flex: 1, fontSize: 13, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  rail: { paddingBottom: 4, marginBottom: spacing.lg },
  railRow: { flexDirection: 'row', marginBottom: spacing.lg },
  nearbyPrompt: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  nearbyPromptText: { fontSize: 14, fontFamily: fonts.regular, color: colors.text, textAlign: 'center', lineHeight: 22 },
  enableButton: { backgroundColor: colors.primary, borderRadius: radii.pill, paddingHorizontal: spacing.xl, paddingVertical: 10 },
  enableButtonText: { color: colors.surface, fontSize: 14, fontFamily: fonts.bold },
  empty: { fontSize: 14, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.lg },
});
