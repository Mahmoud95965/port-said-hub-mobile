import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { fetchPlaceById } from '@/lib/places';
import { categoryByCode, colors } from '@/lib/theme';
import type { Place } from '@/lib/types';

export default function PlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchPlaceById(id)
      .then((data) => {
        setPlace(data);
        if (!data) setError('المكان غير موجود');
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'تعذر تحميل المكان'))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }
  if (error || !place) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error ?? 'المكان غير موجود'}</Text>
      </View>
    );
  }

  const cat = categoryByCode(place.cat);
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.badge, { backgroundColor: (cat?.color ?? colors.navy) + '1A' }]}>
        <Text style={[styles.badgeText, { color: cat?.color ?? colors.navy }]}>
          {cat?.title ?? place.cat}
          {place.typeAr ? ` · ${place.typeAr}` : ''}
        </Text>
      </View>
      <Text style={styles.name}>{place.name}</Text>
      <Text style={styles.area}>{place.area}</Text>
      {place.rating != null ? (
        <Text style={styles.rating}>
          ★ {place.rating.toFixed(1)}
          {place.reviewsCount != null ? ` (${place.reviewsCount} تقييم)` : ''}
        </Text>
      ) : null}
      {place.description ? <Text style={styles.description}>{place.description}</Text> : null}
      {place.address ? (
        <View style={styles.row}>
          <FontAwesome5 name="map-marker-alt" size={15} color={colors.muted} solid />
          <Text style={styles.rowText}>{place.address}</Text>
        </View>
      ) : null}
      {place.hours ? (
        <View style={styles.row}>
          <FontAwesome5 name="clock" size={15} color={colors.muted} solid />
          <Text style={styles.rowText}>{place.hours}</Text>
        </View>
      ) : null}
      {place.discount > 0 ? (
        <View style={styles.offerBox}>
          <Text style={styles.offerText}>خصم {place.discount}% على هذا المكان</Text>
        </View>
      ) : null}
      <View style={styles.actions}>
        {place.phone ? (
          <Pressable
            style={[styles.button, styles.callButton]}
            onPress={() => Linking.openURL(`tel:${place.phone!.replace(/\s/g, '')}`)}>
            <FontAwesome5 name="phone" size={16} color={colors.white} solid />
            <Text style={styles.buttonText}>اتصال</Text>
          </Pressable>
        ) : null}
        {place.mapsUrl ? (
          <Pressable
            style={[styles.button, styles.dirButton]}
            onPress={() => Linking.openURL(place.mapsUrl!)}>
            <FontAwesome5 name="directions" size={16} color={colors.white} solid />
            <Text style={styles.buttonText}>الاتجاهات</Text>
          </Pressable>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
  error: { color: colors.danger, fontSize: 15 },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  badgeText: { fontSize: 13, fontWeight: '800' },
  name: { fontSize: 24, fontWeight: '900', color: colors.ink, marginTop: 12, textAlign: 'left' },
  area: { fontSize: 15, color: colors.muted, marginTop: 4, textAlign: 'left' },
  rating: { fontSize: 15, color: colors.ink, marginTop: 8, textAlign: 'left' },
  description: { fontSize: 15, color: colors.ink, lineHeight: 24, marginTop: 14, textAlign: 'left' },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  rowText: { fontSize: 14, color: colors.ink, marginStart: 8, flex: 1, textAlign: 'left' },
  offerBox: {
    backgroundColor: colors.gold + '33',
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: 14,
    padding: 12,
    marginTop: 16,
  },
  offerText: { fontSize: 15, fontWeight: '800', color: colors.navyDeep, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 14,
    paddingVertical: 13,
  },
  callButton: { backgroundColor: colors.teal },
  dirButton: { backgroundColor: colors.navy },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
});
