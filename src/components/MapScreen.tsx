// MapScreen — the shared map, extracted from app/map.tsx (redesign v2)
// so it can be hosted in TWO places with identical logic:
//   - the Map TAB: app/(tabs)/map.tsx renders <MapScreen inTab />
//   - the Stack route: app/map.tsx renders <MapScreen /> (preserves
//     the /map route + deep link, incl. ?from=&to= / ?line= / ?place= /
//     ?cat= params from Transport and the assistant).
//
// Logic preserved from the original: places from Supabase (same fetch
// as Explore, coordinates only), stops + lines from GET /api/transit
// with the in-code fallback, transit hubs, planned-route / line
// overlays (derived from params, user chip choice wins once tapped),
// OSM UrlTile fallback with the Google base map off ONLY in a
// standalone Android build (no Google Maps API key exists there),
// Expo Go keeps Google tiles. All pins come from live data — no
// invented coordinates anywhere.
//
// Added in the redesign: a selected-place preview card (tap a marker)
// with a details action and a directions action, and an `inTab` prop
// that lifts the floating UI above the bottom tab bar when hosted
// inside the tabs navigator.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { LocateFixed, Map as MapIcon, Navigation } from 'lucide-react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';
import MapView, { Marker, Polyline, UrlTile } from 'react-native-maps';
import * as Location from 'expo-location';
import { categoryByCode, colors, fonts, radii, spacing } from '@/lib/theme';
import { fetchPlaces } from '@/lib/places';
import type { Place } from '@/lib/types';
import {
  PORT_SAID_CENTER,
  TRANSIT_HUBS,
  buildRouteText,
  fallbackNetwork,
  fetchTransitData,
  linePathCoords,
  networkFromData,
  planRouteFromNet,
  routePathCoords,
  type ActiveNetwork,
  type TransitData,
} from '@/lib/transit';

type Overlay =
  | { kind: 'route'; legs: { l: string; f: string; t: string }[]; from: string; to: string }
  | { kind: 'line'; name: string }
  | null;

