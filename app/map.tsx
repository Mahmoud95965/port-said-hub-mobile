// Map — places + transit stops + lines on a native map.
// react-native-maps IS included in Expo Go for SDK 58 (Expo docs:
// "No additional setup is required when testing your project using
// Expo Go"). On Android it uses Google Maps; in Expo Go it renders with
// Expo's own key. A standalone APK has no Google Maps API key (none
// exists), so its Google base tiles render blank — the fallback below
// draws OpenStreetMap tiles (UrlTile) with the Google base map turned
// off (mapType="none") ONLY in a standalone Android build, detected
// via Constants.executionEnvironment. Expo Go keeps the default
// Google behaviour. OSM tiles are credited in the legend when active.
// All pins come from live data: places from Supabase (same fetch as
// Explore), stops from GET /api/transit with STOP_COORDINATES as fallback.
// No invented coordinates anywhere.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { router, useLocalSearchParams } from 'expo-router';
import MapView, { Marker, Polyline, UrlTile } from 'react-native-maps';
import * as Location from 'expo-location';
import { categoryByCode, colors } from '@/lib/theme';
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

export default function MapScreen() {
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

  if (Platform.OS === 'web') {
    return (
      <View style={styles.webFallback}>
        <FontAwesome5 name="map-marked-alt" size={40} color={colors.navy} />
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
        showsMyLocationButton={false}>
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
              pinColor={colors.teal}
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
              pinColor={colors.gold}
            />
          ))}
        {TRANSIT_HUBS.map((h) => (
          <Marker
            key={h.id}
            coordinate={{ latitude: h.lat, longitude: h.lon }}
            title={h.name}
            description={h.category}
            pinColor={colors.navy}
          />
        ))}
        {overlay && overlayCoords.length > 1 ? (
          <Polyline
            coordinates={overlayCoords}
            strokeColor={overlay.kind === 'route' ? colors.navy : colors.teal}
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

      <View style={styles.togglesRow}>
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

      <Pressable style={styles.locateFab} onPress={handleLocate} disabled={locating}>
        {locating ? (
          <ActivityIndicator size="small" color={colors.white} />
        ) : (
          <FontAwesome5 name="location-arrow" size={16} color={colors.white} solid />
        )}
      </Pressable>
      {locationNote ? (
        <View style={styles.locationNoteBox}>
          <Text style={styles.locationNote}>{locationNote}</Text>
        </View>
      ) : null}
      {placesError ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{placesError}</Text>
        </View>
      ) : null}

      <View style={styles.legend}>
        <Text style={styles.legendText}>
          <Text style={{ color: colors.teal }}>●</Text> أماكن{'  '}
          <Text style={{ color: colors.gold }}>●</Text> محطات{'  '}
          <Text style={{ color: colors.navy }}>●</Text> مراكز نقل
          {useOsmTiles ? '  ·  © OpenStreetMap' : ''}
        </Text>
        {catTitle ? <Text style={styles.legendSub}>تصنيف: {catTitle}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.paper },
  map: { flex: 1 },
  webFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  webFallbackText: { fontSize: 15, color: colors.ink, textAlign: 'center', lineHeight: 24 },
  topOverlay: { position: 'absolute', top: 12, left: 0, right: 0, gap: 8 },
  routeBanner: {
    marginHorizontal: 12,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 12,
  },
  routeBannerText: { fontSize: 14, fontWeight: '800', color: colors.ink, lineHeight: 22, textAlign: 'right' },
  routeBannerSub: { fontSize: 12, color: colors.muted, marginTop: 4, textAlign: 'right' },
  chipsContent: { paddingHorizontal: 12, gap: 8 },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontSize: 12, fontWeight: '800', color: colors.ink },
  chipTextOn: { color: colors.white },
  togglesRow: {
    position: 'absolute',
    bottom: 64,
    left: 12,
    flexDirection: 'row',
    gap: 8,
  },
  toggle: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  toggleOn: { backgroundColor: colors.teal, borderColor: colors.teal },
  toggleText: { fontSize: 12, fontWeight: '800', color: colors.ink },
  toggleTextOn: { color: colors.white },
  locateFab: {
    position: 'absolute',
    bottom: 64,
    right: 12,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  locationNoteBox: {
    position: 'absolute',
    bottom: 120,
    left: 12,
    right: 12,
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 10,
  },
  locationNote: { fontSize: 12, color: colors.tealDark, textAlign: 'center' },
  errorBox: {
    position: 'absolute',
    bottom: 120,
    left: 12,
    right: 12,
    backgroundColor: colors.surface,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.danger,
    padding: 10,
  },
  errorText: { fontSize: 12, color: colors.danger, textAlign: 'center' },
  legend: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    right: 12,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 10,
    paddingVertical: 6,
  },
  legendText: { fontSize: 12, color: colors.ink, fontWeight: '700' },
  legendSub: { fontSize: 11, color: colors.muted, fontWeight: '700', marginTop: 2 },
});
