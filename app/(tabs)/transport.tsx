// Transport — route planner + lines + curated trips + transit hubs.
// Mirrors the website's TransportView: same BFS planner (planRouteFromNet),
// same one-line instruction format (buildRouteText / buildTripText), same
// curated trips (with the "لسه محتاجة تأكيد" badge for unconfirmed ones),
// same line details (notes + outbound/return paths). Live data from
// GET /api/transit with the in-code constants as offline fallback.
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
import { FontAwesome5 } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import * as Location from 'expo-location';
import { colors, lineColor, radius, shadows } from '@/lib/theme';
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
              <FontAwesome5 name="times" size={18} color={colors.muted} />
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
                <FontAwesome5 name="bus" size={14} color={colors.navy} solid />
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

  return (
    <ScrollView ref={scrollRef} style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.title}>المواصلات</Text>
          <Text style={styles.subtitle}>خطوط الميكروباص في بورسعيد — خطط رحلتك</Text>
        </View>
        <Pressable style={styles.mapButton} onPress={() => router.push('/map')}>
          <FontAwesome5 name="map-marked-alt" size={15} color={colors.white} solid />
          <Text style={styles.mapButtonText}>الخريطة</Text>
        </Pressable>
      </View>
      <Text style={dataLoaded && transitData ? styles.liveBadge : styles.offlineBadge}>
        {dataLoaded
          ? transitData
            ? '● بيانات حية من الموقع'
            : '● بيانات محفوظة — تعذر تحميل البيانات الحية'
          : '… جاري تحميل بيانات المواصلات'}
      </Text>

      {/* مخطط الرحلات */}
      <View style={[styles.card, styles.plannerCard]}>
        <View style={styles.plannerHeader}>
          <FontAwesome5 name="route" size={15} color={colors.gold} solid />
          <Text style={styles.plannerHeaderTitle}>خطط رحلتك</Text>
        </View>
        <View style={styles.plannerBody}>
        <Pressable style={styles.field} onPress={() => setPickerFor('from')}>
          <Text style={styles.fieldLabel}>من</Text>
          <Text style={styles.fieldValue}>{fromName}</Text>
          <FontAwesome5 name="chevron-down" size={12} color={colors.muted} />
        </Pressable>
        <View style={styles.swapRow}>
          <Pressable
            style={styles.swapButton}
            onPress={() => {
              setFromName(toName);
              setToName(fromName);
            }}>
            <FontAwesome5 name="exchange-alt" size={14} color={colors.navy} />
            <Text style={styles.swapText}>عكس الاتجاه</Text>
          </Pressable>
          <Pressable style={styles.locateButton} onPress={handleUseMyLocation} disabled={locating}>
            {locating ? (
              <ActivityIndicator size="small" color={colors.navy} />
            ) : (
              <FontAwesome5 name="location-arrow" size={14} color={colors.navy} solid />
            )}
            <Text style={styles.swapText}>موقعي الحالي</Text>
          </Pressable>
        </View>
        <Pressable style={styles.field} onPress={() => setPickerFor('to')}>
          <Text style={styles.fieldLabel}>إلى</Text>
          <Text style={styles.fieldValue}>{toName}</Text>
          <FontAwesome5 name="chevron-down" size={12} color={colors.muted} />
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
                <FontAwesome5 name="map-marked-alt" size={14} color={colors.white} solid />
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
              <FontAwesome5 name="bus" size={16} color={lineColor(line.name)} solid />
              <View style={[styles.lineDot, { backgroundColor: lineColor(line.name) }]} />
              <Text style={styles.lineName}>خط {line.name}</Text>
              <Text style={styles.count}>{stops.length} محطات</Text>
              <FontAwesome5
                name={expanded ? 'chevron-up' : 'chevron-down'}
                size={12}
                color={colors.muted}
              />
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
            <FontAwesome5
              name={hub.iconType === 'ferry' ? 'ship' : hub.iconType === 'train' ? 'train' : hub.iconType === 'car' ? 'car' : 'bus'}
              size={16}
              color={colors.navy}
              solid
            />
            <Text style={styles.hubName}>{hub.name}</Text>
          </View>
          <Text style={styles.hubCategory}>{hub.category} — {hub.area}</Text>
          <Text style={styles.hubDesc}>{hub.desc}</Text>
          <Text style={styles.hubMeta}>المواعيد: {hub.schedule}</Text>
          <Text style={styles.hubMeta}>التكلفة: {hub.cost}</Text>
          <Pressable style={styles.hubLink} onPress={() => Linking.openURL(hub.maps_url)}>
            <Text style={styles.hubLinkText}>الموقع على خرائط جوجل</Text>
            <FontAwesome5 name="external-link-alt" size={11} color={colors.tealDark} />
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
  container: { flex: 1, backgroundColor: colors.paper },
  content: { padding: 16, paddingBottom: 32 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 20, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  subtitle: { fontSize: 13, color: colors.muted, marginTop: 4, textAlign: 'right' },
  mapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.navy,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  mapButtonText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  liveBadge: { color: colors.teal, fontSize: 12, fontWeight: '700', marginTop: 8, textAlign: 'right' },
  offlineBadge: { color: '#B7791F', fontSize: 12, fontWeight: '700', marginTop: 8, textAlign: 'right' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginTop: 12,
    ...shadows.card,
  },
  plannerCard: { padding: 0, overflow: 'hidden' },
  plannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.navyDeep,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  plannerHeaderTitle: { fontSize: 16, fontWeight: '900', color: colors.white, textAlign: 'right' },
  plannerBody: { padding: 14 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, marginBottom: 10, textAlign: 'right' },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  fieldLabel: { fontSize: 13, fontWeight: '800', color: colors.muted, marginEnd: 8 },
  fieldValue: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.ink, textAlign: 'right' },
  swapRow: { flexDirection: 'row', gap: 8, marginVertical: 8 },
  swapButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
  },
  locateButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
  },
  swapText: { fontSize: 13, fontWeight: '800', color: colors.navy },
  locationNote: { fontSize: 12, color: colors.tealDark, marginTop: 8, textAlign: 'right' },
  resultBox: {
    marginTop: 10,
    backgroundColor: colors.surface2,
    borderRadius: 12,
    padding: 12,
  },
  resultText: { fontSize: 15, fontWeight: '800', color: colors.ink, lineHeight: 24, textAlign: 'right' },
  transfers: { fontSize: 12, fontWeight: '700', color: colors.muted, marginTop: 6, textAlign: 'right' },
  legRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 8, gap: 8 },
  legNum: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.navy,
    color: colors.white,
    fontSize: 12,
    fontWeight: '800',
    textAlign: 'center',
    lineHeight: 22,
  },
  legText: { flex: 1, fontSize: 13, color: colors.ink, lineHeight: 20, textAlign: 'right' },
  lineDetail: { marginTop: 10, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8 },
  lineDetailTitle: { fontSize: 13, fontWeight: '800', color: colors.navy, textAlign: 'right' },
  lineDetailText: { fontSize: 12, color: colors.muted, lineHeight: 18, marginTop: 4, textAlign: 'right' },
  showOnMapButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.navy,
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 12,
  },
  showOnMapText: { color: colors.white, fontSize: 13, fontWeight: '800' },
  sectionHint: { fontSize: 12, color: colors.muted, marginTop: 4, textAlign: 'right' },
  tripCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 14,
    marginTop: 10,
    ...shadows.card,
  },
  tripHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 },
  tripTitle: { flex: 1, fontSize: 14, fontWeight: '800', color: colors.ink, lineHeight: 20, textAlign: 'right' },
  unconfirmedBadge: {
    fontSize: 10,
    fontWeight: '800',
    color: '#92400E',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    overflow: 'hidden',
  },
  tripText: { fontSize: 13, color: colors.muted, lineHeight: 20, marginTop: 8, textAlign: 'right' },
  tripUse: { fontSize: 12, fontWeight: '800', color: colors.tealDark, marginTop: 8, textAlign: 'right' },
  lineHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  lineName: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  count: { fontSize: 12, color: colors.muted },
  stopsList: { marginTop: 12, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8 },
  lineDot: { width: 10, height: 10, borderRadius: 5 },
  stopRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, paddingVertical: 5 },
  timeline: { width: 14, alignItems: 'center', alignSelf: 'stretch' },
  timelineDot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2 },
  timelineLine: { width: 2, flex: 1, marginTop: 2 },
  stopTextWrap: { flex: 1 },
  stopName: { fontSize: 14, color: colors.ink, textAlign: 'right' },
  stopNote: { fontSize: 12, color: colors.muted, marginTop: 2, textAlign: 'right' },
  lineNote: { fontSize: 12, color: colors.muted, lineHeight: 18, marginTop: 6, textAlign: 'right' },
  lineMapButton: {
    marginTop: 10,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: colors.surface2,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
  },
  lineMapText: { fontSize: 13, fontWeight: '800', color: colors.navy },
  hubHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hubName: { flex: 1, fontSize: 14, fontWeight: '800', color: colors.ink, textAlign: 'right' },
  hubCategory: { fontSize: 12, fontWeight: '700', color: colors.tealDark, marginTop: 6, textAlign: 'right' },
  hubDesc: { fontSize: 13, color: colors.muted, lineHeight: 20, marginTop: 6, textAlign: 'right' },
  hubMeta: { fontSize: 12, color: colors.ink, marginTop: 4, textAlign: 'right' },
  hubLink: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, justifyContent: 'flex-end' },
  hubLinkText: { fontSize: 12, fontWeight: '800', color: colors.tealDark },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(7,30,74,0.5)', justifyContent: 'flex-end' },
  modalCard: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    padding: 16,
  },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  modalTitle: { fontSize: 16, fontWeight: '800', color: colors.ink },
  searchInput: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: colors.surface2,
  },
  stopRowText: { flex: 1 },
  stopRowName: { fontSize: 14, color: colors.ink, textAlign: 'right' },
  stopRowDistrict: { fontSize: 12, color: colors.muted, marginTop: 2, textAlign: 'right' },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 24, fontSize: 14 },
});
