// One section header for the whole app: gold start bar, 20/extraBold
// title, optional count and "عرض الكل" action.
// (Rewrite of the existing SectionHeader — same props interface, now on
// the redesign v2 tokens.)

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/lib/theme';

interface Props {
  title: string;
  /** Optional count shown after the title, e.g. "14". */
  count?: number;
  /** Optional "عرض الكل" action. */
  onSeeAll?: () => void;
}

export function SectionHeader({ title, count, onSeeAll }: Props) {
  return (
    <View style={styles.row}>
      <Text style={styles.title} numberOfLines={1}>
        {title}
        {count != null ? <Text style={styles.count}> · {count}</Text> : null}
      </Text>
      {onSeeAll ? (
        <Pressable onPress={onSeeAll} hitSlop={8} style={styles.seeAllButton}>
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
    fontSize: 20,
    fontFamily: fonts.extraBold,
    color: colors.text,
    textAlign: 'right',
  },
  count: { fontSize: 14, fontFamily: fonts.extraBold, color: colors.textSecondary },
  seeAllButton: { minHeight: 44, justifyContent: 'center' },
  seeAll: { fontSize: 13, fontFamily: fonts.extraBold, color: colors.primaryDeep },
});
