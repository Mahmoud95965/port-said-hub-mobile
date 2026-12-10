import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { fetchPlaces } from '@/lib/places';
import { CATEGORIES, categoryByCode, colors, shadows } from '@/lib/theme';
import type { Place } from '@/lib/types';

export default function ExploreScreen() {
  const { cat } = useLocalSearchParams<{ cat?: string }>();
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState<string | null>(cat ?? null);
  const [refreshing, setRefreshing] = useState(false);

  // Reset the filter when the route param changes (navigating from Home).
  // Adjusting state during render is the documented React pattern for this.
  const [prevCat, setPrevCat] = useState(cat);
  if (cat !== prevCat) {
    setPrevCat(cat);
    setSelectedCat(cat ?? null);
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return places.filter((p) => {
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
  }, [places, query, selectedCat]);

  return (
    <View style={styles.container}>
      <View style={styles.searchBox}>
        <FontAwesome5 name="search" size={15} color={colors.muted} />
        <TextInput
          style={styles.search}
          placeholder="ابحث عن مكان أو حي…"
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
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
        data={[{ code: '', title: 'الكل', icon: 'th-large', color: colors.navy }, ...CATEGORIES.filter((c) => c.code !== 'explore' && c.code !== 'offers' && c.code !== 'bus' && c.code !== 'housing')]}
        keyExtractor={(item) => item.code || 'all'}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chips}
        renderItem={({ item }) => {
          const active = (selectedCat ?? '') === item.code;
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
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{item.title}</Text>
            </Pressable>
          );
        }}
      />
      {!loading && !error ? (
        <Text style={styles.count}>
          {selectedCat
            ? `${filtered.length} مكان في ${categoryByCode(selectedCat)?.title ?? ''}`
            : `${filtered.length} مكان`}
        </Text>
      ) : null}
      {loading ? (
        <ActivityIndicator size="large" color={colors.gold} style={styles.loader} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
          renderItem={({ item }) => (
            <PlaceCard place={item} onPress={(p) => router.push(`/place/${p.id}`)} />
          )}
          ListEmptyComponent={<Text style={styles.empty}>لا توجد نتائج مطابقة</Text>}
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
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginHorizontal: 16,
    marginBottom: 12,
    ...shadows.card,
  },
  search: { flex: 1, paddingVertical: 10, fontSize: 15, color: colors.ink },
  chips: { paddingHorizontal: 16, paddingBottom: 4 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginEnd: 8,
  },
  chipActive: { backgroundColor: colors.navyDeep, borderColor: colors.navyDeep },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  chipTextActive: { color: colors.white },
  count: { fontSize: 13, fontWeight: '800', color: colors.muted, marginHorizontal: 16, marginTop: 8, textAlign: 'right' },
  loader: { marginTop: 40 },
  error: { color: colors.danger, textAlign: 'center', marginTop: 40 },
  list: { padding: 16, paddingTop: 8, paddingBottom: 32 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40 },
});
