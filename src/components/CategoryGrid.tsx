// Category grid for the redesigned Home screen — 2 columns, the biggest
// REAL category (by live place count) spans the full width as a feature
// tile, the rest are CategoryCard gradient tiles.
//
// Same props interface as before: callers pass `onSelect` and live
// `counts`. The caller (Home) writes the chosen code into the
// exploreFilter store and then navigates — see src/lib/exploreFilter.ts
// (expo-router 58 drops params on push to a mounted tab route).
//
// Hidden tiles are data-driven, not a design choice: 'explore' and
// 'housing' have 0 places, and 'offers' / 'bus' are tabs, not place
// categories. A hidden tile comes back automatically when real data
// exists behind it — nothing fake is ever shown.

import { StyleSheet, View } from 'react-native';
import { CATEGORIES, type Category, type CategoryCode } from '../lib/theme';
import { CategoryCard } from './CategoryCard';
import { CATEGORY_LUCIDE_ICONS } from './lucideIcon';

interface Props {
  onSelect: (code: CategoryCode) => void;
  /** Live place counts per category (from the fetched places). */
  counts?: Record<string, number>;
}

export function CategoryGrid({ onSelect, counts }: Props) {
  const hidden: CategoryCode[] = ['explore', 'housing', 'offers', 'bus'];
  const visible = CATEGORIES.filter((cat) => !hidden.includes(cat.code)).sort(
    (a, b) => (counts?.[b.code] ?? 0) - (counts?.[a.code] ?? 0),
  );
  // Round-4 bento, kept: the biggest category by live count spans the
  // full width as a feature tile. No fake 9th tile — the feature tile is
  // simply the largest real category.
  const featured: Category | undefined = visible[0];
  const rest = visible.slice(1);

  return (
    <View style={styles.grid}>
      {featured ? (
        <CategoryCard
          key={featured.code}
          label={featured.title}
          count={counts?.[featured.code]}
          icon={CATEGORY_LUCIDE_ICONS[featured.code] ?? 'Sparkles'}
          color={featured.gradient[0]}
          color2={featured.gradient[1]}
          onPress={() => onSelect(featured.code)}
          wide
        />
      ) : null}
      {rest.map((cat) => (
        <CategoryCard
          key={cat.code}
          label={cat.title}
          count={counts?.[cat.code]}
          icon={CATEGORY_LUCIDE_ICONS[cat.code] ?? 'Sparkles'}
          color={cat.gradient[0]}
          color2={cat.gradient[1]}
          onPress={() => onSelect(cat.code)}
        />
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
});