function firstParam(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

export function MapScreen({ inTab = false }: { inTab?: boolean }) {
  const params = useLocalSearchParams();
  const mapRef = useRef<MapView>(null);
  const [places, setPlaces] = useState<Place[]>([]);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [transitData, setTransitData] = useState<TransitData | null>(null);
  const [overlayChoice, setOverlayChoice] = useState<Overlay | 'unset'>('unset');
  const [showPlaces, setShowPlaces] = useState(true);
  const [showStops, setShowStops] = useState(true);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const [userLoc, setUserLoc] = useState<{ latitude: number; longitude: number } | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null);

  const paramFrom = firstParam(params.from);
  const paramTo = firstParam(params.to);
  const paramLine = firstParam(params.line);
  const paramPlace = firstParam(params.place);
  const paramCat = firstParam(params.cat);

  // Standalone Android builds have no Google Maps API key, so the
  // Google base tiles render blank — draw OSM tiles instead (the
  // Google base map is switched off below). Expo Go keeps Google.
  const useOsmTiles =
    Platform.OS === 'android' &&
    Constants.executionEnvironment === ExecutionEnvironment.Standalone;

  // Assistant actions: focus one place, or filter markers by category.
  const focusedPlace = useMemo(
    () => places.find((p) => p.id === paramPlace),
    [places, paramPlace],
  );
  const visiblePlaces = useMemo(
    () => (paramCat ? places.filter((p) => p.cat === paramCat) : places),
    [places, paramCat],
  );
  const catTitle = paramCat ? categoryByCode(paramCat)?.title : undefined;

  // Show the focused place's preview card. State is adjusted during
  // render (the documented React pattern for syncing state with a prop),
  // never inside an effect.
  const [prevFocusedPlace, setPrevFocusedPlace] = useState<Place | undefined>(focusedPlace);
  if (focusedPlace !== prevFocusedPlace) {
    setPrevFocusedPlace(focusedPlace);
    if (focusedPlace) setSelectedPlace(focusedPlace);
  }

  // Animate to the focused place once its coordinates are loaded
  // (a ref call, not state — safe inside an effect).
  useEffect(() => {
    if (focusedPlace) {
      mapRef.current?.animateToRegion(
        {
          latitude: focusedPlace.lat,
          longitude: focusedPlace.lon,
          latitudeDelta: 0.02,
          longitudeDelta: 0.02,
        },
        800,
      );
    }
  }, [focusedPlace]);

  useEffect(() => {
    let cancelled = false;
    fetchPlaces(100).then(
      (list) => {
        if (!cancelled) setPlaces(list.filter((p) => p.lat !== 0 && p.lon !== 0));
      },
      () => {
        if (!cancelled) setPlacesError('تعذر تحميل الأماكن — تحقق من الاتصال.');
      },
    );
    fetchTransitData().then((d) => {
      if (!cancelled) setTransitData(d);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const network: ActiveNetwork = useMemo(
    () => (transitData ? networkFromData(transitData) : fallbackNetwork()),
    [transitData],
  );

  // Planned route from the planner (from/to params) and line from the
  // transport tab are derived, not set in an effect: the user's chip
  // choice (overlayChoice) wins once they tap one.
  const routeOverlay: Overlay = useMemo(() => {
    if (!paramFrom || !paramTo) return null;
    const legs = planRouteFromNet(paramFrom, paramTo, network.net, network.bans);
    if (!legs || legs.length === 0) return null;
    return { kind: 'route', legs, from: paramFrom, to: paramTo };
  }, [paramFrom, paramTo, network]);
  const lineOverlay: Overlay = useMemo(
    () =>
      paramLine && network.linesByName[paramLine]
        ? { kind: 'line', name: paramLine }
        : null,
    [paramLine, network],
  );
  const overlay: Overlay =
    overlayChoice === 'unset' ? (routeOverlay ?? lineOverlay) : overlayChoice;

  const lines = useMemo(() => Object.values(network.linesByName), [network]);

  const linesForStop = useMemo(() => {
    const map: Record<string, string[]> = {};
    Object.entries(network.net).forEach(([line, stops]) => {
      stops.forEach((s) => {
        (map[s] = map[s] || []).push(line);
      });
    });
    return map;
  }, [network]);

  const overlayCoords = useMemo(() => {
    if (!overlay) return [];
    if (overlay.kind === 'line') return linePathCoords(overlay.name, network);
    return routePathCoords(overlay.legs, network);
  }, [overlay, network]);

  const routeInstruction =
    overlay?.kind === 'route' ? buildRouteText(overlay.legs, network.stopsByName) : '';

  const handleLocate = () => {
    setLocating(true);
    setLocationNote(null);
    Location.requestForegroundPermissionsAsync()
      .then((perm) => {
        if (perm.status !== 'granted') {
          setLocationNote('تم رفض إذن الموقع.');
          setLocating(false);
          return null;
        }
        return Location.getCurrentPositionAsync({});
      })
      .then((pos) => {
        if (!pos) return;
        const { latitude, longitude } = pos.coords;
        setUserLoc({ latitude, longitude });
        mapRef.current?.animateToRegion(
          { latitude, longitude, latitudeDelta: 0.03, longitudeDelta: 0.03 },
          800,
        );
        setLocating(false);
      })
      .catch(() => {
        setLocationNote('تعذر تحديد موقعك الحالي.');
        setLocating(false);
      });
  };

  const openDirections = (place: Place) => {
    const url =
      place.mapsUrl ??
      `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`;
    void Linking.openURL(url);
  };

  // Floating UI sits above the tab bar when hosted in the tabs
  // navigator (tab bar ≈ 64 + safe-area ≈ 76 total).
  const lift = inTab ? 76 : 0;

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webFallback}>
        <MapIcon size={40} color={colors.primary} />
        <Text style={styles.webFallbackText}>الخريطة متاحة على أندرويد وآيفون — جرّبها من تطبيق Expo Go أو من نسخة الـ APK.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        initialRegion={{
          latitude: PORT_SAID_CENTER.latitude,
          longitude: PORT_SAID_CENTER.longitude,
          latitudeDelta: 0.15,
          longitudeDelta: 0.15,
        }}
        mapType={useOsmTiles ? 'none' : 'standard'}
        showsUserLocation={!!userLoc}
        showsMyLocationButton={false}
        onPress={() => setSelectedPlace(null)}>
        {useOsmTiles ? (
          <UrlTile
            urlTemplate="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            maximumZ={19}
            flipY={false}
          />
        ) : null}
        {showPlaces &&
          visiblePlaces.map((p) => (
            <Marker
              key={p.id}
              coordinate={{ latitude: p.lat, longitude: p.lon }}
              title={p.name}
              description={p.area || undefined}
              pinColor={colors.primary}
              onPress={() => setSelectedPlace(p)}
              onCalloutPress={() => router.push(`/place/${p.id}`)}
            />
          ))}
        {showStops &&
          Object.values(network.stopsByName).map((s) => (
            <Marker
              key={s.name}
              coordinate={{ latitude: s.lat, longitude: s.lon }}
              title={s.name}
              description={`خطوط: ${(linesForStop[s.name] || []).join('، ')}`}
              pinColor={colors.warning}
            />
          ))}
        {TRANSIT_HUBS.map((h) => (
          <Marker
            key={h.id}
            coordinate={{ latitude: h.lat, longitude: h.lon }}
            title={h.name}
            description={h.category}
            pinColor={colors.primaryDeep}
          />
        ))}
        {overlay && overlayCoords.length > 1 ? (
          <Polyline
            coordinates={overlayCoords}
            strokeColor={overlay.kind === 'route' ? colors.primary : colors.accent}
            strokeWidth={4}
          />
        ) : null}
      </MapView>

      <View style={styles.topOverlay}>
        {overlay?.kind === 'route' ? (
          <View style={styles.routeBanner}>
            <Text style={styles.routeBannerText}>{routeInstruction}</Text>
            <Text style={styles.routeBannerSub}>
              من {overlay.from} إلى {overlay.to}
            </Text>
          </View>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsContent}>
          <Pressable
            style={[styles.chip, !overlay && styles.chipOn]}
            onPress={() => setOverlayChoice(null)}>
            <Text style={[styles.chipText, !overlay && styles.chipTextOn]}>الكل</Text>
          </Pressable>
          {lines.map((l) => (
            <Pressable
              key={l.name}
              style={[styles.chip, overlay?.kind === 'line' && overlay.name === l.name && styles.chipOn]}
              onPress={() =>
                setOverlayChoice(
                  overlay?.kind === 'line' && overlay.name === l.name ? null : { kind: 'line', name: l.name },
                )
              }>
              <Text
                style={[
                  styles.chipText,
                  overlay?.kind === 'line' && overlay.name === l.name && styles.chipTextOn,
                ]}>
                خط {l.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={[styles.togglesRow, { bottom: 64 + lift }]}>
        <Pressable
          style={[styles.toggle, showPlaces && styles.toggleOn]}
          onPress={() => setShowPlaces((v) => !v)}>
          <Text style={[styles.toggleText, showPlaces && styles.toggleTextOn]}>الأماكن</Text>
        </Pressable>
        <Pressable
          style={[styles.toggle, showStops && styles.toggleOn]}
          onPress={() => setShowStops((v) => !v)}>
          <Text style={[styles.toggleText, showStops && styles.toggleTextOn]}>المحطات</Text>
        </Pressable>
      </View>

      <Pressable style={[styles.locateFab, { bottom: 64 + lift }]} onPress={handleLocate} disabled={locating}>
        {locating ? (
          <ActivityIndicator size="small" color={colors.surface} />
        ) : (
          <LocateFixed size={16} color={colors.surface} />
        )}
      </Pressable>
      {locationNote ? (
        <View style={[styles.locationNoteBox, { bottom: 120 + lift }]}>
          <Text style={styles.locationNote}>{locationNote}</Text>
        </View>
      ) : null}
      {placesError ? (
        <View style={[styles.errorBox, { bottom: 120 + lift }]}>
          <Text style={styles.errorText}>{placesError}</Text>
        </View>
      ) : null}

      {selectedPlace ? (
        <View style={[styles.previewCard, { bottom: 124 + lift }]}>
          <View style={styles.previewText}>
            <Text style={styles.previewName} numberOfLines={1}>
              {selectedPlace.name}
            </Text>
            <Text style={styles.previewMeta} numberOfLines={1}>
              {selectedPlace.area}
              {selectedPlace.rating != null ? ` · ★ ${selectedPlace.rating.toFixed(1)}` : ''}
            </Text>
          </View>
          <Pressable
            style={styles.previewButton}
            onPress={() => router.push(`/place/${selectedPlace.id}`)}>
            <Text style={styles.previewButtonText}>التفاصيل</Text>
          </Pressable>
          <Pressable
            style={[styles.previewButton, styles.previewButtonOutline]}
            onPress={() => openDirections(selectedPlace)}>
            <Navigation size={13} color={colors.primary} />
            <Text style={[styles.previewButtonText, styles.previewButtonTextOutline]}>الاتجاهات</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={[styles.legend, { bottom: 12 + lift }]}>
        <Text style={styles.legendText}>
          <Text style={{ color: colors.primary }}>●</Text> أماكن{'  '}
          <Text style={{ color: colors.warning }}>●</Text> محطات{'  '}
          <Text style={{ color: colors.primaryDeep }}>●</Text> مراكز نقل
          {useOsmTiles ? '  ·  © OpenStreetMap' : ''}
        </Text>
        {catTitle ? <Text style={styles.legendSub}>تصنيف: {catTitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  map: { flex: 1 },
  webFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md },
  webFallbackText: { fontSize: 15, fontFamily: fonts.regular, color: colors.text, textAlign: 'center', lineHeight: 24 },
  topOverlay: { position: 'absolute', top: spacing.md, left: 0, right: 0, gap: spacing.sm },
  routeBanner: {
    marginHorizontal: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  routeBannerText: { fontSize: 14, fontFamily: fonts.bold, color: colors.text, lineHeight: 22, textAlign: 'right' },
  routeBannerSub: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 4, textAlign: 'right' },
  chipsContent: { paddingHorizontal: spacing.md, gap: spacing.sm },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 12, fontFamily: fonts.bold, color: colors.text },
  chipTextOn: { color: colors.surface },
  togglesRow: {
    position: 'absolute',
    left: spacing.md,
    flexDirection: 'row',
    gap: spacing.sm,
  },
  toggle: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
  },
  toggleOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  toggleText: { fontSize: 12, fontFamily: fonts.bold, color: colors.text },
  toggleTextOn: { color: colors.surface },
  locateFab: {
    position: 'absolute',
    right: spacing.md,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationNoteBox: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 10,
  },
  locationNote: { fontSize: 12, fontFamily: fonts.regular, color: colors.primary, textAlign: 'center' },
  errorBox: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.danger,
    padding: 10,
  },
  errorText: { fontSize: 12, fontFamily: fonts.regular, color: colors.danger, textAlign: 'center' },
  previewCard: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
  },
  previewText: { flex: 1 },
  previewName: { fontSize: 15, fontFamily: fonts.bold, color: colors.text, textAlign: 'right' },
  previewMeta: { fontSize: 12, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 4, textAlign: 'right' },
  previewButton: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  previewButtonOutline: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  previewButtonText: { color: colors.surface, fontSize: 13, fontFamily: fonts.bold },
  previewButtonTextOutline: { color: colors.primary },
  legend: {
    position: 'absolute',
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: radii.sm,
    paddingVertical: 6,
  },
  legendText: { fontSize: 12, fontFamily: fonts.bold, color: colors.text },
  legendSub: { fontSize: 11, fontFamily: fonts.regular, color: colors.textSecondary, marginTop: 2 },
});
