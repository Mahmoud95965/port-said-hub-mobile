// Admin — the same server-gated endpoints as the website
// (src/app/api/admin/*, AdminDashboard.tsx).
//
// Access on the website is ONLY the single admin account
// (portsaidhub@gmail.com) — the server checks the sealed session's
// email (src/lib/auth/requireAdmin.ts + isAdminSession) and answers
// 403 for anyone else. The app mirrors that gate client-side with
// isAdminEmail so the section only shows for the admin account, but
// the real gate is the server: every call below sends the ps_session
// cookie and surfaces the server's own 403 message when it is not
// the admin. Nothing here bypasses that gate.
//
// Endpoints mirrored (essentials only — the full dashboard tables
// are too wide for a phone; counts + feedback + offers + claims):
//   GET /api/admin/overview  — counts + latest users/places + staff + activity log
//   GET /api/admin/feedback?kind&status — feedback list (latest 100)
//   PATCH /api/admin/feedback { id, status } — new | in_progress | resolved
//   GET /api/admin/offers?active — all offers + claims_count
//   GET /api/admin/offers/claims?offer_id= — one offer's claims (latest 100)

import { SITE_URL } from './site';
import { getSessionToken } from './auth';

/** The single admin account — same as the website's ADMIN_EMAIL. */
export const ADMIN_EMAIL = 'portsaidhub@gmail.com';

/** Mirror of the website's isAdminEmail (trim + lowercase compare). */
export function isAdminEmail(email: string | null | undefined): boolean {
  return typeof email === 'string' && email.trim().toLowerCase() === ADMIN_EMAIL;
}

export type AdminResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; forbidden: boolean };

export interface AdminCounts {
  users: number;
  placesActive: number;
  placesTotal: number;
  visits: number;
  stories: number;
  storiesPublished: number;
  feedbackNew: number;
  offersActive: number;
}

export interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: string;
  role: string;
  created_at: string;
}

export interface AdminPlaceRow {
  id: string;
  name: string;
  area: string;
  category: string;
  status: string;
  created_at: string;
}

export interface AdminOverview {
  counts: AdminCounts;
  users: AdminUserRow[];
  places: AdminPlaceRow[];
  staffList: { id: string; name: string; email: string; phone: string; role: string; status: string }[];
  activityLog: {
    id: string;
    actor_name: string;
    actor_role: string;
    tag: string;
    severity: string;
    description: string;
    created_at: string;
  }[];
}

export type FeedbackStatus = 'new' | 'in_progress' | 'resolved';
export type FeedbackKindFilter = 'suggestion' | 'complaint' | 'all';

export interface AdminFeedbackRow {
  id: string;
  user_id: string;
  user_name: string | null;
  user_email: string | null;
  kind: string;
  message: string;
  status: FeedbackStatus;
  created_at: string;
}

export interface AdminOfferRow {
  id: string;
  merchant_name: string;
  title_ar: string;
  description_ar: string | null;
  discount_percent: number;
  tiers: { label: string; discount: number; free_hour: boolean; requires_photo: boolean }[];
  place_id: string | null;
  place_name: string | null;
  is_active: boolean;
  claim_cooldown_hours: number;
  claims_count: number;
  created_at: string;
  updated_at: string;
}

export interface AdminClaimRow {
  id: string;
  customer_name: string;
  visit_number: number;
  tier_index: number;
  discount_applied: number;
  free_hour: boolean;
  claimed_at: string;
}

const FALLBACK = 'تعذر تحميل البيانات — اتأكد من النت وجرّب تاني.';

