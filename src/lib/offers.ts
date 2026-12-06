// Offers — same data and claim rules as the website.
//
// List: GET https://port-said-hub.site/api/offers (public, same endpoint
// the website's OffersView and scan page use). The `offers` table itself
// is NOT readable with the anon key (verified: the REST read returns []
// under RLS), so the app must use the API — never invent offers locally.
//
// Claim: POST /api/offers/claim with { offer_id, device_id } and the
// website session cookie. Identity is the signed-in ACCOUNT (user_id),
// so the same person claiming from another phone still counts correctly.
// The server enforces: sign-in required, offer active, 10-minute
// anti-double-tap, per-offer cooldown (e.g. 24h for +90), and tier
// selection by visit count — capped at the last tier that does NOT
// require a comment (that tier is earned by writing a comment on the
// shop's page, not by scanning). All messages below come from the API
// verbatim; nothing is invented here.

import { SITE_URL } from './site';
import { getDeviceId, getSessionToken } from './auth';

export interface OfferTier {
  label: string;
  discount: number;
  free_hour: boolean;
  requires_photo: boolean;
}

export interface Offer {
  id: string;
  merchant_name: string;
  title_ar: string;
  description_ar: string | null;
  discount_percent: number;
  tiers: OfferTier[];
  place_id: string | null;
  claim_cooldown_hours: number;
  created_at: string | null;
}

export interface Claim {
  customer_name: string;
  tier_index: number;
  tier_label: string;
  discount: number;
  free_hour: boolean;
  visit_number?: number;
  photo_tier?: { label: string; discount: number; free_hour: boolean } | null;
}

export type ClaimOutcome =
  | {
      ok: true;
      already_claimed_today?: boolean;
      already_claimed?: boolean;
      next_claim_at?: string | null;
      claim: Claim;
    }
  | { ok: false; message: string; needsSignIn: boolean };

function toOffer(raw: unknown): Offer | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  if (typeof o.id !== 'string') return null;
  const tiers = Array.isArray(o.tiers)
    ? (o.tiers as Record<string, unknown>[]).map((t) => ({
        label: typeof t.label === 'string' ? t.label : '',
        discount: Number(t.discount) || 0,
        free_hour: t.free_hour === true,
        requires_photo: t.requires_photo === true,
      }))
    : [];
  return {
    id: o.id,
    merchant_name: typeof o.merchant_name === 'string' ? o.merchant_name : '',
    title_ar: typeof o.title_ar === 'string' ? o.title_ar : '',
    description_ar: typeof o.description_ar === 'string' ? o.description_ar : null,
    discount_percent: Number(o.discount_percent) || 0,
    tiers,
    place_id: typeof o.place_id === 'string' ? o.place_id : null,
    claim_cooldown_hours: Number(o.claim_cooldown_hours) || 0,
    created_at: typeof o.created_at === 'string' ? o.created_at : null,
  };
}

export async function fetchOffers(): Promise<Offer[]> {
  const res = await fetch(`${SITE_URL}/api/offers`);
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || !Array.isArray(data.offers)) {
    throw new Error('تعذر تحميل العروض — اتأكد من النت وجرّب تاني.');
  }
  return (data.offers as unknown[]).map(toOffer).filter((o): o is Offer => o !== null);
}

export async function fetchOfferById(id: string): Promise<Offer | null> {
  // Same as the website's scan page: load the public list, find by id.
  const offers = await fetchOffers();
  return offers.find((o) => o.id === id) ?? null;
}

export async function claimOffer(offerId: string): Promise<ClaimOutcome> {
  const token = await getSessionToken();
  if (!token) {
    return {
      ok: false,
      message: 'سجّل دخولك الأول عشان تحصل على العرض.',
      needsSignIn: true,
    };
  }
  let res: Response;
  try {
    res = await fetch(`${SITE_URL}/api/offers/claim`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `ps_session=${token}`,
      },
      body: JSON.stringify({ offer_id: offerId, device_id: await getDeviceId() }),
    });
  } catch {
    return { ok: false, message: 'تعذر الاتصال — اتأكد من النت وجرّب تاني.', needsSignIn: false };
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.ok !== true) {
    const message =
      typeof data.message === 'string' && data.message
        ? data.message
        : 'تعذر تسجيل الزيارة — جرّب تاني.';
    return { ok: false, message, needsSignIn: res.status === 401 };
  }
  const claimRaw = (data.claim ?? {}) as Record<string, unknown>;
  const photoTierRaw = claimRaw.photo_tier as Record<string, unknown> | null | undefined;
  const claim: Claim = {
    customer_name: typeof claimRaw.customer_name === 'string' ? claimRaw.customer_name : '',
    tier_index: Number(claimRaw.tier_index) || 0,
    tier_label: typeof claimRaw.tier_label === 'string' ? claimRaw.tier_label : '',
    discount: Number(claimRaw.discount) || 0,
    free_hour: claimRaw.free_hour === true,
    visit_number: typeof claimRaw.visit_number === 'number' ? claimRaw.visit_number : undefined,
    photo_tier: photoTierRaw
      ? {
          label: typeof photoTierRaw.label === 'string' ? photoTierRaw.label : '',
          discount: Number(photoTierRaw.discount) || 0,
          free_hour: photoTierRaw.free_hour === true,
        }
      : null,
  };
  return {
    ok: true,
    already_claimed_today: data.already_claimed_today === true,
    already_claimed: data.already_claimed === true,
    next_claim_at: typeof data.next_claim_at === 'string' ? data.next_claim_at : null,
    claim,
  };
}
