import { StyleSheet, Text, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { colors } from '@/lib/theme';

// Stage 1 placeholder — the real offers screen (live offers + QR claim)
// lands in stage 2. Nothing here is faked: no offers are shown.
export default function OffersScreen() {
  return (
    <View style={styles.container}>
      <FontAwesome5 name="percent" size={44} color={colors.gold} solid />
      <Text style={styles.title}>العروض والخصومات</Text>
      <Text style={styles.body}>
        هنا هتظهر عروض المحلات والخصومات، وتقدر تطالب بالعرض بمسح الـ QR من المحل.
      </Text>
      <Text style={styles.note}>قريبًا في المرحلة الثانية — العروض + مسح QR للمطالبة بالعرض.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: { fontSize: 22, fontWeight: '800', color: colors.ink, marginTop: 16, marginBottom: 8 },
  body: { fontSize: 15, color: colors.muted, textAlign: 'center', lineHeight: 24 },
  note: { fontSize: 13, color: colors.ink, textAlign: 'center', marginTop: 20, fontWeight: '700' },
});
