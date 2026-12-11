// Admin dashboard — the website's AdminDashboard essentials
// (GET /api/admin/overview, /api/admin/feedback, /api/admin/offers,
// /api/admin/offers/claims — src/lib/admin.ts).
//
// The website's admin area is server-gated to the single account
// portsaidhub@gmail.com (requireAdmin.ts): the server answers 403
// for anyone else. The app mirrors that gate — this screen only
// calls the APIs when the signed-in email is the admin email, and
// surfaces the server's own 403 message otherwise. The full
// dashboard tables are too wide for a phone, so this mirrors the
// essentials: counts, feedback with status change, offers with
// claims, and the latest places.

import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { router } from 'expo-router';
import { colors } from '@/lib/theme';
import { useAuth } from '@/lib/auth';
import {
  fetchAdminFeedback,
  fetchAdminOfferClaims,
  fetchAdminOffers,
  fetchAdminOverview,
  isAdminEmail,
  updateFeedbackStatus,
  type AdminClaimRow,
  type AdminFeedbackRow,
  type AdminOfferRow,
  type AdminOverview,
  type FeedbackStatus,
} from '@/lib/admin';

const STATUS_LABELS: Record<FeedbackStatus, string> = {
  new: 'جديدة',
  in_progress: 'قيد المعالجة',
  resolved: 'تمت المعالجة',
};

const STATUS_ORDER: FeedbackStatus[] = ['new', 'in_progress', 'resolved'];

type FeedbackFilter = FeedbackStatus | 'all';

