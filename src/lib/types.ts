// Types ported from the website's src/types/index.ts (Place) and the
// public `places` table columns used by the website's explore page.

export interface DbPlaceRow {
  id: string;
  name_ar: string | null;
  area_ar: string | null;
  description_ar: string | null;
  latitude: number | null;
  longitude: number | null;
  visit_points?: number | null;
  discount_percent?: number | null;
  coupon_cost_points?: number | null;
  rating?: number | null;
  ratings_count?: number | null;
  phone?: string | null;
  hours?: string | null;
  maps_url?: string | null;
  address?: string | null;
  type_ar?: string | null;
  place_id?: string | null;
  status?: string | null;
  created_at?: string | null;
  categories?: { code: string } | null;
}

export interface Place {
  id: string;
  cat: string;
  name: string;
  area: string;
  description: string;
  lat: number;
  lon: number;
  visitPoints: number;
  discount: number;
  couponCost: number;
  rating?: number;
  reviewsCount?: number;
  phone?: string;
  hours?: string;
  mapsUrl?: string;
  address?: string;
  typeAr?: string;
}

export function mapDbPlace(item: DbPlaceRow): Place {
  return {
    id: item.id,
    cat: item.categories?.code || 'fun',
    name: item.name_ar || '',
    area: item.area_ar || '',
    description: item.description_ar || '',
    lat: Number(item.latitude ?? 0),
    lon: Number(item.longitude ?? 0),
    visitPoints: item.visit_points || 20,
    discount: item.discount_percent || 0,
    couponCost: item.coupon_cost_points || 0,
    rating: item.rating != null ? Number(item.rating) : undefined,
    reviewsCount: item.ratings_count ?? undefined,
    phone: item.phone || undefined,
    hours: item.hours || undefined,
    mapsUrl: item.maps_url || undefined,
    address: item.address || undefined,
    typeAr: item.type_ar || undefined,
  };
}
