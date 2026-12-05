import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { categoryByCode, colors } from '../lib/theme';
import type { Place } from '../lib/types';

interface Props {
  place: Place;
  onPress: (place: Place) => void;
}

export function PlaceCard({ place, onPress }: Props) {
  const cat = categoryByCode(place.cat);
  return (
    <Pressable
      onPress={() => onPress(place)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={[styles.iconBox, { backgroundColor: (cat?.color ?? colors.navy) + '1A' }]}>
        <FontAwesome5 name={cat?.icon ?? 'map-marker-alt'} size={22} color={cat?.color ?? colors.navy} solid />
      </View>
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {place.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {cat?.title ?? place.cat} · {place.area}
        </Text>
        {place.rating != null ? (
          <Text style={styles.rating}>
            ★ {place.rating.toFixed(1)}
            {place.reviewsCount != null ? ` (${place.reviewsCount})` : ''}
          </Text>
        ) : null}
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
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
    marginBottom: 10,
  },
  pressed: { opacity: 0.7 },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginEnd: 12,
  },
  body: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: colors.ink, textAlign: 'left' },
  meta: { fontSize: 13, color: colors.muted, marginTop: 2, textAlign: 'left' },
  rating: { fontSize: 13, color: colors.ink, marginTop: 2, textAlign: 'left' },
  discount: {
    backgroundColor: colors.gold,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  discountText: { fontSize: 12, fontWeight: '800', color: colors.navyDeep },
});
