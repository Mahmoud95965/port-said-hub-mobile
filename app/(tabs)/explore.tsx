// Explore — redesign v2 + the category-bug fix.
//
// THE BUG: expo-router 58 drops params on a push to an already-mounted
// tab route, so `router.push({ pathname: '/explore', params: { cat } })`
// from Home never arrived here — the old "adjust state during render
// when params change" code could never fire. THE FIX: Home writes the
// intended filter to the shared store (src/lib/exploreFilter.ts)
// BEFORE pushing, and Explore applies the store on focus
// (useFocusEffect). `exploreFilterVersion` is bumped by every store
// mutation; Explore re-applies only when the version changed since its
// last focus, so tapping the Explore TAB itself never clears a filter
// the user already applied. URL params stay as a cold deep-link
// fallback: /explore?cat=fun still filters on a cold start, when the
// store was never set (version 0) — in that case the state initialised
// from params below stands and the store is not applied over it.
//
// Fetching / sorting / chips / counts logic preserved from the
// previous Explore. Search filters by name/area/description.
// FilterPanel (BottomSheet) holds categories, sort and the
// only-offers toggle. "قريب منك" rail shows only when location
// permission is already granted (no prompt here — Home owns that).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SlidersHorizontal } from 'lucide-react-native';
import * as Location from 'expo-location';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { FilterPanel } from '@/components/FilterPanel';
import { PlaceCard } from '@/components/PlaceCard';
import { RailCard } from '@/components/RailCard';
import { SearchBar } from '@/components/SearchBar';
import { SectionHeader } from '@/components/SectionHeader';
import { SkeletonCard } from '@/components/Skeleton';
import { exploreFilter, exploreFilterVersion } from '@/lib/exploreFilter';
import { fetchOffers } from '@/lib/offers';
import {
  categoryCounts,
  fetchPlaces,
  nearestPlaces,
  sortPlaces,
  type NearbyPlace,
  type PlaceSort,
} from '@/lib/places';
import { CATEGORIES, categoryByCode, colors, fonts, radii, spacing } from '@/lib/theme';
import type { Place } from '@/lib/types';

const VISIBLE_CATS = CATEGORIES.filter(
  (c) => c.code !== 'explore' && c.code !== 'offers' && c.code !== 'bus' && c.code !== 'housing',
);

function parseSort(v: string | undefined): PlaceSort {
  return v === 'top' ? 'top' : v === 'most' ? 'most' : 'newest';
}

