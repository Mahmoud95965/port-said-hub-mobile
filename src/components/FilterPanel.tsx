// Explore filter panel (bottom sheet): category picker, sort picker and
// an offers-only toggle. Sort values are PlaceSort ('newest' | 'top' |
// 'most') — the same values Explore's sortPlaces() understands.
// `selectedCat` null means "كل التصنيفات".

import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { colors, fonts, radii, spacing } from '@/lib/theme';
import type { PlaceSort } from '@/lib/places';
import { BottomSheet } from './BottomSheet';

export interface FilterCategory {
  code: string;
  label: string;
  count: number;
}

export const SORT_OPTIONS: { value: PlaceSort; label: string }[] = [
  { value: 'newest', label: 'الأحدث' },
  { value: 'top', label: 'الأعلى تقييماً' },
  { value: 'most', label: 'الأكثر تقييماً' },
];

interface Props {
  visible: boolean;
  onClose: () => void;
  categories: FilterCategory[];
  selectedCat: string | null;
  onSelectCat: (code: string | null) => void;
  sort: PlaceSort | null;
  onSelectSort: (sort: PlaceSort) => void;
  onlyOffers: boolean;
  onToggleOffers: (value: boolean) => void;
}

export function FilterPanel({
  visible,
  onClose,
  categories,
  selectedCat,
  onSelectCat,
  sort,
  onSelectSort,
  onlyOffers,
  onToggleOffers,
}: Props) {
  return (
    <BottomSheet visible={visible} onClose={onClose} title="تصفية النتائج">
      <Text style={styles.sectionLabel}>التصنيف</Text>
      <View style={styles.chips}>
        <FilterChip
          label="كل التصنيفات"
          selected={selectedCat === null}
          onPress={() => onSelectCat(null)}
        />
        {categories.map((cat) => (
          <FilterChip
            key={cat.code}
            label={`${cat.label} (${cat.count})`}
            selected={selectedCat === cat.code}
            onPress={() => onSelectCat(cat.code)}
          />
        ))}
      </View>

      <Text style={styles.sectionLabel}>الترتيب</Text>
      <View style={styles.options}>
        {SORT_OPTIONS.map((option) => (
          <Pressable
            key={option.value}
            onPress={() => onSelectSort(option.value)}
            style={({ pressed }) => [styles.optionRow, pressed && styles.pressed]}>
            <Text style={[styles.optionLabel, sort === option.value && styles.optionLabelSelected]}>
              {option.label}
            </Text>
            {sort === option.value ? <Check size={20} color={colors.primary} /> : null}
          </Pressable>
        ))}
      </View>

      <View style={styles.toggleRow}>
        <Text style={styles.optionLabel}>العروض بس</Text>
        <Switch
          value={onlyOffers}
          onValueChange={onToggleOffers}
          trackColor={{ false: colors.border, true: colors.primary }}
          thumbColor={colors.white}
        />
      </View>
    </BottomSheet>
  );
}

function FilterChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && styles.chipSelected, pressed && styles.pressed]}
      accessibilityRole="button">
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  sectionLabel: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, marginTop: spacing.lg, marginBottom: spacing.sm },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  chipSelected: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 14, fontFamily: fonts.medium, color: colors.text },
  chipTextSelected: { color: colors.white, fontFamily: fonts.bold },
  options: { gap: 4 },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
  },
  optionLabel: { fontSize: 15, fontFamily: fonts.regular, color: colors.text },
  optionLabelSelected: { fontFamily: fonts.bold, color: colors.primaryDeep },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    marginTop: spacing.lg,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  pressed: { opacity: 0.7 },
});
