// QR scanner — same claim as the website's scan page.
// A merchant QR encodes https://port-said-hub.site/scan/{offerId}.
// The camera is the proof of presence (the QR is printed inside the
// shop); no location is ever requested, same as the website.

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import FontAwesome5 from '@expo/vector-icons/FontAwesome5';
import { colors } from '@/lib/theme';
import { parseOfferScanPayload } from '@/lib/site';
import { claimOffer, fetchOfferById, type ClaimOutcome, type Offer } from '@/lib/offers';
import { useAuth } from '@/lib/auth';
import ClaimResultCard from '@/components/ClaimResult';

type Phase = 'scanning' | 'claiming' | 'done' | 'error';

export default function ScanScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [permission, requestPermission] = useCameraPermissions();
  const [phase, setPhase] = useState<Phase>('scanning');
  const [message, setMessage] = useState<string | null>(null);
  const [offer, setOffer] = useState<Offer | null>(null);
  const [claimOutcome, setClaimOutcome] = useState<Extract<ClaimOutcome, { ok: true }> | null>(null);
  const scannedRef = useRef(false);
  const pendingOfferRef = useRef<string | null>(null);

  const resetScanner = useCallback(() => {
    scannedRef.current = false;
    pendingOfferRef.current = null;
    setOffer(null);
    setClaimOutcome(null);
    setMessage(null);
    setPhase('scanning');
  }, []);

  const doClaim = useCallback(async (offerId: string) => {
    setPhase('claiming');
    setMessage('جارٍ تسجيل زيارتك…');
    const outcome = await claimOffer(offerId);
    if (outcome.ok) {
      setClaimOutcome(outcome);
      setPhase('done');
    } else {
      setMessage(outcome.message);
      setPhase('error');
    }
  }, []);

  // If the user scanned while signed out, signed in, and came back,
  // claim the pending offer automatically instead of asking to rescan.
  useFocusEffect(
    useCallback(() => {
      if (pendingOfferRef.current && user) {
        const id = pendingOfferRef.current;
        pendingOfferRef.current = null;
        void doClaim(id);
      }
    }, [user, doClaim]),
  );

  const handleBarcodeScanned = useCallback(
    async (result: BarcodeScanningResult) => {
      if (scannedRef.current) return;
      scannedRef.current = true;
      const offerId = parseOfferScanPayload(result.data);
      if (!offerId) {
        setMessage('الكود ده مش كود عرض من بورسعيد هب — جرّب كود تاني.');
        setPhase('error');
        return;
      }
      setPhase('claiming');
      setMessage('جارٍ تحميل العرض…');
      let found: Offer | null = null;
      try {
        found = await fetchOfferById(offerId);
      } catch {
        found = null;
      }
      if (!found) {
        setMessage('العرض غير موجود — اتأكد إن الكود من محل مشارك في بورسعيد هب.');
        setPhase('error');
        return;
      }
      setOffer(found);
      if (!user) {
        pendingOfferRef.current = found.id;
        setMessage('سجّل دخولك الأول عشان تحصل على العرض.');
        setPhase('error');
        return;
      }
      await doClaim(found.id);
    },
    [user, doClaim],
  );

  // Keep the scanner armed when the screen regains focus after a reset.
  useEffect(() => {
    if (phase === 'scanning') scannedRef.current = false;
  }, [phase]);

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <FontAwesome5 name="camera" size={44} color={colors.navy} solid />
        <Text style={styles.title}>محتاجين الكاميرا عشان نمسح كود العرض</Text>
        <Text style={styles.body}>
          الكاميرا بتستخدم لمسح كود QR بتاع العرض من جوه المحل بس — مفيش صور بتتحفظ.
        </Text>
        <Pressable style={styles.primaryButton} onPress={requestPermission}>
          <Text style={styles.primaryButtonText}>السماح باستخدام الكاميرا</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {phase === 'scanning' ? (
        <CameraView
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={handleBarcodeScanned}
        />
      ) : (
        <View style={styles.resultArea}>
          {offer ? (
            <View style={styles.offerLine}>
              <Text style={styles.offerTitle}>{offer.title_ar}</Text>
              <Text style={styles.offerMerchant}>{offer.merchant_name}</Text>
            </View>
          ) : null}
          {phase === 'claiming' ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={colors.gold} />
              {message ? <Text style={styles.body}>{message}</Text> : null}
            </View>
          ) : null}
          {phase === 'done' && claimOutcome ? <ClaimResultCard outcome={claimOutcome} /> : null}
          {phase === 'error' ? (
            <View style={styles.errorBox}>
              <FontAwesome5 name="exclamation-triangle" size={28} color={colors.danger} solid />
              <Text style={styles.error}>{message ?? 'حصل خطأ أثناء المسح.'}</Text>
              {!user ? (
                <Pressable
                  style={styles.primaryButton}
                  onPress={() => router.push('/(tabs)/account')}>
                  <Text style={styles.primaryButtonText}>تسجيل الدخول</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
          {(phase === 'done' || phase === 'error') ? (
            <Pressable style={styles.secondaryButton} onPress={resetScanner}>
              <Text style={styles.secondaryButtonText}>مسح كود تاني</Text>
            </Pressable>
          ) : null}
        </View>
      )}
      {phase === 'scanning' ? (
        <View style={styles.hintBar}>
          <Text style={styles.hintText}>وجّه الكاميرا لكود QR بتاع العرض اللي في المحل</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.navyDeep },
  camera: { flex: 1 },
  hintBar: {
    backgroundColor: colors.navyDeep,
    paddingVertical: 18,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  hintText: { color: colors.white, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  resultArea: {
    flex: 1,
    backgroundColor: colors.paper,
    padding: 20,
    gap: 14,
    justifyContent: 'center',
  },
  offerLine: { alignItems: 'center', gap: 4 },
  offerTitle: { fontSize: 18, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  offerMerchant: { fontSize: 14, fontWeight: '700', color: colors.muted },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper, gap: 14, padding: 24 },
  title: { fontSize: 19, fontWeight: '900', color: colors.ink, textAlign: 'center' },
  body: { fontSize: 15, color: colors.muted, textAlign: 'center', lineHeight: 24 },
  errorBox: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    gap: 12,
  },
  error: { color: colors.danger, fontSize: 15, textAlign: 'center', lineHeight: 24 },
  primaryButton: {
    backgroundColor: colors.teal,
    borderRadius: 14,
    paddingVertical: 13,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  primaryButtonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
  secondaryButton: {
    backgroundColor: colors.navy,
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  secondaryButtonText: { color: colors.white, fontSize: 15, fontWeight: '800' },
});
