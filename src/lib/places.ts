import { supabase } from './supabase';
import { distanceKm } from './transit';
import { mapDbPlace, type DbPlaceRow, type Place } from './types';

// Same public read the website uses after its SEO fix
// (src/app/explore/page.tsx): active, not deleted, newest first.
export async function fetchPlaces(limit = 100): Promise<Place[]> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase
    .from('places')
    .select('*, categories(code)')
    .eq('status', 'active')
    .is('deleted_at', null)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return ((data ?? []) as DbPlaceRow[]).map(mapDbPlace);
}

export async function fetchPlaceById(id: string): Promise<Place | null> {
  if (!supabase) throw new Error('Supabase is not configured');
  const { data, error } = await supabase
    .from('places')
    .select('*, categories(code)')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return mapDbPlace(data as DbPlaceRow);
}

export type PlaceSort = 'newest' | 'top' | 'most';

/**
 * In-app sorting over the already-fetched places (no new query).
 * 'newest' keeps the fetch order (created_at desc). 'top' sorts by
 * rating desc with unrated places last. 'most' sorts by review count desc.
 */
export function sortPlaces(places: Place[], sort: PlaceSort): Place[] {
  if (sort === 'top') {
    return [...places].sort((a, b) => {
      if (a.rating == null && b.rating == null) return 0;
      if (a.rating == null) return 1;
      if (b.rating == null) return -1;
      if (b.rating !== a.rating) return b.rating - a.rating;
      return (b.reviewsCount ?? 0) - (a.reviewsCount ?? 0);
    });
  }
  if (sort === 'most') {
    return [...places].sort((a, b) => (b.reviewsCount ?? 0) - (a.reviewsCount ?? 0));
  }
  return places;
}

/** "الأعلى تقييماً": rating >= 4.5 with >= 20 reviews, best first. Real fields only. */
export function topRatedPlaces(
  places: Place[],
  minRating = 4.5,
  minReviews = 20,
): Place[] {
  return places
    .filter((p) => p.rating != null && p.rating >= minRating && (p.reviewsCount ?? 0) >= minReviews)
    .sort((a, b) => {
      if (b.rating !== a.rating) return (b.rating ?? 0) - (a.rating ?? 0);
      return (b.reviewsCount ?? 0) - (a.reviewsCount ?? 0);
    });
}

export interface NearbyPlace {
  place: Place;
  distanceKm: number;
}

/**
 * Nearest places to a point (haversine, via distanceKm in transit.ts).
 * Only places with real coordinates count — rows with lat/lon 0 are skipped.
 */
export function nearestPlaces(
  places: Place[],
  lat: number,
  lon: number,
  limit = 5,
): NearbyPlace[] {
  return places
    .filter((p) => p.lat !== 0 && p.lon !== 0)
    .map((place) => ({ place, distanceKm: distanceKm(lat, lon, place.lat, place.lon) }))
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

/** Live place counts per category, computed from the fetched places. */
export function categoryCounts(places: Place[]): Record<string, number> {
  const counts: Record<string, number> = {};
  places.forEach((p) => {
    counts[p.cat] = (counts[p.cat] ?? 0) + 1;
  });
  return counts;
}
