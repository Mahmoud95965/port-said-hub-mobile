// Place detail — redesign (redesign-v2). Behaviour preserved from main
// @ efa3ca7: fetchPlaceById, live-offer lookup (fetchOffers matched by
// place_id), similar places (same category, top-rated, max 5), nearest
// microbus stop (offline fallback network), call + directions actions.
// Only real fields render: name, category, area, address, hours, phone,
// description, real Google rating + review count, real offers.
// No favorite toggle and no user-rating submission exist in the current
// code (no backend for either), so none was added — the rating shown is
// the place's real Google rating, display only.

import { useEffect, useMemo, useState } from 'react';
import type { JSX } from 'react';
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
import { LinearGradient } from 'expo-linear-gradient';
import {
  Bus,
  Clock,
  MapPin,
  Navigation,
  Percent,
  Phone,
  Star,
} from 'lucide-react-native';
import { RailCard } from '@/components/RailCard';
import { SectionHeader } from '@/components/SectionHeader';
import { LoadingState } from '@/components/LoadingState';
import { ErrorState } from '@/components/ErrorState';
import { fetchPlaceById, fetchPlaces, sortPlaces } from '@/lib/places';
import { fetchOffers, type Offer } from '@/lib/offers';
import { categoryByCode, colors, fonts, radii, spacing } from '@/lib/theme';
import { fallbackNetwork, formatDistanceKm, nearestStop } from '@/lib/transit';
import type { Place } from '@/lib/types';

