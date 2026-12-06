// Partners portal — the same merchant session as the website
// (POST /api/partners/login, GET /api/partners/me,
// GET /api/partners/offers/[id]/claims, POST /api/partners/logout).
//
// Merchant accounts are created by the admin ONLY (no merchant
// self-registration). Login sets a sealed `ps_merchant_session`
// cookie (7 days); the merchant id comes ONLY from that sealed
// session, so a merchant can never open another merchant's data.
// The app stores the cookie value in AsyncStorage (separate key
// from the user ps_session) and sends it back as a
// `Cookie: ps_merchant_session=...` header — React Native fetch
// does not manage cookies on its own (same pattern as src/lib/auth).
//
// Privacy (Mahmoud's rule, 29 Nov 2026): the merchant sees each
// claimant's name AND email (+ tier + date) — never the phone and
// never a device identifier. That is exactly what these endpoints
// return; the app displays nothing more.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { SITE_URL } from './site';

const MERCHANT_SESSION_KEY = 'ps_merchant_session_token';

export interface Merchant {
  id: string;
  name: string;
  email: string;
}

export interface PartnerTier {
  label: string;
  discount: number;
  free_hour: boolean;
  requires_photo: boolean;
}

export interface PartnerClaimant {
  customer_name: string;
  email: string;
  visit_number: number;
  tier_index: number;
  discount_applied: number;
  free_hour: boolean;
  claimed_at: string;
}

export interface PartnerOffer {
  id: string;
  merchant_name: string;
  title_ar: string;
  description_ar: string | null;
  discount_percent: number;
  tiers: PartnerTier[];
  place_id: string | null;
  is_active: boolean;
  claim_cooldown_hours: number;
  stats: {
    total: number;
    byTier: { tier_index: number; count: number }[];
    recent: PartnerClaimant[];
  };
}

export interface PartnerOfferClaims {
  offer: {
    id: string;
    merchant_name: string;
    title_ar: string;
    discount_percent: number;
    tiers: PartnerTier[];
    is_active: boolean;
    claim_cooldown_hours: number;
  };
  claims: PartnerClaimant[];
  total: number;
  byTier: { tier_index: number; count: number }[];
}

export type MerchantResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; needsSignIn: boolean };

export async function getMerchantToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(MERCHANT_SESSION_KEY);
  } catch {
    return null;
  }
}

async function storeMerchantToken(token: string): Promise<void> {
  await AsyncStorage.setItem(MERCHANT_SESSION_KEY, token);
}

async function clearMerchantToken(): Promise<void> {
  await AsyncStorage.removeItem(MERCHANT_SESSION_KEY);
}

