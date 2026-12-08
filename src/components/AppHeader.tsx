// Shared app header — the adopted Port Said Hub logo mark + screen title,
// used as the native header title on every tab and stack screen.
//
// The mark is the adopted logo's emblem (lighthouse + sun + Suez Canal
// Authority building + ship + phone with map pin), cropped only — the
// artwork is NOT recolored or altered. Its cream paper background is kept
// and the square is shown with rounded corners, so it reads as a badge
// on the dark navy header (#071E4A).
import { Image, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/lib/theme';
import { LOGO_MARK_URI } from '@/lib/logoImage';

interface Props {
  /** Screen title shown next to the logo (white on the navy header). */
  title: string;
}

export function AppHeader({ title }: Props) {
  return (
    <View style={styles.row}>
      <Image source={{ uri: LOGO_MARK_URI }} style={styles.logo} accessibilityLabel="Port Said Hub" />
      <Text style={styles.title} numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 36, height: 36, borderRadius: 9 },
  title: { fontSize: 17, fontWeight: '800', color: colors.white },
});