export default function AdminScreen() {
  const { user, loading } = useAuth();
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [overviewError, setOverviewError] = useState<string | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [feedback, setFeedback] = useState<AdminFeedbackRow[]>([]);
  const [feedbackFilter, setFeedbackFilter] = useState<FeedbackFilter>('all');
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [offers, setOffers] = useState<AdminOfferRow[]>([]);
  const [loadingOffers, setLoadingOffers] = useState(true);
  const [offersError, setOffersError] = useState<string | null>(null);
  const [expandedOfferId, setExpandedOfferId] = useState<string | null>(null);
  const [claims, setClaims] = useState<AdminClaimRow[]>([]);
  const [loadingClaims, setLoadingClaims] = useState(false);
  const [claimsError, setClaimsError] = useState<string | null>(null);

  const isAdmin = isAdminEmail(user?.email);

  // Overview + offers load once for the admin (promise continuations
  // only — no synchronous setState in the effect body).
  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    fetchAdminOverview().then((r) => {
      if (cancelled) return;
      if (r.ok) setOverview(r.data);
      else setOverviewError(r.message);
      setLoadingOverview(false);
    });
    fetchAdminOffers().then((r) => {
      if (cancelled) return;
      if (r.ok) setOffers(r.data.offers);
      else setOffersError(r.message);
      setLoadingOffers(false);
    });
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);

  const loadFeedback = (filter: FeedbackFilter) => {
    setFeedbackFilter(filter);
    setLoadingFeedback(true);
    setFeedbackError(null);
    fetchAdminFeedback('all', filter).then((r) => {
      if (r.ok) setFeedback(r.data.feedback);
      else setFeedbackError(r.message);
      setLoadingFeedback(false);
    });
  };

  const changeStatus = (row: AdminFeedbackRow, next: FeedbackStatus) => {
    setUpdatingId(row.id);
    updateFeedbackStatus(row.id, next).then((r) => {
      setUpdatingId(null);
      if (r.ok) {
        setFeedback((prev) =>
          prev.map((f) => (f.id === row.id ? { ...f, status: r.data.status } : f)),
        );
      } else {
        setFeedbackError(r.message);
      }
    });
  };

  const toggleOffer = (offer: AdminOfferRow) => {
    if (expandedOfferId === offer.id) {
      setExpandedOfferId(null);
      return;
    }
    setExpandedOfferId(offer.id);
    setClaims([]);
    setClaimsError(null);
    setLoadingClaims(true);
    fetchAdminOfferClaims(offer.id).then((r) => {
      if (r.ok) setClaims(r.data.claims);
      else setClaimsError(r.message);
      setLoadingClaims(false);
    });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }

  if (!user) {
    return (
      <View style={styles.center}>
        <FontAwesome5 name="shield-alt" size={44} color={colors.navy} />
        <Text style={styles.gateTitle}>لوحة تحكم المسؤول</Text>
        <Text style={styles.gateText}>سجّل الدخول الأول — المنطقة دي مخصصة للمسؤول فقط.</Text>
        <Pressable style={styles.gateButton} onPress={() => router.push('/(tabs)/account')}>
          <Text style={styles.gateButtonText}>تسجيل الدخول</Text>
        </Pressable>
      </View>
    );
  }

  if (!isAdmin) {
    return (
      <View style={styles.center}>
        <FontAwesome5 name="shield-alt" size={44} color={colors.navy} />
        <Text style={styles.gateTitle}>غير مصرح بالدخول</Text>
        <Text style={styles.gateText}>
          هذه المنطقة مخصصة للمسؤول فقط (portsaidhub@gmail.com).
        </Text>
        <Pressable style={styles.gateButton} onPress={() => router.back()}>
          <Text style={styles.gateButtonText}>رجوع</Text>
        </Pressable>
      </View>
    );
  }

  const counts = overview?.counts;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Pressable style={styles.backButton} onPress={() => router.back()}>
        <FontAwesome5 name="arrow-right" size={15} color={colors.navy} solid />
        <Text style={styles.backText}>رجوع</Text>
      </Pressable>
      <Text style={styles.title}>لوحة تحكم المسؤول</Text>
      <Text style={styles.subtitle}>أهلاً {user.name} — بيانات حية من نفس لوحة تحكم الموقع.</Text>

      {loadingOverview ? (
        <ActivityIndicator size="large" color={colors.gold} style={styles.loader} />
      ) : overviewError ? (
        <Text style={styles.error}>{overviewError}</Text>
      ) : counts ? (
        <View style={styles.countsGrid}>
          <View style={styles.countCard}>
            <Text style={styles.countNum}>{counts.users}</Text>
            <Text style={styles.countLabel}>مستخدم</Text>
          </View>
          <View style={styles.countCard}>
            <Text style={styles.countNum}>{counts.placesActive}</Text>
            <Text style={styles.countLabel}>مكان نشط</Text>
          </View>
          <View style={styles.countCard}>
            <Text style={styles.countNum}>{counts.visits}</Text>
            <Text style={styles.countLabel}>زيارة</Text>
          </View>
          <View style={styles.countCard}>
            <Text style={styles.countNum}>{counts.offersActive}</Text>
            <Text style={styles.countLabel}>عرض نشط</Text>
          </View>
          <View style={styles.countCard}>
            <Text style={styles.countNum}>{counts.feedbackNew}</Text>
            <Text style={styles.countLabel}>ملاحظة جديدة</Text>
          </View>
          <View style={styles.countCard}>
            <Text style={styles.countNum}>{counts.stories}</Text>
            <Text style={styles.countLabel}>قصة تاريخية</Text>
          </View>
        </View>
      ) : null}

      {/* Feedback */}
      <View style={styles.sectionHead}>
        <Text style={styles.sectionTitle}>الشكاوى والاقتراحات</Text>
        <Pressable style={styles.loadButton} onPress={() => loadFeedback(feedbackFilter)}>
          <Text style={styles.loadButtonText}>تحميل</Text>
        </Pressable>
      </View>
      <View style={styles.chips}>
        {(['all', 'new', 'in_progress', 'resolved'] as FeedbackFilter[]).map((f) => (
          <Pressable
            key={f}
            style={[styles.chip, feedbackFilter === f && styles.chipActive]}
            onPress={() => loadFeedback(f)}>
            <Text style={[styles.chipText, feedbackFilter === f && styles.chipTextActive]}>
              {f === 'all' ? 'الكل' : STATUS_LABELS[f]}
            </Text>
          </Pressable>
        ))}
      </View>
      {loadingFeedback ? (
        <ActivityIndicator color={colors.teal} style={styles.loader} />
      ) : feedbackError ? (
        <Text style={styles.error}>{feedbackError}</Text>
      ) : feedback.length === 0 ? (
        <Text style={styles.empty}>دوس «تحميل» عشان تعرض الرسائل — أو مفيش رسائل بالفلتر ده.</Text>
      ) : (
        feedback.map((row) => (
          <View key={row.id} style={styles.card}>
            <View style={styles.cardHead}>
              <Text style={styles.cardKind}>{row.kind === 'complaint' ? 'شكوى' : 'اقتراح'}</Text>
              <Text style={styles.cardStatus}>{STATUS_LABELS[row.status]}</Text>
            </View>
            <Text style={styles.cardText}>{row.message}</Text>
            <Text style={styles.cardMeta}>
              {row.user_name ?? 'مستخدم'} {row.user_email ? `— ${row.user_email}` : ''} ·{' '}
              {row.created_at ? row.created_at.slice(0, 10) : ''}
            </Text>
            <View style={styles.statusRow}>
              {STATUS_ORDER.filter((s) => s !== row.status).map((s) => (
                <Pressable
                  key={s}
                  style={[styles.statusButton, updatingId === row.id && styles.buttonDisabled]}
                  onPress={() => changeStatus(row, s)}
                  disabled={updatingId === row.id}>
                  <Text style={styles.statusButtonText}>← {STATUS_LABELS[s]}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))
      )}

      {/* Offers */}
      <Text style={styles.sectionTitle}>العروض ({offers.length})</Text>
      {loadingOffers ? (
        <ActivityIndicator color={colors.teal} style={styles.loader} />
      ) : offersError ? (
        <Text style={styles.error}>{offersError}</Text>
      ) : offers.length === 0 ? (
        <Text style={styles.empty}>مفيش عروض حالياً.</Text>
      ) : (
        offers.map((offer) => (
          <View key={offer.id} style={styles.card}>
            <Pressable onPress={() => toggleOffer(offer)}>
              <Text style={styles.cardTitle}>{offer.title_ar}</Text>
              <Text style={styles.cardMeta}>
                {offer.merchant_name} · خصم {offer.discount_percent}% ·{' '}
                {offer.is_active ? 'نشط' : 'موقوف'} · {offer.claims_count} مطالبة
              </Text>
              <Text style={styles.cardMeta}>
                {offer.place_name ?? 'بدون مكان مرتبط'} ·{' '}
                {expandedOfferId === offer.id ? 'إخفاء المطالبات ▲' : 'عرض المطالبات ▼'}
              </Text>
            </Pressable>
            {expandedOfferId === offer.id ? (
              <View style={styles.claimsBox}>
                {loadingClaims ? (
                  <ActivityIndicator color={colors.teal} />
                ) : claimsError ? (
                  <Text style={styles.error}>{claimsError}</Text>
                ) : claims.length === 0 ? (
                  <Text style={styles.empty}>مفيش مطالبات على العرض ده لسه.</Text>
                ) : (
                  claims.map((c) => (
                    <View key={c.id} style={styles.claimRow}>
                      <Text style={styles.claimText}>
                        {c.customer_name} — زيارة رقم {c.visit_number} · شريحة {c.tier_index + 1} · خصم{' '}
                        {c.discount_applied}%{c.free_hour ? ' + ساعة مجانية' : ''}
                      </Text>
                      <Text style={styles.claimDate}>{c.claimed_at ? c.claimed_at.slice(0, 10) : ''}</Text>
                    </View>
                  ))
                )}
              </View>
            ) : null}
          </View>
        ))
      )}

      {/* Latest places */}
      {overview && overview.places.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>أحدث الأماكن</Text>
          {overview.places.slice(0, 5).map((p) => (
            <Pressable key={p.id} style={styles.card} onPress={() => router.push(`/place/${p.id}`)}>
              <Text style={styles.cardTitle}>{p.name}</Text>
              <Text style={styles.cardMeta}>
                {p.area} · {p.category} · {p.status}
              </Text>
            </Pressable>
          ))}
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 20, gap: 12 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, padding: 24, gap: 12 },
  gateTitle: { fontSize: 20, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  gateText: { fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 22 },
  gateButton: { backgroundColor: colors.teal, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 28, marginTop: 6 },
  gateButtonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  backButton: { flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', paddingVertical: 4 },
  backText: { fontSize: 14, fontWeight: '800', color: colors.navy },
  title: { fontSize: 22, fontWeight: '900', color: colors.ink, textAlign: 'right' },
  subtitle: { fontSize: 14, color: colors.muted, lineHeight: 22, textAlign: 'right' },
  loader: { marginVertical: 16 },
  error: { color: colors.danger, fontSize: 14, textAlign: 'center', lineHeight: 22 },
  empty: { color: colors.muted, fontSize: 13, textAlign: 'center', lineHeight: 20 },
  countsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  countCard: {
    width: '31%',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  countNum: { fontSize: 20, fontWeight: '900', color: colors.navy },
  countLabel: { fontSize: 12, color: colors.muted, marginTop: 2 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 },
  sectionTitle: { fontSize: 18, fontWeight: '900', color: colors.ink, textAlign: 'right', marginTop: 8 },
  loadButton: { backgroundColor: colors.navy, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  loadButtonText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  chip: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 13, fontWeight: '800', color: colors.ink },
  chipTextActive: { color: colors.white },
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between' },
  cardKind: { fontSize: 13, fontWeight: '800', color: colors.tealDark },
  cardStatus: { fontSize: 12, fontWeight: '800', color: colors.gold },
  cardTitle: { fontSize: 15, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  cardText: { fontSize: 14, color: colors.ink, lineHeight: 22, textAlign: 'right' },
  cardMeta: { fontSize: 12, color: colors.muted, textAlign: 'right', lineHeight: 18 },
  statusRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  statusButton: {
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.teal,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  statusButtonText: { fontSize: 12, fontWeight: '800', color: colors.tealDark },
  buttonDisabled: { opacity: 0.5 },
  claimsBox: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10, gap: 8, marginTop: 6 },
  claimRow: { backgroundColor: colors.paper, borderRadius: 10, padding: 10, gap: 2 },
  claimText: { fontSize: 13, color: colors.ink, textAlign: 'right', lineHeight: 20 },
  claimDate: { fontSize: 11, color: colors.muted, textAlign: 'right' },
});
