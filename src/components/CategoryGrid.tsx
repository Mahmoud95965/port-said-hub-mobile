import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { CATEGORIES, colors, type CategoryCode } from '../lib/theme';

interface Props {
  onSelect: (code: CategoryCode) => void;
}

export function CategoryGrid({ onSelect }: Props) {
  return (
    <View style={styles.grid}>
      {CATEGORIES.map((cat) => (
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
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    marginBottom: 12,
  },
  pressed: { opacity: 0.7 },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  label: { fontSize: 13, fontWeight: '700', color: colors.ink, textAlign: 'center' },
});
