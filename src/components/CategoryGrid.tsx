import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { CATEGORIES, colors, radius, shadows, type Category, type CategoryCode } from '../lib/theme';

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
  // Round-4 bento: 2 columns (8 tiles = 4 full rows, so the last row
  // can never have an empty slot again) and the biggest category by
  // live count spans the full width as a feature tile. No fake 9th
  // tile — the feature tile is simply the largest real category.
  const featured: Category | undefined = visible[0];
  const rest = visible.slice(1);
  return (
    <View style={styles.grid}>
      {featured ? (
        <Pressable
          key={featured.code}
          onPress={() => onSelect(featured.code)}
          style={({ pressed }) => [styles.tileFeatured, pressed && styles.pressed]}>
          <LinearGradient
            colors={[...featured.gradient]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.tileGradientFeatured}>
            <FontAwesome5 name={featured.icon} size={40} color={colors.white} solid />
            <View style={styles.featuredText}>
              <Text style={styles.labelFeatured} numberOfLines={1}>
                {featured.title}
              </Text>
              {counts?.[featured.code] != null ? (
                <View style={styles.countPill}>
                  <Text style={styles.countPillText}>{counts[featured.code]} مكان</Text>
                </View>
              ) : null}
            </View>
          </LinearGradient>
        </Pressable>
      ) : null}
      {rest.map((cat) => {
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
              <FontAwesome5 name={cat.icon} size={36} color={colors.white} solid />
              <Text style={styles.label} numberOfLines={2}>
                {cat.title}
              </Text>
              {count != null ? (
                <View style={styles.countPill}>
                  <Text style={styles.countPillText}>{count} مكان</Text>
                </View>
              ) : null}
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
    width: '48%',
    borderRadius: radius.card,
    overflow: 'hidden',
    marginBottom: 12,
    ...shadows.card,
  },
  tileFeatured: {
    width: '100%',
    borderRadius: radius.card,
    overflow: 'hidden',
    marginBottom: 12,
    ...shadows.raised,
  },
  pressed: { transform: [{ scale: 0.97 }] },
  tileGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 6,
    gap: 8,
  },
  tileGradientFeatured: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 18,
    paddingHorizontal: 18,
  },
  featuredText: { flex: 1, alignItems: 'flex-start', gap: 6 },
  label: { fontSize: 14, fontWeight: '800', color: colors.white, textAlign: 'center', lineHeight: 18 },
  labelFeatured: { fontSize: 18, fontWeight: '900', color: colors.white, textAlign: 'right' },
  countPill: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  countPillText: { fontSize: 11, fontWeight: '800', color: colors.white },
});
