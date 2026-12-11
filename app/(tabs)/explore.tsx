import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { PlaceCard } from '@/components/PlaceCard';
import { SkeletonCard } from '@/components/Skeleton';
import { fetchOffers } from '@/lib/offers';
import { categoryCounts, fetchPlaces, sortPlaces, type PlaceSort } from '@/lib/places';
import { CATEGORIES, categoryByCode, colors, radius, shadows } from '@/lib/theme';
import type { Place } from '@/lib/types';

const SORT_OPTIONS: { value: PlaceSort; label: string }[] = [
  { value: 'newest', label: 'الأحدث' },
  { value: 'top', label: 'الأعلى تقييماً' },
  { value: 'most', label: 'الأكثر تقييماً' },
];

const VISIBLE_CATS = CATEGORIES.filter(
  (c) => c.code !== 'explore' && c.code !== 'offers' && c.code !== 'bus' && c.code !== 'housing',
);

export default function ExploreScreen() {
  const { cat, sort: sortParam } = useLocalSearchParams<{ cat?: string; sort?: string }>();
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<string | null>(cat ?? null);
  const [sort, setSort] = useState<PlaceSort>(
    sortParam === 'top' ? 'top' : sortParam === 'most' ? 'most' : 'newest',
  );
  const [searchFocused, setSearchFocused] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [offerPlaceIds, setOfferPlaceIds] = useState<ReadonlySet<string>>(new Set());

  // Reset the filters when the route params change (navigating from Home).
  // Adjusting state during render is the documented React pattern for this.
  const [prevCat, setPrevCat] = useState(cat);
  if (cat !== prevCat) {
    setPrevCat(cat);
    setSelectedCat(cat ?? null);
  }
  const [prevSort, setPrevSort] = useState(sortParam);
  if (sortParam !== prevSort) {
    setPrevSort(sortParam);
    setSort(sortParam === 'top' ? 'top' : sortParam === 'most' ? 'most' : 'newest');
  }

  useEffect(() => {
    fetchPlaces(200)
      .then((data) => {
        setPlaces(data);
        setError(null);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'تعذر تحميل الأماكن'))
      .finally(() => setLoading(false));
  }, []);

  // Live offer place ids (best effort) — only for the gold "عرض" dot.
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

  // All setState calls happen in promise continuations (after the first
  // await) — never synchronously, so an effect may call this.
  const load = useCallback(async () => {
    try {
      const data = await fetchPlaces(200);
      setPlaces(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تحميل الأماكن');
    }
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void load().finally(() => setRefreshing(false));
  }, [load]);

  const counts = useMemo(() => categoryCounts(places), [places]);
  const chips = useMemo(
    () =>
      [...VISIBLE_CATS].sort((a, b) => (counts[b.code] ?? 0) - (counts[a.code] ?? 0)),
    [counts],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = places.filter((p) => {
      if (selectedCat && p.cat !== selectedCat) return false;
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
  }, [places, query, selectedCat, sort]);

  const clearFilters = () => {
    setQuery('');
    setSelectedCat(null);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.searchBox, searchFocused && styles.searchBoxFocused]}>
        <FontAwesome5 name="search" size={15} color={colors.muted} />
        <TextInput
          style={styles.search}
          placeholder="ابحث عن مكان أو حي…"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
          textAlign="right"
        />
        {query ? (
          <Pressable onPress={() => setQuery('')} hitSlop={8}>
            <FontAwesome5 name="times-circle" size={16} color={colors.muted} solid />
          </Pressable>
        ) : null}
      </View>
      <FlatList
        horizontal
        data={[{ code: '', title: 'الكل', icon: 'th-large', color: colors.navy }, ...chips]}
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
              <FontAwesome5
                name={item.icon}
                size={12}
                color={active ? colors.white : item.color}
                solid
              />
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {item.title}
                {count != null ? ` ${count}` : ''}
              </Text>
            </Pressable>
          );
        }}
      />
      <View style={styles.sortRow}>
        {SORT_OPTIONS.map((opt) => {
          const active = sort === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => setSort(opt.value)}
              style={[styles.sortButton, active && styles.sortButtonActive]}>
              <Text style={[styles.sortText, active && styles.sortTextActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {!loading && !error ? (
        <Text style={styles.count}>
          {selectedCat
            ? `${filtered.length} مكان في ${categoryByCode(selectedCat)?.title ?? ''}`
            : `${filtered.length} مكان`}
        </Text>
      ) : null}
      {loading ? (
        <View style={styles.list}>
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
          renderItem={({ item }) => (
            <PlaceCard
              place={item}
              hasOffer={offerPlaceIds.has(item.id)}
              onPress={(p) => router.push(`/place/${p.id}`)}
            />
          )}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <FontAwesome5 name="search" size={32} color={colors.gold} solid />
              <Text style={styles.empty}>مفيش نتايج مطابقة</Text>
              <Pressable style={styles.clearButton} onPress={clearFilters}>
                <Text style={styles.clearText}>امسح البحث</Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper, paddingTop: 12 },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.thumb,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginHorizontal: 16,
    marginBottom: 12,
    ...shadows.card,
  },
  searchBoxFocused: { borderColor: colors.gold, borderWidth: 2 },
  search: { flex: 1, paddingVertical: 10, fontSize: 15, color: colors.ink },
  chips: { paddingStart: 16, paddingEnd: 16, paddingBottom: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginEnd: 8,
  },
  chipActive: { backgroundColor: colors.navyDeep, borderColor: colors.navyDeep },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  chipTextActive: { color: colors.white },
  sortRow: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: 16,
    marginTop: 8,
    marginBottom: 4,
  },
  sortButton: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  sortButtonActive: { backgroundColor: colors.gold, borderColor: colors.gold },
  sortText: { fontSize: 13, fontWeight: '800', color: colors.ink },
  sortTextActive: { color: colors.navyDeep },
  count: { fontSize: 13, fontWeight: '800', color: colors.muted, marginHorizontal: 16, marginTop: 8, textAlign: 'right' },
  loader: { marginTop: 40 },
  error: { color: colors.danger, textAlign: 'center', marginTop: 40 },
  list: { padding: 16, paddingTop: 8, paddingBottom: 32 },
  emptyBox: { alignItems: 'center', gap: 10, marginTop: 40 },
  empty: { color: colors.muted, fontSize: 15, textAlign: 'center' },
  clearButton: {
    backgroundColor: colors.navy,
    borderRadius: radius.pill,
    paddingHorizontal: 20,
    paddingVertical: 10,
    marginTop: 4,
  },
  clearText: { color: colors.white, fontWeight: '800' },
});