/** Pull the ps_merchant_session value out of a Set-Cookie header. */
export function extractMerchantToken(headers: Headers): string | null {
  const raw =
    headers.get('set-cookie') ?? headers.get('Set-Cookie') ?? headers.get('SET-COOKIE');
  if (!raw) return null;
  const m = raw.match(/ps_merchant_session=([^;,]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

async function merchantCall<T>(path: string, init?: RequestInit): Promise<MerchantResult<T>> {
  const token = await getMerchantToken();
  if (!token) {
    return { ok: false, message: 'سجّل دخول التاجر الأول.', needsSignIn: true };
  }
  let res: Response;
  try {
    res = await fetch(`${SITE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Cookie: `ps_merchant_session=${token}`,
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    return { ok: false, message: 'تعذر الاتصال — اتأكد من النت وجرّب تاني.', needsSignIn: false };
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.ok !== true) {
    const msg =
      typeof data.message === 'string' && data.message
        ? data.message
        : 'تعذر تحميل البيانات — جرّب تاني.';
    return { ok: false, message: msg, needsSignIn: res.status === 401 };
  }
  return { ok: true, data: data as unknown as T };
}

function toClaimant(raw: unknown): PartnerClaimant | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  return {
    customer_name: typeof c.customer_name === 'string' ? c.customer_name : '',
    email: typeof c.email === 'string' ? c.email : '',
    visit_number: Number(c.visit_number) || 0,
    tier_index: Number(c.tier_index) || 0,
    discount_applied: Number(c.discount_applied) || 0,
    free_hour: c.free_hour === true,
    claimed_at: typeof c.claimed_at === 'string' ? c.claimed_at : '',
  };
}

function toTier(raw: unknown): PartnerTier {
  const t = (raw ?? {}) as Record<string, unknown>;
  return {
    label: typeof t.label === 'string' ? t.label : '',
    discount: Number(t.discount) || 0,
    free_hour: t.free_hour === true,
    requires_photo: t.requires_photo === true,
  };
}

export async function merchantSignIn(
  email: string,
  password: string,
): Promise<{ ok: true; merchant: Merchant } | { ok: false; message: string }> {
  let res: Response;
  try {
    res = await fetch(`${SITE_URL}/api/partners/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
    });
  } catch {
    return { ok: false, message: 'تعذر الاتصال — اتأكد من النت وجرّب تاني.' };
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.ok !== true) {
    const msg =
      typeof data.message === 'string' && data.message
        ? data.message
        : 'الإيميل أو كلمة السر غير صحيحة.';
    return { ok: false, message: msg };
  }
  const token = extractMerchantToken(res.headers);
  if (token) await storeMerchantToken(token);
  const m = (data.merchant ?? {}) as Record<string, unknown>;
  return {
    ok: true,
    merchant: {
      id: typeof m.id === 'string' ? m.id : '',
      name: typeof m.name === 'string' ? m.name : '',
      email: typeof m.email === 'string' ? m.email : '',
    },
  };
}

export async function fetchMerchantMe(): Promise<
  MerchantResult<{ merchant: Merchant; offers: PartnerOffer[] }>
> {
  const r = await merchantCall<Record<string, unknown>>('/api/partners/me');
  if (!r.ok) return r;
  const m = (r.data.merchant ?? {}) as Record<string, unknown>;
  const offers = (Array.isArray(r.data.offers) ? r.data.offers : []) as Record<string, unknown>[];
  return {
    ok: true,
    data: {
      merchant: {
        id: typeof m.id === 'string' ? m.id : '',
        name: typeof m.name === 'string' ? m.name : '',
        email: typeof m.email === 'string' ? m.email : '',
      },
      offers: offers.map((o) => {
        const stats = (o.stats ?? {}) as Record<string, unknown>;
        const byTier = (Array.isArray(stats.byTier) ? stats.byTier : []) as Record<string, unknown>[];
        const recent = (Array.isArray(stats.recent) ? stats.recent : []) as unknown[];
        return {
          id: typeof o.id === 'string' ? o.id : '',
          merchant_name: typeof o.merchant_name === 'string' ? o.merchant_name : '',
          title_ar: typeof o.title_ar === 'string' ? o.title_ar : '',
          description_ar: typeof o.description_ar === 'string' ? o.description_ar : null,
          discount_percent: Number(o.discount_percent) || 0,
          tiers: Array.isArray(o.tiers) ? (o.tiers as unknown[]).map(toTier) : [],
          place_id: typeof o.place_id === 'string' ? o.place_id : null,
          is_active: o.is_active === true,
          claim_cooldown_hours: Number(o.claim_cooldown_hours) || 0,
          stats: {
            total: Number(stats.total) || 0,
            byTier: byTier.map((t) => ({
              tier_index: Number(t.tier_index) || 0,
              count: Number(t.count) || 0,
            })),
            recent: recent.map(toClaimant).filter((c): c is PartnerClaimant => c !== null),
          },
        };
      }),
    },
  };
}

export async function fetchMerchantOfferClaims(
  offerId: string,
): Promise<MerchantResult<PartnerOfferClaims>> {
  const r = await merchantCall<Record<string, unknown>>(
    `/api/partners/offers/${encodeURIComponent(offerId)}/claims`,
  );
  if (!r.ok) return r;
  const o = (r.data.offer ?? {}) as Record<string, unknown>;
  const claims = (Array.isArray(r.data.claims) ? r.data.claims : []) as unknown[];
  const byTier = (Array.isArray(r.data.byTier) ? r.data.byTier : []) as Record<string, unknown>[];
  return {
    ok: true,
    data: {
      offer: {
        id: typeof o.id === 'string' ? o.id : offerId,
        merchant_name: typeof o.merchant_name === 'string' ? o.merchant_name : '',
        title_ar: typeof o.title_ar === 'string' ? o.title_ar : '',
        discount_percent: Number(o.discount_percent) || 0,
        tiers: Array.isArray(o.tiers) ? (o.tiers as unknown[]).map(toTier) : [],
        is_active: o.is_active === true,
        claim_cooldown_hours: Number(o.claim_cooldown_hours) || 0,
      },
      claims: claims.map(toClaimant).filter((c): c is PartnerClaimant => c !== null),
      total: typeof r.data.total === 'number' ? r.data.total : claims.length,
      byTier: byTier.map((t) => ({
        tier_index: Number(t.tier_index) || 0,
        count: Number(t.count) || 0,
      })),
    },
  };
}

export async function merchantSignOut(): Promise<void> {
  const token = await getMerchantToken();
  try {
    if (token) {
      await fetch(`${SITE_URL}/api/partners/logout`, {
        method: 'POST',
        headers: { Cookie: `ps_merchant_session=${token}` },
      });
    }
  } catch {
    // Best effort — the local session is cleared regardless.
  }
  await clearMerchantToken();
}
