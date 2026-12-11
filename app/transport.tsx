// Transport — Stack screen (moved from app/(tabs)/transport.tsx in
// redesign v2; there is no transport tab anymore). Route planner +
// lines + curated trips + transit hubs. Mirrors the website's
// TransportView: same BFS planner (planRouteFromNet), same one-line
// instruction format (buildRouteText / buildTripText), same curated
// trips (with the "لسه محتاجة تأكيد" badge for unconfirmed ones), same
// line details (notes + outbound/return paths). Live data from
// GET /api/transit with the in-code constants as offline fallback.
// Only the styling changed to the new system (background #F8FAFC,
// white cards, primary-blue accents); all logic is preserved verbatim.
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  ArrowLeftRight,
  Bus,
  Car,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  LocateFixed,
  Map as MapIcon,
  Route,
  Ship,
  Train,
  X,
} from 'lucide-react-native';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { colors, fonts, lineColor, radii, spacing } from '@/lib/theme';
import { LoadingState } from '@/components/LoadingState';
import { SectionHeader } from '@/components/SectionHeader';
import {
  ALL_STOPS,
  CURATED_TRIPS,
  HOME_STOP,
  TRANSIT_HUBS,
  buildRouteText,
  buildTripText,
  fallbackNetwork,
  fetchTransitData,
  nearestStop,
  networkFromData,
  planRouteFromNet,
  type TransitData,
  type TransitTripData,
} from '@/lib/transit';

const DEFAULT_TO = 'كلية الطب والعلاج الطبيعي';

function StopPicker({
  visible,
  title,
  onPick,
  onClose,
  stopsByName,
}: {
  visible: boolean;
  title: string;
  onPick: (name: string) => void;
  onClose: () => void;
  stopsByName: Record<string, { district: string | null }>;
}) {
  const [query, setQuery] = useState('');
  const filtered = ALL_STOPS.filter((s) => !query.trim() || s.includes(query.trim()));
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.modalBackdrop}>
        <View style={styles.modalCard}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{title}</Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={18} color={colors.textSecondary} />
            </Pressable>
          </View>
          <TextInput
            style={styles.searchInput}
            placeholder="ابحث عن محطة…"
            value={query}
            onChangeText={setQuery}
            textAlign="right"
          />
          <FlatList
            data={filtered}
            keyExtractor={(item) => item}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable
                style={styles.stopRow}
                onPress={() => {
                  onPick(item);
                  setQuery('');
                }}>
                <Bus size={14} color={colors.primary} />
                <View style={styles.stopRowText}>
                  <Text style={styles.stopRowName}>{item}</Text>
                  {stopsByName[item]?.district ? (
                    <Text style={styles.stopRowDistrict}>{stopsByName[item].district}</Text>
                  ) : null}
                </View>
              </Pressable>
            )}
            ListEmptyComponent={<Text style={styles.empty}>مفيش محطة بالاسم ده</Text>}
          />
        </View>
      </View>
    </Modal>
  );
}

