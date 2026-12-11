import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, radius } from '../lib/theme';

/** Plain loading blocks (no shimmer) shown while lists load. */
export function SkeletonBlock({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.block, style]} />;
}

/** Placeholder for one list PlaceCard (116 high). */
export function SkeletonCard() {
  return <SkeletonBlock style={styles.card} />;
}

/** Placeholder for one horizontal rail card (160 wide). */
export function SkeletonRail() {
  return (
    <View style={styles.rail}>
      <SkeletonBlock style={styles.railThumb} />
      <SkeletonBlock style={styles.railLine} />
      <SkeletonBlock style={[styles.railLine, styles.railLineShort]} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { backgroundColor: colors.skeleton, borderRadius: radius.thumb },
  card: { height: 116, borderRadius: radius.card, marginBottom: 12 },
  rail: { width: 160, marginEnd: 12 },
  railThumb: { height: 96, borderRadius: radius.card },
  railLine: { height: 14, marginTop: 10, borderRadius: 7 },
  railLineShort: { width: '60%' },
});
