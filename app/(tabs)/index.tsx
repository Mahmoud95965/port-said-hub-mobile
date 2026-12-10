import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { CategoryGrid } from '@/components/CategoryGrid';
import { PlaceCard } from '@/components/PlaceCard';
import { fetchPlaces } from '@/lib/places';
import { colors, shadows, type CategoryCode } from '@/lib/theme';
import { LOGO_MARK_URI } from '@/lib/logoImage';
import type { Place } from '@/lib/types';

export default function HomeScreen() {
  const [places, setPlaces] = useState<Place[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchPlaces(60);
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
    fetchPlaces(60)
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

  return (
    <FlatList
      data={places}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      ListHeaderComponent={
        <>
          <View style={styles.hero}>
            <Image source={{ uri: LOGO_MARK_URI }} style={styles.heroLogo} />
            <View style={styles.heroText}>
              <Text style={styles.heroTitle}>بورسعيد هب</Text>
              <Text style={styles.heroSubtitle}>دليلك لبورسعيد — أماكن، مطاعم، عروض ومواصلات</Text>
            </View>
          </View>
          <Text style={styles.sectionTitle}>التصنيفات</Text>
          <CategoryGrid onSelect={openCategory} />
          <Text style={styles.sectionTitle}>أحدث الأماكن</Text>
          {loading ? <ActivityIndicator size="large" color={colors.gold} style={styles.loader} /> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </>
      }
      renderItem={({ item }) => (
        <PlaceCard place={item} onPress={(p) => router.push(`/place/${p.id}`)} />
      )}
      ListEmptyComponent={
        !loading && !error ? <Text style={styles.empty}>لا توجد أماكن حاليًا</Text> : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, paddingBottom: 32 },
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: colors.navyDeep,
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
    ...shadows.raised,
  },
  heroLogo: { width: 64, height: 64, borderRadius: 16 },
  heroText: { flex: 1 },
  heroTitle: { fontSize: 28, fontWeight: '900', color: colors.white, textAlign: 'right' },
  heroSubtitle: { fontSize: 14, color: colors.goldLight, marginTop: 4, textAlign: 'right', lineHeight: 20 },
  loader: { marginVertical: 20 },
  sectionTitle: { fontSize: 19, fontWeight: '800', color: colors.ink, marginBottom: 12, textAlign: 'right' },
  error: { color: colors.danger, textAlign: 'center', marginVertical: 12 },
  empty: { color: colors.muted, textAlign: 'center', marginVertical: 20 },
});
