import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { CATEGORIES, colors, shadows, type CategoryCode } from '../lib/theme';

interface Props {
  onSelect: (code: CategoryCode) => void;
}

export function CategoryGrid({ onSelect }: Props) {
  // Tiles with no places behind them stay hidden: 'explore' and 'housing'
  // have 0 places, and 'offers' / 'bus' are tabs, not place categories.
  // Category data itself is untouched; hidden tiles come back when the
  // data does (e.g. housing once real housing data exists).
  const hidden: CategoryCode[] = ['explore', 'housing', 'offers', 'bus'];
  return (
    <View style={styles.grid}>
      {CATEGORIES.filter((cat) => !hidden.includes(cat.code)).map((cat) => (
        <Pressable
          key={cat.code}
          onPress={() => onSelect(cat.code)}
          style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
          <View style={[styles.iconBox, { backgroundColor: cat.color + '1A' }]}>
            <FontAwesome5 name={cat.icon} size={22} color={cat.color} solid />
          </View>
          <Text style={styles.label} numberOfLines={2}>
            {cat.title}
          </Text>
        </Pressable>
      ))}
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
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 16,
    paddingHorizontal: 6,
    alignItems: 'center',
    marginBottom: 12,
    ...shadows.card,
  },
  pressed: { opacity: 0.7 },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  label: { fontSize: 13, fontWeight: '800', color: colors.ink, textAlign: 'center' },
});
