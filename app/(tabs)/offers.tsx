// Live offers — same public endpoint the website's OffersView uses
// (GET /api/offers). The list itself needs no sign-in; claiming an
// offer does (the claim endpoint requires the signed-in account).

import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { FontAwesome5 } from '@expo/vector-icons';
import { colors, shadows } from '@/lib/theme';
import { formatCooldownArabic } from '@/lib/site';
import { fetchOffers, type Offer } from '@/lib/offers';
import { useAuth } from '@/lib/auth';

export default function OffersScreen() {
  const router = useRouter();
  const { user } = useAuth();
  // null = not loaded yet; loading is derived at render time so the
  // initial fetch can run from an effect without a synchronous setState
  // in it (react-hooks/set-state-in-effect).
  const [offers, setOffers] = useState<Offer[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // All setState calls happen in promise continuations (after the first
  // await) — never synchronously, so an effect may call this.
  const load = useCallback(async () => {
    try {
      const data = await fetchOffers();
      setOffers(data);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'تعذر تحميل العروض');
    }
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    void load().finally(() => setRefreshing(false));
  }, [load]);

  // Initial load: promise continuations only (stage-1 pattern) — the
  // effect never calls setState synchronously.
  useEffect(() => {
    let cancelled = false;
    fetchOffers()
      .then((data) => {
        if (!cancelled) {
          setOffers(data);
          setError(null);
        }
      })
      .catch((e) => {
        if (!cancelled) setError(e instanceof Error ? e.message : 'تعذر تحميل العروض');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const renderOffer = ({ item }: { item: Offer }) => (
    <Pressable style={styles.card} onPress={() => router.push(`/offer/${item.id}`)}>
      <View style={styles.cardTop}>
        <View style={styles.discountBadge}>
          <Text style={styles.discountText}>خصم {item.discount_percent}%</Text>
        </View>
        <View style={styles.merchantBox}>
          <FontAwesome5 name="store" size={13} color={colors.navy} solid />
          <Text style={styles.merchant}>{item.merchant_name}</Text>
        </View>
      </View>
      <Text style={styles.title}>{item.title_ar}</Text>
      {item.description_ar ? (
        <Text style={styles.description} numberOfLines={2}>
          {item.description_ar}
        </Text>
      ) : null}
      <View style={styles.meta}>
        <Text style={styles.metaText}>
          {item.tiers.length > 0 ? `${item.tiers.length} شرائح زيارات` : 'عرض مباشر'}
        </Text>
        {item.claim_cooldown_hours > 0 ? (
          <Text style={styles.metaText}> · {formatCooldownArabic(item.claim_cooldown_hours)}</Text>
        ) : null}
      </View>
    </Pressable>
  );

  return (
    <View style={styles.container}>
      <Pressable style={styles.scanButton} onPress={() => router.push('/scan')}>
        <FontAwesome5 name="qrcode" size={18} color={colors.white} solid />
        <Text style={styles.scanButtonText}>مسح QR من المحل</Text>
      </Pressable>

      {!user ? (
        <Pressable style={styles.signInHint} onPress={() => router.push('/(tabs)/account')}>
          <Text style={styles.signInHintText}>
            سجّل دخولك عشان تطالب بالعروض — بنفس حسابك على موقع بورسعيد هب.
          </Text>
        </Pressable>
      ) : null}

      {offers === null && error === null ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.gold} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
          <Pressable style={styles.retryButton} onPress={() => void load()}>
            <Text style={styles.retryText}>إعادة المحاولة</Text>
          </Pressable>
        </View>
      ) : offers === null || offers.length === 0 ? (
        <View style={styles.center}>
          <FontAwesome5 name="percent" size={40} color={colors.gold} solid />
          <Text style={styles.empty}>مفيش عروض نشطة دلوقتي — تابعنا، العروض الجديدة بتنزل هنا.</Text>
        </View>
      ) : (
        <FlatList
          data={offers}
          keyExtractor={(o) => o.id}
          renderItem={renderOffer}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper, padding: 16 },
  scanButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.navy,
    borderRadius: 16,
    paddingVertical: 15,
    marginBottom: 12,
    ...shadows.raised,
  },
  scanButtonText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  signInHint: {
    backgroundColor: colors.gold + '33',
    borderWidth: 1,
    borderColor: colors.gold,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  signInHintText: { color: colors.navyDeep, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  list: { paddingBottom: 24, gap: 12 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 18,
    padding: 16,
    ...shadows.card,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  discountBadge: { backgroundColor: colors.gold, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5 },
  discountText: { color: colors.navyDeep, fontSize: 13, fontWeight: '900' },
  merchantBox: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  merchant: { fontSize: 14, fontWeight: '800', color: colors.navy },
  title: { fontSize: 17, fontWeight: '900', color: colors.ink, marginTop: 10, textAlign: 'right' },
  description: { fontSize: 14, color: colors.muted, lineHeight: 22, marginTop: 6, textAlign: 'right' },
  meta: { flexDirection: 'row', marginTop: 10 },
  metaText: { fontSize: 13, fontWeight: '700', color: colors.teal },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 },
  error: { color: colors.danger, fontSize: 15, textAlign: 'center' },
  empty: { color: colors.muted, fontSize: 15, textAlign: 'center', lineHeight: 24 },
  retryButton: { backgroundColor: colors.navy, borderRadius: 12, paddingHorizontal: 20, paddingVertical: 10 },
  retryText: { color: colors.white, fontWeight: '800' },
});