export default function PlaceDetailScreen(): JSX.Element {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [place, setPlace] = useState<Place | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [similar, setSimilar] = useState<Place[]>([]);
  const [descExpanded, setDescExpanded] = useState<boolean>(false);

  useEffect(() => {
    if (!id) return;
    fetchPlaceById(id)
      .then((data: Place | null) => {
        setPlace(data);
        if (!data) setError('المكان غير موجود');
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'تعذر تحميل المكان'))
      .finally(() => setLoading(false));
  }, [id]);

  // A live offer for this place (if any) — optional on this screen, so a
  // failed offers load just hides the chip instead of erroring the page.
  useEffect(() => {
    if (!place) return;
    let cancelled = false;
    fetchOffers()
      .then((offers: Offer[]) => {
        if (!cancelled) setOffer(offers.find((o: Offer) => o.place_id === place.id) ?? null);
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
      .then((all: Place[]) => {
        if (cancelled) return;
        setSimilar(
          sortPlaces(
            all.filter((p: Place) => p.cat === place.cat && p.id !== place.id),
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
        <LoadingState />
      </View>
    );
  }
  if (error || !place) {
    return (
      <View style={styles.center}>
        <ErrorState
          title="تعذّر تحميل المكان"
          subtitle={error ?? 'المكان غير موجود'}
          onRetry={() => router.back()}
        />
      </View>
    );
  }

  const cat = categoryByCode(place.cat);
  const gradient: readonly [string, string] = cat?.gradient ?? [colors.primary, colors.primaryDeep];
  const longDesc: boolean = (place.description?.length ?? 0) > 220;
  const hasActions: boolean = Boolean(place.phone || place.mapsUrl);

  return (
    <View style={styles.root}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <LinearGradient
          colors={gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}>
          <View style={styles.heroWatermark}>
            <MapPin size={120} color="rgba(255,255,255,0.22)" />
          </View>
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
              <Star size={14} color={colors.primaryDeep} fill={colors.primaryDeep} />
              <Text style={styles.ratingPillText}>
                {place.rating.toFixed(1)}
                {place.reviewsCount != null ? ` · ${place.reviewsCount} تقييم` : ''}
              </Text>
            </View>
          ) : null}
        </LinearGradient>

        {offer ? (
          <Pressable style={styles.offerChip} onPress={() => router.push(`/offer/${offer.id}`)}>
            <Percent size={14} color={colors.surface} />
            <Text style={styles.offerChipText} numberOfLines={1}>
              عرض: {offer.title_ar}
            </Text>
          </Pressable>
        ) : null}

        {place.description ? (
          <View style={styles.card}>
            <SectionHeader title="نبذة عن المكان" />
            <Text style={styles.description} numberOfLines={longDesc && !descExpanded ? 3 : undefined}>
              {place.description}
            </Text>
            {longDesc ? (
              <Pressable onPress={() => setDescExpanded(!descExpanded)} hitSlop={8}>
                <Text style={styles.moreLink}>{descExpanded ? 'عرض أقل ↑' : 'عرض المزيد ↓'}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.card}>
          <SectionHeader title="التقييم" />
          {place.rating != null ? (
            <View style={styles.ratingBox}>
              <Text style={styles.ratingBig}>{place.rating.toFixed(1)}</Text>
              <Text style={styles.ratingOf}>من 5</Text>
              <Text style={styles.ratingCount}>
                {place.reviewsCount != null ? `${place.reviewsCount} تقييم على Google` : 'تقييم على Google'}
              </Text>
            </View>
          ) : (
            <Text style={styles.noRating}>لا يوجد تقييم بعد</Text>
          )}
        </View>

        {place.address || place.hours || place.phone ? (
          <View style={styles.card}>
            <SectionHeader title="معلومات المكان" />
            {place.address ? (
              <View style={styles.row}>
                <MapPin size={15} color={colors.primary} />
                <Text style={styles.rowText}>{place.address}</Text>
              </View>
            ) : null}
            {place.hours ? (
              <View style={styles.row}>
                <Clock size={15} color={colors.primary} />
                <Text style={styles.rowText}>{place.hours}</Text>
              </View>
            ) : null}
            {place.phone ? (
              <Pressable
                style={styles.row}
                onPress={() => Linking.openURL(`tel:${place.phone!.replace(/\s/g, '')}`)}>
                <Phone size={15} color={colors.primary} />
                <Text style={[styles.rowText, styles.rowLink]}>{place.phone}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        {nearest ? (
          <View style={styles.card}>
            <SectionHeader title="أقرب محطة" />
            <View style={styles.stopRow}>
              <Bus size={18} color={colors.primary} />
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
          </View>
        ) : null}

        {similar.length > 0 ? (
          <>
            <SectionHeader title="أماكن شبهه" />
            <FlatList
              horizontal
              data={similar}
              keyExtractor={(item: Place) => item.id}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.rail}
              renderItem={({ item }: { item: Place }) => (
                <RailCard place={item} onPress={(p: Place) => router.push(`/place/${p.id}`)} />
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
              <Phone size={16} color={colors.surface} />
              <Text style={styles.buttonText}>اتصال</Text>
            </Pressable>
          ) : null}
          {place.mapsUrl ? (
            <Pressable
              style={[styles.button, styles.dirButton]}
              onPress={() => Linking.openURL(place.mapsUrl!)}>
              <Navigation size={16} color={colors.surface} />
              <Text style={styles.buttonText}>الاتجاهات</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: 110 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background, padding: spacing.lg },
  hero: {
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  heroWatermark: { position: 'absolute', end: -10, bottom: -18 },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    marginBottom: spacing.md,
  },
  heroBadgeText: { fontSize: 13, fontFamily: fonts.bold, color: colors.primaryDeep },
  name: { fontSize: 26, fontFamily: fonts.extraBold, color: colors.surface, textAlign: 'right', lineHeight: 34 },
  area: { fontSize: 15, fontFamily: fonts.regular, color: 'rgba(255,255,255,0.85)', marginTop: 4, textAlign: 'right' },
  ratingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: colors.surface,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    marginTop: spacing.md,
  },
  ratingPillText: { fontSize: 14, fontFamily: fonts.bold, color: colors.primaryDeep },
  offerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: spacing.lg,
  },
  offerChipText: { flex: 1, fontSize: 14, fontFamily: fonts.bold, color: colors.surface, textAlign: 'right' },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
  },
  description: { fontSize: 15, fontFamily: fonts.regular, color: colors.text, lineHeight: 26, textAlign: 'right', marginBottom: 6 },
  moreLink: { fontSize: 13, fontFamily: fonts.bold, color: colors.primaryDeep, textAlign: 'right', marginBottom: 8 },
  ratingBox: { alignItems: 'center' },
  ratingBig: { fontSize: 40, fontFamily: fonts.extraBold, color: colors.text },
  ratingOf: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 2 },
  ratingCount: { fontSize: 14, fontFamily: fonts.bold, color: colors.primaryDeep, marginTop: 6 },
  noRating: { fontSize: 15, fontFamily: fonts.regular, color: colors.textSecondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  rowText: { fontSize: 14, fontFamily: fonts.regular, color: colors.text, flex: 1, textAlign: 'right', lineHeight: 20 },
  rowLink: { color: colors.primary, fontFamily: fonts.bold },
  stopRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stopText: { flex: 1 },
  stopName: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  stopMeta: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 2, textAlign: 'right' },
  stopLink: { flexShrink: 0 },
  stopLinkText: { fontSize: 13, fontFamily: fonts.bold, color: colors.primaryDeep },
  rail: { paddingBottom: 4, marginBottom: 8 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: 20,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: radii.md,
    paddingVertical: 15,
  },
  callButton: { backgroundColor: colors.primary },
  dirButton: { backgroundColor: colors.primaryDeep },
  buttonText: { color: colors.surface, fontSize: 15, fontFamily: fonts.bold },
});
