import { FlatList, StyleSheet, Text, View } from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import { TRANSIT_LINES } from '@/lib/transport';
import { colors } from '@/lib/theme';

// Stage 1: real transit lines from the website (src/lib/constants.ts
// TRANSPORT_NET). The interactive route planner + live /api/transit data
// land in stage 2.
export default function TransportScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>خطوط المواصلات</Text>
      <Text style={styles.subtitle}>خطوط الميكروباص في بورسعيد — مخطط الرحلات يأتي في المرحلة الثانية</Text>
      <FlatList
        data={TRANSIT_LINES}
        keyExtractor={(item) => item.name}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.header}>
              <FontAwesome5 name="bus" size={18} color={colors.navy} solid />
              <Text style={styles.lineName}>خط {item.name}</Text>
              <Text style={styles.count}>{item.stops.length} محطات</Text>
            </View>
            <Text style={styles.stops}>{item.stops.join(' ← ')}</Text>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper, paddingTop: 16 },
  title: { fontSize: 20, fontWeight: '800', color: colors.ink, paddingHorizontal: 16, textAlign: 'left' },
  subtitle: { fontSize: 13, color: colors.muted, paddingHorizontal: 16, marginTop: 4, marginBottom: 12, textAlign: 'left' },
  list: { paddingHorizontal: 16, paddingBottom: 32 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginBottom: 10,
  },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  lineName: { fontSize: 16, fontWeight: '800', color: colors.ink, marginStart: 8, flex: 1, textAlign: 'left' },
  count: { fontSize: 12, color: colors.muted },
  stops: { fontSize: 13, color: colors.muted, lineHeight: 20, textAlign: 'left' },
});
