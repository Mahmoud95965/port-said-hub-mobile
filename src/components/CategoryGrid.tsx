import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CATEGORIES, colors, radius, shadows, type CategoryCode } from '../lib/theme';

interface Props {
  onSelect: (code: CategoryCode) => void;
  /** Live place counts per category (from the fetched places). */
  counts?: Record<string, number>;
}

export function CategoryGrid({ onSelect, counts }: Props) {
  // Tiles with no places behind them stay hidden: 'explore' and 'housing'
  // have 0 places, and 'offers' / 'bus' are tabs, not place categories.
  // Category data itself is untouched; hidden tiles come back when the
  // data does (e.g. housing once real housing data exists).
  const hidden: CategoryCode[] = ['explore', 'housing', 'offers', 'bus'];
  const visible = CATEGORIES.filter((cat) => !hidden.includes(cat.code)).sort(
    (a, b) => (counts?.[b.code] ?? 0) - (counts?.[a.code] ?? 0),
  );
  return (
    <View style={styles.grid}>
      {visible.map((cat) => {
        const count = counts?.[cat.code];
        return (
          <Pressable
            key={cat.code}
            onPress={() => onSelect(cat.code)}
            style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
            {/* Round-3: ONE flat gradient tile — the icon sits directly on
                the gradient. The old tinted tile with a pale frame read as a
                broken nested white box on real phones; there is no inner
                box here at all. */}
            <LinearGradient
              colors={[...cat.gradient]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.tileGradient}>
              <FontAwesome5 name={cat.icon} size={30} color={colors.white} solid />
              <Text style={styles.label} numberOfLines={2}>
                {cat.title}
              </Text>
              {count != null ? <Text style={styles.count}>{count} مكان</Text> : null}
            </LinearGradient>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  tile: {
    width: '31%',
    borderRadius: radius.card,
    overflow: 'hidden',
    marginBottom: 12,
    ...shadows.card,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  tileGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 6,
    gap: 6,
  },
  label: { fontSize: 14, fontWeight: '800', color: colors.white, textAlign: 'center', lineHeight: 18 },
  count: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.85)', textAlign: 'center' },
});
