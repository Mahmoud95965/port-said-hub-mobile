import { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { RailCard } from '@/components/RailCard';
import { SectionHeader } from '@/components/SectionHeader';
import { SkeletonBlock } from '@/components/Skeleton';
import { fetchPlaceById, fetchPlaces, sortPlaces } from '@/lib/places';
import { fetchOffers, type Offer } from '@/lib/offers';
import { categoryByCode, colors, radius, shadows } from '@/lib/theme';
import { fallbackNetwork, formatDistanceKm, nearestStop } from '@/lib/transit';
import type { Place } from '@/lib/types';

export default function PlaceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [similar, setSimilar] = useState<Place[]>([]);
  const [descExpanded, setDescExpanded] = useState(false);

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

  // Similar places: same category, best rated first, without this place.
  useEffect(() => {
    if (!place) return;
    let cancelled = false;
    fetchPlaces(200)
      .then((all) => {
        if (cancelled) return;
        setSimilar(
          sortPlaces(
            all.filter((p) => p.cat === place.cat && p.id !== place.id),
            'top',
          ).slice(0, 5),
        );
      })
      .catch(() => {
        if (!cancelled) setSimilar([]);
      });
    return () => {
      cancelled = true;
    };
  }, [place]);

  // Nearest microbus stop — real documented stop coordinates (offline
  // fallback network, same data as the transport screen).
  const transitNetwork = useMemo(() => fallbackNetwork(), []);
  const nearest = useMemo(() => {
    if (!place || place.lat === 0 || place.lon === 0) return null;
    return nearestStop(place.lat, place.lon, transitNetwork.stopsByName);
  }, [place, transitNetwork]);

  if (loading) {
    return (
      <View style={styles.center}>
        <View style={styles.loadingBox}>
          <SkeletonBlock style={styles.loadingHero} />
          <SkeletonBlock style={styles.loadingLine} />
          <SkeletonBlock style={[styles.loadingLine, styles.loadingLineShort]} />
        </View>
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
  const gradient: readonly [string, string] = cat?.gradient ?? [colors.navy, colors.navyDeep];
  const longDesc = (place.description?.length ?? 0) > 220;
  const hasActions = Boolean(place.phone || place.mapsUrl);

  return (
    <View style={styles.root}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <FontAwesome5
            name={cat?.icon ?? 'map-marker-alt'}
            size={120}
            color="rgba(255,255,255,0.14)"
            solid
            style={styles.heroWatermark}
          />
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>
              {cat?.title ?? place.cat}
              {place.typeAr ? ` · ${place.typeAr}` : ''}
            </Text>
          </View>
          <Text style={styles.name}>{place.name}</Text>
          <Text style={styles.area}>{place.area}</Text>
          {place.rating != null ? (
            <View style={styles.ratingPill}>
              <Text style={styles.ratingPillText}>
                ★ {place.rating.toFixed(1)}
                {place.reviewsCount != null ? ` · ${place.reviewsCount} تقييم` : ''}
              </Text>
            </View>
          ) : null}
        </LinearGradient>

        {offer ? (
          <Pressable style={styles.offerChip} onPress={() => router.push(`/offer/${offer.id}`)}>
            <FontAwesome5 name="percent" size={14} color={colors.navyDeep} solid />
            <Text style={styles.offerChipText} numberOfLines={1}>
              عرض: {offer.title_ar}
            </Text>
            <FontAwesome5 name="chevron-left" size={12} color={colors.navyDeep} solid />
          </Pressable>
        ) : null}

        {place.description ? (
          <>
            <SectionHeader title="نبذة عن المكان" />
            <Text style={styles.description} numberOfLines={longDesc && !descExpanded ? 3 : undefined}>
              {place.description}
            </Text>
            {longDesc ? (
              <Pressable onPress={() => setDescExpanded(!descExpanded)} hitSlop={8}>
                <Text style={styles.moreLink}>{descExpanded ? 'عرض أقل ↑' : 'عرض المزيد ↓'}</Text>
              </Pressable>
            ) : null}
          </>
        ) : null}

        <SectionHeader title="التقييم" />
        <View style={styles.ratingCard}>
          {place.rating != null ? (
            <>
              <Text style={styles.ratingBig}>{place.rating.toFixed(1)}</Text>
              <Text style={styles.ratingOf}>من 5</Text>
              <Text style={styles.ratingCount}>
                {place.reviewsCount != null ? `${place.reviewsCount} تقييم على Google` : 'تقييم على Google'}
              </Text>
            </>
          ) : (
            <Text style={styles.noRating}>لا يوجد تقييم بعد</Text>
          )}
        </View>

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

        {nearest ? (
          <>
            <SectionHeader title="أقرب محطة" />
            <View style={styles.stopCard}>
              <FontAwesome5 name="bus" size={18} color={colors.navy} solid />
              <View style={styles.stopText}>
                <Text style={styles.stopName}>{nearest.name}</Text>
                <Text style={styles.stopMeta}>
                  على بعد {formatDistanceKm(nearest.distanceKm)}
                  {transitNetwork.stopsByName[nearest.name]?.district
                    ? ` · ${transitNetwork.stopsByName[nearest.name]?.district}`
                    : ''}
                </Text>
              </View>
              <Pressable
                style={styles.stopLink}
                onPress={() => router.push('/transport')}
                hitSlop={8}>
                <Text style={styles.stopLinkText}>خطط رحلة ←</Text>
              </Pressable>
            </View>
          </>
        ) : null}

        {similar.length > 0 ? (
          <>
            <SectionHeader title="أماكن شبهه" />
            <FlatList
              horizontal
              data={similar}
              keyExtractor={(item) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.rail}
              renderItem={({ item }) => (
                <RailCard place={item} onPress={(p) => router.push(`/place/${p.id}`)} />
              )}
            />
          </>
        ) : null}
      </ScrollView>

      {hasActions ? (
        <View style={styles.bottomBar}>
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
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  container: { flex: 1 },
  content: { padding: 16, paddingBottom: 110 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
  error: { color: colors.danger, fontSize: 15 },
  loadingBox: { width: '100%', padding: 16, gap: 12 },
  loadingHero: { height: 180, borderRadius: radius.card },
  loadingLine: { height: 16, borderRadius: 8 },
  loadingLineShort: { width: '60%' },
  hero: {
    borderRadius: radius.card,
    padding: 18,
    marginBottom: 16,
    overflow: 'hidden',
    ...shadows.raised,
  },
  heroWatermark: { position: 'absolute', end: -10, bottom: -18 },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginBottom: 12,
  },
  heroBadgeText: { fontSize: 13, fontWeight: '900', color: colors.navyDeep },
  name: { fontSize: 26, fontWeight: '900', color: colors.white, textAlign: 'right', lineHeight: 34 },
  area: { fontSize: 15, color: 'rgba(255,255,255,0.85)', marginTop: 4, textAlign: 'right' },
  ratingPill: {
    alignSelf: 'flex-start',
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginTop: 12,
  },
  ratingPillText: { fontSize: 14, fontWeight: '900', color: colors.navyDeep },
  offerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.gold,
    borderRadius: radius.thumb,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
    ...shadows.card,
  },
  offerChipText: { flex: 1, fontSize: 14, fontWeight: '900', color: colors.navyDeep, textAlign: 'right' },
  description: { fontSize: 15, color: colors.ink, lineHeight: 26, textAlign: 'right', marginBottom: 6 },
  moreLink: { fontSize: 13, fontWeight: '800', color: colors.tealDark, textAlign: 'right', marginBottom: 8 },
  ratingCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    ...shadows.card,
  },
  ratingBig: { fontSize: 40, fontWeight: '900', color: colors.ink },
  ratingOf: { fontSize: 13, color: colors.muted, marginTop: 2 },
  ratingCount: { fontSize: 14, fontWeight: '700', color: colors.tealDark, marginTop: 6 },
  noRating: { fontSize: 15, color: colors.muted },
  infoCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.thumb,
    padding: 14,
    marginBottom: 16,
    gap: 12,
    ...shadows.card,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowText: { fontSize: 14, color: colors.ink, flex: 1, textAlign: 'right', lineHeight: 20 },
  stopCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radius.card,
    padding: 14,
    marginBottom: 16,
    ...shadows.card,
  },
  stopText: { flex: 1 },
  stopName: { fontSize: 15, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  stopMeta: { fontSize: 12, color: colors.muted, marginTop: 2, textAlign: 'right' },
  stopLink: { flexShrink: 0 },
  stopLinkText: { fontSize: 13, fontWeight: '800', color: colors.tealDark },
  rail: { paddingBottom: 4, marginBottom: 8 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radius.thumb,
    paddingVertical: 15,
    ...shadows.card,
  },
  callButton: { backgroundColor: colors.teal },
  dirButton: { backgroundColor: colors.navy },
  buttonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
});
