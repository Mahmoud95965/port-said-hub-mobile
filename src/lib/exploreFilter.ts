// Shared Explore navigation state — the fix for the expo-router 58
// category bug.
//
// expo-router 58 drops params on a push to an already-mounted tab route,
// so `router.push({ pathname: '/explore', params: { cat } })` from Home
// never reaches Explore's `useLocalSearchParams`. Home therefore writes
// the intended filter here FIRST, then pushes to /explore, and Explore
// applies the store on focus (useFocusEffect).
//
// `version` is incremented by every mutation. Explore keeps the last
// version it applied; it re-applies only when the version changed, so
// tapping the Explore TAB itself (no new navigation) never clears a
// filter the user already applied. Navigations that must clear stale
// state (hero search, "أحدث الأماكن" show-all) set the full filter
// explicitly — { cat: null, sort: 'newest', query: null }.
//
// URL params remain a cold deep-link fallback: /explore?cat=fun still
// filters on a cold start, when the store was never set (version 0).
// When the store WAS set, it takes precedence over params.
import type { PlaceSort } from '@/lib/places';

export interface ExploreFilter {
  cat: string | null;
  sort: PlaceSort;
  query: string | null;
}

export const DEFAULT_EXPLORE_FILTER: ExploreFilter = {
  cat: null,
  sort: 'newest',
  query: null,
};

/** Mutable shared filter. Read it only on focus / navigation, never render from it directly. */
export const exploreFilter: ExploreFilter = { ...DEFAULT_EXPLORE_FILTER };

/** Monotonic counter, bumped by every set/clear. Explore applies the store only when this changes. */
export let exploreFilterVersion = 0;

export function setExploreFilter(patch: Partial<ExploreFilter>): void {
  if (patch.cat !== undefined) exploreFilter.cat = patch.cat;
  if (patch.sort !== undefined) exploreFilter.sort = patch.sort;
  if (patch.query !== undefined) exploreFilter.query = patch.query;
  exploreFilterVersion += 1;
}

export function clearExploreFilter(): void {
  exploreFilter.cat = null;
  exploreFilter.sort = 'newest';
  exploreFilter.query = null;
  exploreFilterVersion += 1;
}