export default function TransportScreen() {
  const router = useRouter();
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const [transitData, setTransitData] = useState<TransitData | null>(null);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [fromName, setFromName] = useState<string>(HOME_STOP);
  const [toName, setToName] = useState<string>(DEFAULT_TO);
  const [expandedLine, setExpandedLine] = useState<string | null>(null);
  const [pickerFor, setPickerFor] = useState<'from' | 'to' | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchTransitData().then((d) => {
      if (!cancelled) {
        setTransitData(d);
        setDataLoaded(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const network = useMemo(
    () => (transitData ? networkFromData(transitData) : fallbackNetwork()),
    [transitData],
  );
  const activeTrips: TransitTripData[] = transitData ? transitData.trips : CURATED_TRIPS;
  const lines = useMemo(() => Object.values(network.linesByName), [network]);

  // Computed microbus route — same BFS as the website (planRouteFromNet).
  const routePlan = useMemo(
    () => planRouteFromNet(fromName, toName, network.net, network.bans),
    [fromName, toName, network],
  );
  const routeInstruction = useMemo(
    () => (routePlan && routePlan.length > 0 ? buildRouteText(routePlan, network.stopsByName) : ''),
    [routePlan, network],
  );
  const usedLineDetails = useMemo(() => {
    if (!routePlan) return [];
    const seen: Record<string, boolean> = {};
    return routePlan
      .filter((x) => {
        if (seen[x.l]) return false;
        seen[x.l] = true;
        return true;
      })
      .map((x) => network.linesByName[x.l])
      .filter((l) => l && (l.notes || l.outbound_path || l.return_path));
  }, [routePlan, network]);

  const transfers = routePlan ? routePlan.length - 1 : 0;

  const handleUseMyLocation = () => {
    setLocating(true);
    setLocationNote(null);
    Location.requestForegroundPermissionsAsync()
      .then((perm) => {
        if (perm.status !== 'granted') {
          setLocationNote('تم رفض إذن الموقع — اختار نقطة الانطلاق من القائمة.');
          setLocating(false);
          return null;
        }
        return Location.getCurrentPositionAsync({});
      })
      .then((pos) => {
        if (!pos) return;
        const near = nearestStop(pos.coords.latitude, pos.coords.longitude, network.stopsByName);
        if (near) {
          setFromName(near.name);
          const dist =
            near.distanceKm < 1
              ? `على بعد حوالي ${Math.round(near.distanceKm * 1000)} متر`
              : `على بعد حوالي ${near.distanceKm} كم`;
          setLocationNote(`أقرب محطة ليك: ${near.name} (${dist})`);
        } else {
          setLocationNote('تعذر تحديد أقرب محطة — اختار نقطة الانطلاق من القائمة.');
        }
        setLocating(false);
      })
      .catch(() => {
        setLocationNote('تعذر تحديد موقعك الحالي — اختار نقطة الانطلاق من القائمة.');
        setLocating(false);
      });
  };

  const applyTrip = (trip: TransitTripData) => {
    setFromName(trip.from);
    setToName(trip.to);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  if (!dataLoaded) {
    return (
      <View style={styles.container}>
        <LoadingState />
      </View>
    );
  }

  return (
    <ScrollView ref={scrollRef} style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Text style={styles.subtitle}>خطوط الميكروباص في بورسعيد — خطط رحلتك</Text>
        <Pressable style={styles.mapButton} onPress={() => router.push('/map')}>
          <MapIcon size={15} color={colors.surface} />
          <Text style={styles.mapButtonText}>الخريطة</Text>
        </Pressable>
      </View>
      <Text style={transitData ? styles.liveBadge : styles.offlineBadge}>
        {transitData ? '● بيانات حية من الموقع' : '● بيانات محفوظة — تعذر تحميل البيانات الحية'}
      </Text>

      {/* مخطط الرحلات */}
      <View style={[styles.card, styles.plannerCard]}>
        <View style={styles.plannerHeader}>
          <Route size={15} color={colors.surface} />
          <Text style={styles.plannerHeaderTitle}>خطط رحلتك</Text>
        </View>
        <View style={styles.plannerBody}>
          <Pressable style={styles.field} onPress={() => setPickerFor('from')}>
            <Text style={styles.fieldLabel}>من</Text>
            <Text style={styles.fieldValue}>{fromName}</Text>
            <ChevronDown size={12} color={colors.textSecondary} />
          </Pressable>
          <View style={styles.swapRow}>
            <Pressable
              style={styles.swapButton}
              onPress={() => {
                setFromName(toName);
                setToName(fromName);
              }}>
              <ArrowLeftRight size={14} color={colors.primary} />
              <Text style={styles.swapText}>عكس الاتجاه</Text>
            </Pressable>
            <Pressable style={styles.locateButton} onPress={handleUseMyLocation} disabled={locating}>
              {locating ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <LocateFixed size={14} color={colors.primary} />
              )}
              <Text style={styles.swapText}>موقعي الحالي</Text>
            </Pressable>
          </View>
          <Pressable style={styles.field} onPress={() => setPickerFor('to')}>
            <Text style={styles.fieldLabel}>إلى</Text>
            <Text style={styles.fieldValue}>{toName}</Text>
            <ChevronDown size={12} color={colors.textSecondary} />
          </Pressable>
          {locationNote ? <Text style={styles.locationNote}>{locationNote}</Text> : null}

          <View style={styles.resultBox}>
            {fromName === toName ? (
              <Text style={styles.resultText}>نقطة البداية هي نفس الوجهة — اختار وجهة مختلفة.</Text>
            ) : !routePlan ? (
              <Text style={styles.resultText}>مفيش طريق ميكروباص بين النقطتين دول.</Text>
            ) : (
              <>
                <Text style={styles.resultText}>{routeInstruction}</Text>
                <Text style={styles.transfers}>
                  {transfers === 0 ? 'مباشر — خط واحد' : `تبديل خط سرفيس ${transfers} ${transfers === 1 ? 'مرة' : 'مرات'}`}
                </Text>
                {routePlan.map((leg, i) => (
                  <View key={`${leg.l}-${leg.f}-${leg.t}-${i}`} style={styles.legRow}>
                    <Text style={[styles.legNum, { backgroundColor: lineColor(leg.l) }]}>{i + 1}</Text>
                    <Text style={styles.legText}>
                      اركب خط {leg.l} من {leg.f} — انزل عند {leg.t}
                    </Text>
                  </View>
                ))}
                {usedLineDetails.map((l) => (
                  <View key={l.name} style={styles.lineDetail}>
                    <Text style={styles.lineDetailTitle}>خط {l.name}</Text>
                    {l.notes ? <Text style={styles.lineDetailText}>{l.notes}</Text> : null}
                    {l.outbound_path ? (
                      <Text style={styles.lineDetailText}>الذهاب: {l.outbound_path}</Text>
                    ) : null}
                    {l.return_path ? (
                      <Text style={styles.lineDetailText}>العودة: {l.return_path}</Text>
                    ) : null}
                  </View>
                ))}
                <Pressable
                  style={styles.showOnMapButton}
                  onPress={() => router.push({ pathname: '/map', params: { from: fromName, to: toName } })}>
                  <MapIcon size={14} color={colors.surface} />
                  <Text style={styles.showOnMapText}>عرض هذا المسار على الخريطة</Text>
                </Pressable>
              </>
            )}
          </View>
        </View>
      </View>

      {/* رحلات جاهزة من السكن الجامعي */}
      <SectionHeader title="رحلات جاهزة من السكن الجامعي" />
      <Text style={styles.sectionHint}>اختار رحلة جاهزة — ولو فيه أكتر من طريق لنفس المكان هتلاقيهم كلهم هنا</Text>
      {activeTrips.map((trip) => (
        <Pressable key={trip.id} style={styles.tripCard} onPress={() => applyTrip(trip)}>
          <View style={styles.tripHeader}>
            <Text style={styles.tripTitle}>{trip.title}</Text>
            {!trip.is_confirmed ? <Text style={styles.unconfirmedBadge}>لسه محتاجة تأكيد</Text> : null}
          </View>
          <Text style={styles.tripText}>{buildTripText(trip.legs, network.stopsByName)}</Text>
          <Text style={styles.tripUse}>استخدم هذه الرحلة ←</Text>
        </Pressable>
      ))}

      {/* خطوط الميكروباص */}
      <SectionHeader title="خطوط الميكروباص" />
      {lines.map((line) => {
        const expanded = expandedLine === line.name;
        const stops = [...line.stops].sort((a, b) => a.seq - b.seq);
        return (
          <View key={line.name} style={styles.card}>
            <Pressable
              style={styles.lineHeader}
              onPress={() => setExpandedLine(expanded ? null : line.name)}>
              <Bus size={16} color={lineColor(line.name)} />
              <View style={[styles.lineDot, { backgroundColor: lineColor(line.name) }]} />
              <Text style={styles.lineName}>خط {line.name}</Text>
              <Text style={styles.count}>{stops.length} محطات</Text>
              {expanded ? (
                <ChevronUp size={12} color={colors.textSecondary} />
              ) : (
                <ChevronDown size={12} color={colors.textSecondary} />
              )}
            </Pressable>
            {expanded ? (
              <View style={styles.stopsList}>
                {stops.map((s, i) => {
                  const first = i === 0;
                  const last = i === stops.length - 1;
                  return (
                    <View key={`${s.name}-${i}`} style={styles.stopRow}>
                      <View style={styles.timeline}>
                        <View
                          style={[
                            styles.timelineDot,
                            {
                              backgroundColor: first || last ? lineColor(line.name) : colors.surface,
                              borderColor: lineColor(line.name),
                            },
                          ]}
                        />
                        {last ? null : (
                          <View
                            style={[
                              styles.timelineLine,
                              { backgroundColor: lineColor(line.name) + '55' },
                            ]}
                          />
                        )}
                      </View>
                      <View style={styles.stopTextWrap}>
                        <Text style={styles.stopName}>{s.name}</Text>
                        {s.note ? <Text style={styles.stopNote}>{s.note}</Text> : null}
                      </View>
                    </View>
                  );
                })}
                {line.notes ? <Text style={styles.lineNote}>ملاحظة: {line.notes}</Text> : null}
                {line.outbound_path ? (
                  <Text style={styles.lineNote}>الذهاب: {line.outbound_path}</Text>
                ) : null}
                {line.return_path ? (
                  <Text style={styles.lineNote}>العودة: {line.return_path}</Text>
                ) : null}
                <Pressable
                  style={styles.lineMapButton}
                  onPress={() => router.push({ pathname: '/map', params: { line: line.name } })}>
                  <Text style={styles.lineMapText}>عرض الخط على الخريطة</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        );
      })}

      {/* مراكز ومحطات النقل */}
      <SectionHeader title="مراكز ومحطات النقل في بورسعيد" />
      {TRANSIT_HUBS.map((hub) => (
        <View key={hub.id} style={styles.card}>
          <View style={styles.hubHeader}>
            {hub.iconType === 'ferry' ? (
              <Ship size={16} color={colors.primary} />
            ) : hub.iconType === 'train' ? (
              <Train size={16} color={colors.primary} />
            ) : hub.iconType === 'car' ? (
              <Car size={16} color={colors.primary} />
            ) : (
              <Bus size={16} color={colors.primary} />
            )}
            <Text style={styles.hubName}>{hub.name}</Text>
          </View>
          <Text style={styles.hubCategory}>{hub.category} — {hub.area}</Text>
          <Text style={styles.hubDesc}>{hub.desc}</Text>
          <Text style={styles.hubMeta}>المواعيد: {hub.schedule}</Text>
          <Text style={styles.hubMeta}>التكلفة: {hub.cost}</Text>
          <Pressable style={styles.hubLink} onPress={() => Linking.openURL(hub.maps_url)}>
            <Text style={styles.hubLinkText}>الموقع على خرائط جوجل</Text>
            <ExternalLink size={11} color={colors.primary} />
          </Pressable>
        </View>
      ))}

      <StopPicker
        visible={pickerFor !== null}
        title={pickerFor === 'from' ? 'اختار نقطة الانطلاق' : 'اختار الوجهة'}
        onPick={(name) => {
          if (pickerFor === 'from') setFromName(name);
          else setToName(name);
          setPickerFor(null);
        }}
        onClose={() => setPickerFor(null)}
        stopsByName={network.stopsByName}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  subtitle: { flex: 1, fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'right' },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
  },
  mapButtonText: { color: colors.surface, fontSize: 13, fontFamily: fonts.bold },
  liveBadge: { color: colors.success, fontSize: 12, fontFamily: fonts.bold, marginTop: spacing.sm, textAlign: 'right' },
  offlineBadge: { color: colors.warning, fontSize: 12, fontFamily: fonts.bold, marginTop: spacing.sm, textAlign: 'right' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginTop: spacing.md,
  },
  plannerCard: { padding: 0, overflow: 'hidden' },
  plannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryDeep,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  plannerHeaderTitle: { fontSize: 16, fontFamily: fonts.extraBold, color: colors.surface, textAlign: 'right' },
  plannerBody: { padding: spacing.lg },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  fieldLabel: { fontSize: 13, fontFamily: fonts.bold, color: colors.textSecondary, marginEnd: spacing.sm },
  fieldValue: { flex: 1, fontSize: 15, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  swapRow: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.sm },
  swapButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  locateButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: radii.sm,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  swapText: { fontSize: 13, fontFamily: fonts.bold, color: colors.primary },
  locationNote: { fontSize: 12, fontFamily: fonts.regular, color: colors.primary, marginTop: spacing.sm, textAlign: 'right' },
  resultBox: { marginTop: spacing.sm, backgroundColor: colors.background, borderRadius: radii.sm, padding: spacing.md },
  resultText: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, lineHeight: 24, textAlign: 'right' },
  transfers: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary, marginTop: 6, textAlign: 'right' },
  legRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: spacing.sm, gap: spacing.sm },
  legNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    color: colors.surface,
    fontSize: 12,
    fontFamily: fonts.bold,
    textAlign: 'center',
    lineHeight: 22,
  },
  legText: { flex: 1, fontSize: 14, fontFamily: fonts.regular, color: colors.text, lineHeight: 22, textAlign: 'right' },
  lineDetail: { marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
  lineDetailTitle: { fontSize: 14, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  lineDetailText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 20, marginTop: 4, textAlign: 'right' },
  showOnMapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingVertical: 10,
    marginTop: spacing.md,
  },
  showOnMapText: { color: colors.surface, fontSize: 13, fontFamily: fonts.bold },
  sectionHint: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 20, textAlign: 'right', marginBottom: spacing.sm },
  tripCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  tripHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  tripTitle: { flex: 1, fontSize: 15, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  unconfirmedBadge: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    fontSize: 11,
    fontFamily: fonts.bold,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    overflow: 'hidden',
  },
  tripText: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 20, marginTop: spacing.sm, textAlign: 'right' },
  tripUse: { fontSize: 13, fontFamily: fonts.bold, color: colors.primary, marginTop: spacing.sm, textAlign: 'right' },
  lineHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  lineDot: { width: 10, height: 10, borderRadius: 5 },
  lineName: { flex: 1, fontSize: 15, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  count: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary },
  stopsList: { marginTop: spacing.md, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md },
  stopRow: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 6 },
  timeline: { width: 16, alignItems: 'center' },
  timelineDot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2 },
  timelineLine: { width: 2, flex: 1, minHeight: 18 },
  stopTextWrap: { flex: 1, marginStart: spacing.sm },
  stopName: { fontSize: 14, fontFamily: fonts.regular, color: colors.text, textAlign: 'right' },
  stopNote: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 2, textAlign: 'right' },
  lineNote: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary, lineHeight: 20, marginTop: spacing.sm, textAlign: 'right' },
  lineMapButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#EFF6FF',
    borderRadius: radii.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    marginTop: spacing.md,
  },
  lineMapText: { fontSize: 13, fontFamily: fonts.bold, color: colors.primary },
  hubHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  hubName: { flex: 1, fontSize: 15, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  hubCategory: { fontSize: 12, fontFamily: fonts.bold, color: colors.textSecondary, marginTop: 6, textAlign: 'right' },
  hubDesc: { fontSize: 13, fontFamily: fonts.regular, color: colors.text, lineHeight: 20, marginTop: 6, textAlign: 'right' },
  hubMeta: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 4, textAlign: 'right' },
  hubLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: spacing.sm },
  hubLinkText: { fontSize: 13, fontFamily: fonts.bold, color: colors.primary },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(17,24,39,0.5)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    padding: spacing.lg,
    maxHeight: '80%',
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  modalTitle: { fontSize: 16, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  searchInput: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  stopRowText: { flex: 1, marginStart: spacing.sm },
  stopRowName: { fontSize: 14, fontFamily: fonts.regular, color: colors.text, textAlign: 'right' },
  stopRowDistrict: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 2, textAlign: 'right' },
  empty: { fontSize: 14, fontFamily: fonts.regular, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.xl },
});