export default function ExploreScreen() {
  // Cold deep-link fallback only — see the header comment. On a warm
  // navigation the store (applied on focus below) takes precedence.
  const { cat, sort: sortParam, q } = useLocalSearchParams<{ cat?: string; sort?: string; q?: string }>();
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState(typeof q === 'string' ? q : '');
  const [selectedCat, setSelectedCat] = useState<string | null>(cat ?? null);
  const [sort, setSort] = useState<PlaceSort>(parseSort(sortParam));
  const [refreshing, setRefreshing] = useState(false);
  const [offerPlaceIds, setOfferPlaceIds] = useState<ReadonlySet<string>>(new Set());
  const [filterVisible, setFilterVisible] = useState(false);
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [nearby, setNearby] = useState<NearbyPlace[]>([]);

  // Version-gated store application. Initialised to the current version
  // when the store was never set (version 0) so the params above are
  // NOT overwritten on first focus; -1 otherwise so a store set before
  // this screen first mounted (e.g. a Home tile tap) IS applied.
  const lastAppliedVersion = useRef<number>(exploreFilterVersion === 0 ? 0 : -1);
  const applyStore = useCallback(() => {
    setSelectedCat(exploreFilter.cat);
    setSort(exploreFilter.sort);
    setQuery(exploreFilter.query ?? '');
  }, []);
  useFocusEffect(
    useCallback(() => {
      if (exploreFilterVersion !== lastAppliedVersion.current) {
        lastAppliedVersion.current = exploreFilterVersion;
        applyStore();
      }
    }, [applyStore]),
  );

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

  // Initial load: promise continuations only (stage-1 pattern) — the
  // effect never calls setState synchronously. `load` stays for
  // pull-to-refresh / retry.
  useEffect(() => {
    let cancelled = false;
    fetchPlaces(200)
      .then((data: Place[]) => {
        if (!cancelled) {
          setPlaces(data);
          setError(null);
        }
      })
      .catch((e: unknown) => {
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

  // Live offer place ids (best effort) — only for the "عرض" dot and the
  // only-offers filter.
  useEffect(() => {
    let cancelled = false;
    fetchOffers()
      .then((offers) => {
        if (!cancelled) {
          setOfferPlaceIds(new Set(offers.map((o) => o.place_id).filter((id): id is string => id !== null)));
        }
      })
      .catch(() => {
        if (!cancelled) setOfferPlaceIds(new Set());
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // "قريب منك" — only when location is already granted; Explore never
  // prompts for permission (Home owns the prompt).
  useEffect(() => {
    if (places.length === 0) return;
    let cancelled = false;
    Location.getForegroundPermissionsAsync()
      .then((perm) => {
        if (cancelled || perm.status !== 'granted') return;
        return Location.getCurrentPositionAsync({});
      })
      .then((pos) => {
        if (!cancelled && pos) {
          setNearby(nearestPlaces(places, pos.coords.latitude, pos.coords.longitude, 5));
        }
      })
      .catch(() => {
        if (!cancelled) setNearby([]);
      });
    return () => {
      cancelled = true;
    };
  }, [places]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void load().finally(() => setRefreshing(false));
  }, [load]);

  const counts = useMemo(() => categoryCounts(places), [places]);
  const chips = useMemo(
    () => [...VISIBLE_CATS].sort((a, b) => (counts[b.code] ?? 0) - (counts[a.code] ?? 0)),
    [counts],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = places.filter((p) => {
      if (selectedCat && p.cat !== selectedCat) return false;
      if (onlyOffers && !offerPlaceIds.has(p.id)) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.area.toLowerCase().includes(q) &&
        !p.description.toLowerCase().includes(q)
      )
        return false;
      return true;
    });
    return sortPlaces(list, sort);
  }, [places, query, selectedCat, sort, onlyOffers, offerPlaceIds]);

  const clearFilters = () => {
    setQuery('');
    setSelectedCat(null);
    setOnlyOffers(false);
    setSort('newest');
  };

  const openPlace = (p: Place) => router.push(`/place/${p.id}`);

  return (
    <View style={styles.container}>
      <SearchBar
        value={query}
        onChangeText={setQuery}
        placeholder="ابحث عن مكان أو حي…"
      />
      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        ListHeaderComponent={
          <>
            <FlatList
              horizontal
              data={[{ code: '', title: 'الكل' }, ...chips]}
              keyExtractor={(item) => item.code || 'all'}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
              renderItem={({ item }) => {
                const active = (selectedCat ?? '') === item.code;
                const count = item.code ? counts[item.code] : undefined;
                return (
                  <Pressable
                    onPress={() => setSelectedCat(item.code || null)}
                    style={[styles.chip, active && styles.chipActive]}>
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {item.title}
                      {count != null ? ` (${count})` : ''}
                    </Text>
                  </Pressable>
                );
              }}
            />
            <View style={styles.toolsRow}>
              <Text style={styles.count}>
                {selectedCat
                  ? `${filtered.length} مكان في ${categoryByCode(selectedCat)?.title ?? ''}`
                  : `${filtered.length} مكان`}
              </Text>
              <Pressable style={styles.filterButton} onPress={() => setFilterVisible(true)}>
                <SlidersHorizontal size={15} color={colors.primary} />
                <Text style={styles.filterButtonText}>فلترة وترتيب</Text>
              </Pressable>
            </View>
            {nearby.length > 0 ? (
              <>
                <SectionHeader title="قريب منك" />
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
              </>
            ) : null}
          </>
        }
        renderItem={({ item }) => (
          <PlaceCard
            place={item}
            hasOffer={offerPlaceIds.has(item.id)}
            onPress={openPlace}
          />
        )}
        ListEmptyComponent={
          loading || error ? undefined : (
            <View style={styles.emptyBox}>
              <EmptyState icon="Search" title="مفيش نتايج مطابقة" subtitle="جرّب كلمة بحث مختلفة أو امسح الفلاتر." />
              <Pressable style={styles.clearButton} onPress={clearFilters}>
                <Text style={styles.clearText}>امسح البحث والفلاتر</Text>
              </Pressable>
            </View>
          )
        }
        ListFooterComponent={
          loading ? (
            <View>
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
              <SkeletonCard />
            </View>
          ) : error ? (
            <ErrorState title="حصل خطأ" subtitle={error} onRetry={() => void load()} />
          ) : undefined
        }
      />
      <FilterPanel
        visible={filterVisible}
        onClose={() => setFilterVisible(false)}
        categories={VISIBLE_CATS.map((c) => ({ code: c.code, label: c.title, count: counts[c.code] ?? 0 }))}
        selectedCat={selectedCat}
        onSelectCat={(code) => setSelectedCat(code)}
        sort={sort}
        onSelectSort={(value) => setSort(value)}
        onlyOffers={onlyOffers}
        onToggleOffers={() => setOnlyOffers((v) => !v)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, paddingTop: spacing.md },
  chips: { paddingStart: spacing.lg, paddingEnd: spacing.lg, paddingBottom: 4 },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginEnd: spacing.sm,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 13, fontFamily: fonts.bold, color: colors.text },
  chipTextActive: { color: colors.surface },
  toolsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  count: { fontSize: 13, fontFamily: fonts.bold, color: colors.textSecondary, textAlign: 'right' },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#EFF6FF',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  filterButtonText: { fontSize: 13, fontFamily: fonts.bold, color: colors.primary },
  rail: { paddingBottom: 4, marginBottom: spacing.lg },
  list: { padding: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.xxxl },
  emptyBox: { alignItems: 'center', gap: spacing.md, marginTop: spacing.xxxl },
  clearButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: 10,
    marginTop: 4,
  },
  clearText: { color: colors.surface, fontFamily: fonts.bold, fontSize: 14 },
});
