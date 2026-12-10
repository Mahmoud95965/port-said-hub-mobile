import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { categoryByCode, colors, shadows } from '../lib/theme';
import type { Place } from '../lib/types';

interface Props {
  place: Place;
  onPress: (place: Place) => void;
}

export function PlaceCard({ place, onPress }: Props) {
  const cat = categoryByCode(place.cat);
  const catColor = cat?.color ?? colors.navy;
  return (
    <Pressable
      onPress={() => onPress(place)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.thumb, { backgroundColor: catColor }]}>
        <FontAwesome5 name={cat?.icon ?? 'map-marker-alt'} size={26} color={colors.white} solid />
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={styles.snippet} numberOfLines={1}>
          {place.description || cat?.title || place.cat}
        </Text>
        <View style={styles.bottomRow}>
          <View style={[styles.areaChip, { backgroundColor: catColor + '1A' }]}>
            <Text style={[styles.areaChipText, { color: catColor }]} numberOfLines={1}>
              {place.area}
            </Text>
          </View>
          {place.rating != null ? (
            <Text style={styles.rating} numberOfLines={1}>
              <Text style={styles.star}>★</Text> {place.rating.toFixed(1)}
              {place.reviewsCount != null ? ` (${place.reviewsCount})` : ''}
            </Text>
          ) : (
            <Text style={styles.noRating} numberOfLines={1}>
              لا يوجد تقييم بعد
            </Text>
          )}
        </View>
      </View>
      {place.discount > 0 ? (
        <View style={styles.discount}>
          <Text style={styles.discountText}>خصم {place.discount}%</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 108,
    backgroundColor: colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 12,
    ...shadows.card,
  },
  pressed: { opacity: 0.7 },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginEnd: 12,
  },
  body: { flex: 1, justifyContent: 'center' },
  name: { fontSize: 16, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  snippet: { fontSize: 13, color: colors.muted, marginTop: 2, textAlign: 'right' },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 },
  areaChip: {
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexShrink: 1,
  },
  areaChipText: { fontSize: 11, fontWeight: '800' },
  rating: { fontSize: 13, fontWeight: '700', color: colors.ink, textAlign: 'right', flexShrink: 0 },
  noRating: { fontSize: 12, color: colors.muted, textAlign: 'right', flexShrink: 0 },
  star: { color: colors.star },
  discount: {
    backgroundColor: colors.gold,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginStart: 8,
    flexShrink: 0,
  },
  discountText: { fontSize: 12, fontWeight: '900', color: colors.navyDeep },
});
