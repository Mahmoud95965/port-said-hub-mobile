// Partners portal — the website's partners dashboard as a screen
// (POST /api/partners/login, GET /api/partners/me,
// POST /api/partners/logout — src/lib/partners.ts).
//
// Merchant accounts are created by the admin ONLY (no merchant
// self-registration on the website). The merchant signs in with the
// email + password the admin set; the sealed ps_merchant_session
// cookie (stored in AsyncStorage, separate from the user ps_session)
// is the only source of the merchant id, so a merchant sees ONLY
// their own offers and claimants. Claimants show name + email (no
// phone, no device id) — Mahmoud's privacy rule, exactly what the
// endpoints return.

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { router } from 'expo-router';
import { colors } from '@/lib/theme';
import { offerScanUrl } from '@/lib/site';
import {
  fetchMerchantMe,
  merchantSignIn,
  merchantSignOut,
  type Merchant,
  type PartnerOffer,
} from '@/lib/partners';

export default function PartnersScreen() {
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [offers, setOffers] = useState<PartnerOffer[]>([]);
  const [checking, setChecking] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Restore the stored merchant session on mount (promise
  // continuations only — no synchronous setState in the effect).
  useEffect(() => {
    let cancelled = false;
    fetchMerchantMe().then((r) => {
      if (cancelled) return;
      if (r.ok) {
        setMerchant(r.data.merchant);
        setOffers(r.data.offers);
      }
      setChecking(false);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const reload = () => {
    setLoading(true);
    setError(null);
    fetchMerchantMe().then((r) => {
      setLoading(false);
      if (r.ok) {
        setMerchant(r.data.merchant);
        setOffers(r.data.offers);
      } else {
        setError(r.message);
        if (r.needsSignIn) setMerchant(null);
      }
    });
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('الإيميل وكلمة السر مطلوبين.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await merchantSignIn(email, password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    setMerchant(result.merchant);
    reload();
  };

  const handleSignOut = () => {
    merchantSignOut().then(() => {
      setMerchant(null);
      setOffers([]);
      setEmail('');
      setPassword('');
    });
  };

  if (checking) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }

  if (!merchant) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Pressable style={styles.backButton} onPress={() => router.back()}>
          <FontAwesome5 name="arrow-right" size={15} color={colors.navy} solid />
          <Text style={styles.backText}>رجوع</Text>
        </Pressable>
        <FontAwesome5 name="store" size={40} color={colors.navy} style={styles.icon} />
        <Text style={styles.title}>بوابة التجار</Text>
        <Text style={styles.subtitle}>
          دخول التجار لمتابعة عروضهم والمطالبات — الحساب بيتعمل من المسؤول بس، مفيش تسجيل ذاتي.
        </Text>

        <Text style={styles.label}>البريد الإلكتروني</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          textAlign="right"
          placeholder="merchant@mail.com"
          placeholderTextColor={colors.muted}
        />
        <Text style={styles.label}>كلمة السر</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          textAlign="right"
          placeholder="كلمة السر"
          placeholderTextColor={colors.muted}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable
          style={[styles.submitButton, submitting && styles.buttonDisabled]}
          onPress={() => void handleLogin()}
          disabled={submitting}>
          {submitting ? (
            <ActivityIndicator color={colors.white} />
          ) : (
            <Text style={styles.submitText}>دخول التاجر</Text>
          )}
        </Pressable>
        <Text style={styles.note}>
          حسابك اتعمل من لوحة تحكم المسؤول — لو نسيت كلمة السر، المسؤول هو اللي يغيّرها.
        </Text>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.merchantCard}>
        <FontAwesome5 name="store" size={26} color={colors.white} solid />
        <View style={styles.merchantText}>
          <Text style={styles.merchantName}>{merchant.name}</Text>
          <Text style={styles.merchantEmail}>{merchant.email}</Text>
        </View>
        <Pressable style={styles.signOutButton} onPress={handleSignOut}>
          <Text style={styles.signOutText}>خروج</Text>
        </Pressable>
      </View>

      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>عروضك ({offers.length})</Text>
        <Pressable style={styles.reloadButton} onPress={reload}>
          <FontAwesome5 name="sync" size={13} color={colors.white} solid />
          <Text style={styles.reloadText}>تحديث</Text>
        </Pressable>
      </View>
      {loading ? (
        <ActivityIndicator color={colors.teal} style={styles.loader} />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : offers.length === 0 ? (
        <Text style={styles.empty}>مفيش عروض مربوطة بحسابك لسه — المسؤول هو اللي بيربط العروض.</Text>
      ) : (
        offers.map((offer) => (
          <View key={offer.id} style={styles.card}>
            <Text style={styles.cardTitle}>{offer.title_ar}</Text>
            <Text style={styles.cardMeta}>
              خصم {offer.discount_percent}% · {offer.is_active ? 'نشط' : 'موقوف'} ·{' '}
              {offer.stats.total} مطالبة
            </Text>
            {offer.stats.byTier.length > 0 ? (
              <Text style={styles.cardMeta}>
                حسب الشريحة:{' '}
                {offer.stats.byTier
                  .map((t) => `شريحة ${t.tier_index + 1}: ${t.count}`)
                  .join(' · ')}
              </Text>
            ) : null}
            <Text style={styles.scanLabel}>رابط مسح العرض (نفس كود QR الموقع):</Text>
            <Text selectable style={styles.scanUrl}>
              {offerScanUrl(offer.id)}
            </Text>
            {offer.stats.recent.length > 0 ? (
              <View style={styles.recentBox}>
                <Text style={styles.recentTitle}>أحدث العملاء:</Text>
                {offer.stats.recent.slice(0, 5).map((c, i) => (
                  <Text key={`${c.claimed_at}-${i}`} style={styles.recentRow}>
                    {c.customer_name}
                    {c.email ? ` — ${c.email}` : ''} · زيارة رقم {c.visit_number} · شريحة{' '}
                    {c.tier_index + 1}
                  </Text>
                ))}
              </View>
            ) : (
              <Text style={styles.empty}>لسه مفيش مطالبات على العرض ده.</Text>
            )}
            <Pressable
              style={styles.claimsButton}
              onPress={() =>
                router.push({ pathname: '/partner-claims', params: { offerId: offer.id } })
              }>
              <Text style={styles.claimsButtonText}>عرض كل المطالبات</Text>
            </Pressable>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, gap: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, padding: 24, gap: 12 },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 4 },
  backText: { fontSize: 14, fontWeight: '800', color: colors.navy },
  icon: { alignSelf: 'center', marginTop: 12 },
  title: { fontSize: 22, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  subtitle: { fontSize: 14, color: colors.muted, lineHeight: 22, textAlign: 'center' },
  label: { fontSize: 14, fontWeight: '800', color: colors.ink, textAlign: 'right', marginTop: 6 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colors.ink,
  },
  error: { color: colors.danger, fontSize: 14, textAlign: 'center', lineHeight: 22 },
  submitButton: {
    backgroundColor: colors.navy,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: 6,
  },
  buttonDisabled: { opacity: 0.6 },
  submitText: { color: colors.white, fontSize: 16, fontWeight: '800' },
  note: { fontSize: 13, color: colors.muted, textAlign: 'center', lineHeight: 20 },
  merchantCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.navyDeep,
    borderRadius: 14,
    padding: 14,
  },
  merchantText: { flex: 1 },
  merchantName: { fontSize: 17, fontWeight: '900', color: colors.white, textAlign: 'right' },
  merchantEmail: { fontSize: 13, color: colors.goldLight, textAlign: 'right', marginTop: 2 },
  signOutButton: { backgroundColor: colors.danger, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  signOutText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.ink, textAlign: 'right' },
  reloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.teal,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  reloadText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  loader: { marginVertical: 16 },
  empty: { color: colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  cardMeta: { fontSize: 13, color: colors.muted, textAlign: 'right', lineHeight: 19 },
  scanLabel: { fontSize: 12, fontWeight: '800', color: colors.tealDark, textAlign: 'right', marginTop: 4 },
  scanUrl: { fontSize: 12, color: colors.ink, textAlign: 'left', backgroundColor: colors.paper, borderRadius: 8, padding: 8 },
  recentBox: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8, gap: 4, marginTop: 4 },
  recentTitle: { fontSize: 13, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  recentRow: { fontSize: 13, color: colors.ink, textAlign: 'right', lineHeight: 20 },
  claimsButton: {
    backgroundColor: colors.navy,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 6,
  },
  claimsButtonText: { color: colors.white, fontSize: 14, fontWeight: '800' },
});
