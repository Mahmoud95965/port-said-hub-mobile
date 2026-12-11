import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { CATEGORIES, categoryTint, colors, radius, shadows, type CategoryCode } from '../lib/theme';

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
            style={({ pressed }) => [
              styles.tile,
              { backgroundColor: categoryTint(cat) },
              pressed && styles.pressed,
            ]}>
            <View style={[styles.iconBox, { backgroundColor: cat.color }]}>
              <FontAwesome5 name={cat.icon} size={22} color={colors.white} solid />
            </View>
            <Text style={styles.label} numberOfLines={2}>
              {cat.title}
            </Text>
            {count != null ? <Text style={styles.count}>{count} مكان</Text> : null}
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
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 16,
    paddingHorizontal: 6,
    alignItems: 'center',
    marginBottom: 12,
    ...shadows.card,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  label: { fontSize: 13, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  count: { fontSize: 11, fontWeight: '700', color: colors.muted, marginTop: 2, textAlign: 'center' },
});
