// Loading state: skeleton rows built on the existing Skeleton component
// (src/components/Skeleton.tsx — SkeletonBlock / SkeletonCard). No shimmer,
// matching the rest of the app.

import { StyleSheet, View } from 'react-native';
import { SkeletonCard } from './Skeleton';

interface Props {
  /** Number of skeleton cards to show. */
  rows?: number;
}

export function LoadingState({ rows = 3 }: Props) {
  return (
    <View style={styles.wrap} accessibilityLabel="جارٍ التحميل">
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
});
