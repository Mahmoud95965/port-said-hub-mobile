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
import { router, useLocalSearchParams } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { fetchPlaceById } from '@/lib/places';
import { fetchOffers, type Offer } from '@/lib/offers';
import { categoryByCode, colors, shadows } from '@/lib/theme';
import type { Place } from '@/lib/types';

export default function PlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);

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

  // A live offer for this place (if any) — optional on this screen, so a
  // failed offers load just hides the chip instead of erroring the page.
  useEffect(() => {
    if (!place) return;
    let cancelled = false;
    fetchOffers()
      .then((offers) => {
        if (!cancelled) setOffer(offers.find((o) => o.place_id === place.id) ?? null);
      })
      .catch(() => {
        if (!cancelled) setOffer(null);
      });
    return () => {
      cancelled = true;
    };
  }, [place]);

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
  const catColor = cat?.color ?? colors.navy;
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={[styles.hero, { backgroundColor: catColor }]}>
        <View style={styles.heroIcon}>
          <FontAwesome5 name={cat?.icon ?? 'map-marker-alt'} size={30} color={colors.white} solid />
        </View>
        <View style={styles.heroText}>
          <Text style={styles.name}>{place.name}</Text>
          <Text style={styles.area}>{place.area}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {cat?.title ?? place.cat}
            {place.typeAr ? ` · ${place.typeAr}` : ''}
          </Text>
        </View>
      </View>
      {offer ? (
        <Pressable style={styles.offerChip} onPress={() => router.push(`/offer/${offer.id}`)}>
          <FontAwesome5 name="percent" size={14} color={colors.navyDeep} solid />
          <Text style={styles.offerChipText} numberOfLines={1}>
            عرض: {offer.title_ar}
          </Text>
          <FontAwesome5 name="chevron-left" size={12} color={colors.navyDeep} solid />
        </Pressable>
      ) : null}
      <View style={styles.ratingRow}>
        <Text style={styles.star}>★</Text>
        {place.rating != null ? (
          <Text style={styles.ratingText}>
            {place.rating.toFixed(1)}
            {place.reviewsCount != null ? ` (${place.reviewsCount} تقييم)` : ''}
          </Text>
        ) : (
          <Text style={styles.ratingText}>لا يوجد تقييم بعد</Text>
        )}
      </View>
      {place.description ? <Text style={styles.description}>{place.description}</Text> : null}
      {place.address || place.hours ? (
        <View style={styles.infoCard}>
          {place.address ? (
            <View style={styles.row}>
              <FontAwesome5 name="map-marker-alt" size={15} color={colors.teal} solid />
              <Text style={styles.rowText}>{place.address}</Text>
            </View>
          ) : null}
          {place.hours ? (
            <View style={styles.row}>
              <FontAwesome5 name="clock" size={15} color={colors.teal} solid />
              <Text style={styles.rowText}>{place.hours}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      {place.discount > 0 ? (
        <View style={styles.offerBox}>
          <FontAwesome5 name="percent" size={16} color={colors.navyDeep} solid />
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
  content: { padding: 16, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
  error: { color: colors.danger, fontSize: 15 },
  hero: {
    borderRadius: 20,
    padding: 18,
    ...shadows.raised,
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  heroText: { gap: 2 },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 12,
  },
  badgeText: { fontSize: 13, fontWeight: '900', color: colors.navyDeep },
  name: { fontSize: 24, fontWeight: '900', color: colors.white, textAlign: 'right' },
  area: { fontSize: 15, color: 'rgba(255,255,255,0.85)', marginTop: 4, textAlign: 'right' },
  offerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.gold,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: 14,
    ...shadows.card,
  },
  offerChipText: { flex: 1, fontSize: 14, fontWeight: '900', color: colors.navyDeep, textAlign: 'right' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 14 },
  star: { fontSize: 18, color: colors.star },
  ratingText: { fontSize: 15, fontWeight: '800', color: colors.ink },
  description: { fontSize: 15, color: colors.ink, lineHeight: 26, marginTop: 16, textAlign: 'right' },
  infoCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    padding: 14,
    marginTop: 16,
    gap: 12,
    ...shadows.card,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowText: { fontSize: 14, color: colors.ink, flex: 1, textAlign: 'right', lineHeight: 20 },
  offerBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.gold + '33',
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: 16,
    padding: 14,
    marginTop: 16,
  },
  offerText: { fontSize: 15, fontWeight: '900', color: colors.navyDeep, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12, marginTop: 20 },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 16,
    paddingVertical: 15,
    ...shadows.card,
  },
  callButton: { backgroundColor: colors.teal },
  dirButton: { backgroundColor: colors.navy },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
});
