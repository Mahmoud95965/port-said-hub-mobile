import { StyleSheet, Text, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { colors } from '@/lib/theme';

// Stage 1 placeholder — sign-in (email + Google, same as the website)
// and the account screen land in stage 2. No session is faked here.
export default function AccountScreen() {
  return (
    <View style={styles.container}>
      <FontAwesome5 name="user" size={44} color={colors.navy} solid />
      <Text style={styles.title}>حسابي</Text>
      <Text style={styles.body}>
        سجّل دخولك عشان تطالب بالعروض وتقيّم الأماكن وتتابع زياراتك — بنفس حسابك على موقع بورسعيد هب.
      </Text>
      <Text style={styles.note}>قريبًا في المرحلة الثانية — تسجيل الدخول (إيميل + Google).</Text>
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
