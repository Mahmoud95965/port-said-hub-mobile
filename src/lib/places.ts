import { supabase } from './supabase';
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
