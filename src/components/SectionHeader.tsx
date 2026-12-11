import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, type } from '../lib/theme';

interface Props {
  title: string;
  /** Optional count shown after the title, e.g. "14". */
  count?: number;
  /** Optional "عرض الكل" action. */
  onSeeAll?: () => void;
}

/**
 * One section header for the whole app: gold start bar (same as the
 * transport screen), 20/800 title, optional count and "عرض الكل" link.
 */
export function SectionHeader({ title, count, onSeeAll }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.title} numberOfLines={1}>
        {title}
        {count != null ? <Text style={styles.count}> · {count}</Text> : null}
      </Text>
      {onSeeAll ? (
        <Pressable onPress={onSeeAll} hitSlop={8}>
          <Text style={styles.seeAll}>عرض الكل ←</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    borderStartWidth: 4,
    borderStartColor: colors.gold,
    paddingStart: 10,
    marginBottom: 12,
  },
  title: {
    flex: 1,
    fontSize: type.section,
    fontWeight: '800',
    color: colors.ink,
    textAlign: 'right',
  },
  count: { fontSize: 14, fontWeight: '800', color: colors.muted },
  seeAll: { fontSize: 13, fontWeight: '800', color: colors.tealDark },
});
