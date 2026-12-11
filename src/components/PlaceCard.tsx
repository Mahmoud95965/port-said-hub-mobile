import { Pressable, StyleSheet, Text, View } from 'react-native';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { LinearGradient } from 'expo-linear-gradient';
import { categoryByCode, colors, radius, shadows, type } from '../lib/theme';
import type { Place } from '../lib/types';

interface Props {
  place: Place;
  onPress: (place: Place) => void;
  /** True when the place has a live offer in the offers table (+90 today). */
  hasOffer?: boolean;
}

/**
 * List card (116 high): gradient thumb with a faint icon watermark,
 * name + one-line snippet, area chip + gold rating pill.
 *
 * NOTE: there is deliberately NO per-place discount badge here. The old
 * `discount_percent` column was a fake 10% on every place; the column
 * was zeroed in the database and this UI never renders it again. A real
 * offer shows as the gold "عرض" dot and as the linked offer chip on the
 * place page.
 */
export function PlaceCard({ place, onPress, hasOffer }: Props) {
  const cat = categoryByCode(place.cat);
  const catColor = cat?.color ?? colors.navy;
  const gradient: readonly [string, string] = cat?.gradient ?? [colors.navy, colors.navyDeep];
  return (
    <Pressable
      onPress={() => onPress(place)}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.thumb}>
        <FontAwesome5
          name={cat?.icon ?? 'map-marker-alt'}
          size={38}
          color="rgba(255,255,255,0.55)"
          solid
        />
      </LinearGradient>
      <View style={styles.body}>
        <View style={styles.nameRow}>
          <Text style={styles.name} numberOfLines={1}>
            {place.name}
          </Text>
          {hasOffer ? <View style={styles.offerDot} /> : null}
        </View>
        <Text style={styles.snippet} numberOfLines={1}>
          {place.description || cat?.title || place.cat}
        </Text>
        <View style={styles.bottomRow}>
          <View style={[styles.areaChip, { backgroundColor: catColor + '1F' }]}>
            <Text style={[styles.areaChipText, { color: catColor }]} numberOfLines={1}>
              {place.area}
            </Text>
          </View>
          {place.rating != null ? (
            <View style={styles.ratingPill}>
              <Text style={styles.ratingPillText} numberOfLines={1}>
                ★ {place.rating.toFixed(1)}
                {place.reviewsCount != null ? ` (${place.reviewsCount})` : ''}
              </Text>
            </View>
          ) : (
            <Text style={styles.noRating} numberOfLines={1}>
              لا يوجد تقييم بعد
            </Text>
          )}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 116,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 12,
    ...shadows.card,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  thumb: {
    width: 76,
    height: 76,
    borderRadius: radius.thumb,
    alignItems: 'center',
    justifyContent: 'center',
    marginEnd: 12,
    overflow: 'hidden',
  },
  body: { flex: 1, justifyContent: 'center' },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  name: {
    flex: 1,
    fontSize: type.placeName,
    fontWeight: '800',
    color: colors.ink,
    textAlign: 'right',
  },
  offerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.gold,
    flexShrink: 0,
  },
  snippet: { fontSize: 13, color: colors.muted, marginTop: 2, textAlign: 'right' },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  areaChip: {
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexShrink: 1,
  },
  areaChipText: { fontSize: 11, fontWeight: '800' },
  ratingPill: {
    backgroundColor: colors.goldSoft,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexShrink: 0,
  },
  ratingPillText: { fontSize: 12, fontWeight: '800', color: colors.navyDeep },
  noRating: { fontSize: 12, color: colors.muted, textAlign: 'right', flexShrink: 0 },
});