async function adminCall<T>(path: string, init?: RequestInit): Promise<AdminResult<T>> {
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, message: 'سجّل الدخول أولاً.', forbidden: true };
  }
  let res: Response;
  try {
    res = await fetch(`${SITE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        Cookie: `ps_session=${token}`,
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    return { ok: false, message: FALLBACK, forbidden: false };
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.ok !== true) {
    const msg =
      typeof data.message === 'string' && data.message ? data.message : FALLBACK;
    return { ok: false, message: msg, forbidden: res.status === 403 || res.status === 401 };
  }
  return { ok: true, data: data as unknown as T };
}

function toCounts(raw: Record<string, unknown>): AdminCounts {
  const c = (raw.counts ?? {}) as Record<string, unknown>;
  const n = (k: string) => (typeof c[k] === 'number' ? (c[k] as number) : 0);
  return {
    users: n('users'),
    placesActive: n('placesActive'),
    placesTotal: n('placesTotal'),
    visits: n('visits'),
    stories: n('stories'),
    storiesPublished: n('storiesPublished'),
    feedbackNew: n('feedbackNew'),
    offersActive: n('offersActive'),
  };
}

export async function fetchAdminOverview(): Promise<AdminResult<AdminOverview>> {
  const r = await adminCall<Record<string, unknown>>('/api/admin/overview');
  if (!r.ok) return r;
  const d = r.data;
  const users = (Array.isArray(d.users) ? d.users : []) as Record<string, unknown>[];
  const places = (Array.isArray(d.places) ? d.places : []) as Record<string, unknown>[];
  const staffList = (Array.isArray(d.staffList) ? d.staffList : []) as Record<string, unknown>[];
  const activityLog = (Array.isArray(d.activityLog) ? d.activityLog : []) as Record<string, unknown>[];
  return {
    ok: true,
    data: {
      counts: toCounts(d),
      users: users.map((u) => ({
        id: typeof u.id === 'string' ? u.id : '',
        name: typeof u.name === 'string' ? u.name : '',
        email: typeof u.email === 'string' ? u.email : '',
        phone: typeof u.phone === 'string' ? u.phone : '',
        status: typeof u.status === 'string' ? u.status : '',
        role: typeof u.role === 'string' ? u.role : '',
        created_at: typeof u.created_at === 'string' ? u.created_at : '',
      })),
      places: places.map((p) => ({
        id: typeof p.id === 'string' ? p.id : '',
        name: typeof p.name === 'string' ? p.name : '',
        area: typeof p.area === 'string' ? p.area : '',
        category: typeof p.category === 'string' ? p.category : '',
        status: typeof p.status === 'string' ? p.status : '',
        created_at: typeof p.created_at === 'string' ? p.created_at : '',
      })),
      staffList: staffList.map((s) => ({
        id: typeof s.id === 'string' ? s.id : '',
        name: typeof s.name === 'string' ? s.name : '',
        email: typeof s.email === 'string' ? s.email : '',
        phone: typeof s.phone === 'string' ? s.phone : '',
        role: typeof s.role === 'string' ? s.role : '',
        status: typeof s.status === 'string' ? s.status : '',
      })),
      activityLog: activityLog.map((l) => ({
        id: typeof l.id === 'string' ? l.id : '',
        actor_name: typeof l.actor_name === 'string' ? l.actor_name : '',
        actor_role: typeof l.actor_role === 'string' ? l.actor_role : '',
        tag: typeof l.tag === 'string' ? l.tag : '',
        severity: typeof l.severity === 'string' ? l.severity : '',
        description: typeof l.description === 'string' ? l.description : '',
        created_at: typeof l.created_at === 'string' ? l.created_at : '',
      })),
    },
  };
}

export async function fetchAdminFeedback(
  kind: FeedbackKindFilter = 'all',
  status: FeedbackStatus | 'all' = 'all',
): Promise<AdminResult<{ feedback: AdminFeedbackRow[]; counts: { total: number; new: number } }>> {
  const q = `?kind=${kind}&status=${status}`;
  const r = await adminCall<Record<string, unknown>>(`/api/admin/feedback${q}`);
  if (!r.ok) return r;
  const rows = (Array.isArray(r.data.feedback) ? r.data.feedback : []) as Record<string, unknown>[];
  const counts = (r.data.counts ?? {}) as Record<string, unknown>;
  return {
    ok: true,
    data: {
      feedback: rows.map((f) => ({
        id: typeof f.id === 'string' ? f.id : '',
        user_id: typeof f.user_id === 'string' ? f.user_id : '',
        user_name: typeof f.user_name === 'string' ? f.user_name : null,
        user_email: typeof f.user_email === 'string' ? f.user_email : null,
        kind: typeof f.kind === 'string' ? f.kind : '',
        message: typeof f.message === 'string' ? f.message : '',
        status:
          f.status === 'in_progress' || f.status === 'resolved' ? f.status : 'new',
        created_at: typeof f.created_at === 'string' ? f.created_at : '',
      })),
      counts: {
        total: typeof counts.total === 'number' ? counts.total : rows.length,
        new: typeof counts.new === 'number' ? counts.new : 0,
      },
    },
  };
}

export async function updateFeedbackStatus(
  id: string,
  status: FeedbackStatus,
): Promise<AdminResult<{ id: string; status: FeedbackStatus }>> {
  const r = await adminCall<Record<string, unknown>>('/api/admin/feedback', {
    method: 'PATCH',
    body: JSON.stringify({ id, status }),
  });
  if (!r.ok) return r;
  const f = (r.data.feedback ?? {}) as Record<string, unknown>;
  return {
    ok: true,
    data: {
      id: typeof f.id === 'string' ? f.id : id,
      status:
        f.status === 'in_progress' || f.status === 'resolved' ? f.status : status,
    },
  };
}

export async function fetchAdminOffers(): Promise<
  AdminResult<{ offers: AdminOfferRow[]; counts: { total: number; active: number } }>
> {
  const r = await adminCall<Record<string, unknown>>('/api/admin/offers');
  if (!r.ok) return r;
  const rows = (Array.isArray(r.data.offers) ? r.data.offers : []) as Record<string, unknown>[];
  const counts = (r.data.counts ?? {}) as Record<string, unknown>;
  return {
    ok: true,
    data: {
      offers: rows.map((o) => ({
        id: typeof o.id === 'string' ? o.id : '',
        merchant_name: typeof o.merchant_name === 'string' ? o.merchant_name : '',
        title_ar: typeof o.title_ar === 'string' ? o.title_ar : '',
        description_ar: typeof o.description_ar === 'string' ? o.description_ar : null,
        discount_percent: Number(o.discount_percent) || 0,
        tiers: Array.isArray(o.tiers)
          ? (o.tiers as Record<string, unknown>[]).map((t) => ({
              label: typeof t.label === 'string' ? t.label : '',
              discount: Number(t.discount) || 0,
              free_hour: t.free_hour === true,
              requires_photo: t.requires_photo === true,
            }))
          : [],
        place_id: typeof o.place_id === 'string' ? o.place_id : null,
        place_name: typeof o.place_name === 'string' ? o.place_name : null,
        is_active: o.is_active === true,
        claim_cooldown_hours: Number(o.claim_cooldown_hours) || 0,
        claims_count: Number(o.claims_count) || 0,
        created_at: typeof o.created_at === 'string' ? o.created_at : '',
        updated_at: typeof o.updated_at === 'string' ? o.updated_at : '',
      })),
      counts: {
        total: typeof counts.total === 'number' ? counts.total : rows.length,
        active: typeof counts.active === 'number' ? counts.active : 0,
      },
    },
  };
}

export async function fetchAdminOfferClaims(
  offerId: string,
): Promise<AdminResult<{ claims: AdminClaimRow[]; total: number }>> {
  const r = await adminCall<Record<string, unknown>>(
    `/api/admin/offers/claims?offer_id=${encodeURIComponent(offerId)}`,
  );
  if (!r.ok) return r;
  const rows = (Array.isArray(r.data.claims) ? r.data.claims : []) as Record<string, unknown>[];
  return {
    ok: true,
    data: {
      claims: rows.map((c) => ({
        id: typeof c.id === 'string' ? c.id : '',
        customer_name: typeof c.customer_name === 'string' ? c.customer_name : '',
        visit_number: Number(c.visit_number) || 0,
        tier_index: Number(c.tier_index) || 0,
        discount_applied: Number(c.discount_applied) || 0,
        free_hour: c.free_hour === true,
        claimed_at: typeof c.claimed_at === 'string' ? c.claimed_at : '',
      })),
      total: typeof r.data.total === 'number' ? r.data.total : rows.length,
    },
  };
}
