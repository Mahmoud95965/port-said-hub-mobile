import { Pressable, StyleSheet, Text, View } from 'react-native';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { LinearGradient } from 'expo-linear-gradient';
import { categoryByCode, colors, radius, shadows, type } from '../lib/theme';
import { formatDistanceKm } from '../lib/transit';
import type { Place } from '../lib/types';

interface Props {
  place: Place;
  onPress: (place: Place) => void;
  /** Shown under the area instead of the review count (nearby rail). */
  distanceKm?: number;
}

/**
 * Vertical rail card (180 wide) for the Home rails: gradient thumb with a
 * big faint icon watermark, a floating white rating pill, name (2 lines),
 * area and review count — or the distance when it is a nearby place.
 *
 * Round-4: larger card (180 wide, 120 thumb) for the bold home; the
 * rails snap-scroll (snapToInterval on the FlatList = card + gap).
 */
export function RailCard({ place, onPress, distanceKm }: Props) {
  const cat = categoryByCode(place.cat);
  const gradient: readonly [string, string] = cat?.gradient ?? [colors.navy, colors.navyDeep];
  return (
    <Pressable
      onPress={() => onPress(place)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.thumb}>
        <FontAwesome5
          name={cat?.icon ?? 'map-marker-alt'}
          size={56}
          color="rgba(255,255,255,0.5)"
          solid
        />
        {place.rating != null ? (
          <View style={styles.ratingPill}>
            <Text style={styles.ratingPillText}>★ {place.rating.toFixed(1)}</Text>
          </View>
        ) : null}
      </LinearGradient>
      <Text style={styles.name} numberOfLines={2}>
        {place.name}
      </Text>
      <Text style={styles.meta} numberOfLines={1}>
        {place.area}
        {distanceKm != null
          ? ` · على بعد ${formatDistanceKm(distanceKm)}`
          : place.reviewsCount != null
            ? ` · ${place.reviewsCount} تقييم`
            : ''}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 180,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 10,
    marginEnd: 12,
    ...shadows.card,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  thumb: {
    height: 120,
    borderRadius: radius.thumb,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  ratingPill: {
    position: 'absolute',
    top: 8,
    start: 8,
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  ratingPillText: { fontSize: 12, fontWeight: '900', color: colors.navyDeep },
  name: {
    fontSize: type.placeName,
    fontWeight: '800',
    color: colors.ink,
    textAlign: 'right',
    marginTop: 10,
    lineHeight: 22,
  },
  meta: { fontSize: type.caption, color: colors.muted, marginTop: 4, textAlign: 'right' },
});
