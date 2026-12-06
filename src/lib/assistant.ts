// AI assistant — the same endpoint and rules as the website
// (POST /api/assistant, src/app/api/assistant/route.ts).
//
// The website's assistant answers only from live DB data (places +
// transit), replies concisely (2-4 lines), and is per-user: the
// server reads the signed-in account from the ps_session cookie, so
// the app sends the same cookie as the website's AssistantChat.
// Rate limits: 10 messages / minute per user, 30 / minute per IP
// (the server answers 429 with its own message — shown verbatim).
//
// Response: { ok, reply, suggestedPlaces, mapAction, userDistrict }.
// suggestedPlaces are live places only (id + name + area + category
// + coordinates + discount + distance); mapAction is one of
// focusPlace / showPlaces / showCategory / planRoute — the app shows
// it as an action button instead of auto-executing it (the website
// auto-navigates after its typewriter finishes; on a phone an
// explicit button is clearer).

import { SITE_URL } from './site';
import { getSessionToken } from './auth';

export interface SuggestedPlace {
  id: string;
  n: string;
  cat: string;
  a: string;
  lat: number;
  lon: number;
  disc?: number;
  distanceKm?: number;
}

export type AssistantMapAction =
  | { kind: 'focusPlace'; placeId: string }
  | { kind: 'showPlaces'; placeIds: string[] }
  | { kind: 'showCategory'; cat: string }
  | { kind: 'planRoute'; from: string; to: string };

export interface AssistantReply {
  reply: string;
  suggestedPlaces: SuggestedPlace[];
  mapAction: AssistantMapAction | null;
  userDistrict: string | null;
  provider?: string;
}

export type AssistantResult =
  | { ok: true; data: AssistantReply }
  | { ok: false; message: string; needsSignIn: boolean };

/** One chat turn — same shape the website sends as `history`. */
export interface HistoryTurn {
  role: 'me' | 'bot';
  text: string;
}

function toSuggestedPlace(raw: unknown): SuggestedPlace | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  if (typeof p.id !== 'string' || typeof p.n !== 'string') return null;
  return {
    id: p.id,
    n: p.n,
    cat: typeof p.cat === 'string' ? p.cat : '',
    a: typeof p.a === 'string' ? p.a : '',
    lat: Number(p.lat) || 0,
    lon: Number(p.lon) || 0,
    disc: typeof p.disc === 'number' ? p.disc : undefined,
    distanceKm: typeof p.distanceKm === 'number' ? p.distanceKm : undefined,
  };
}

function toMapAction(raw: unknown): AssistantMapAction | null {
  if (!raw || typeof raw !== 'object') return null;
  const a = raw as Record<string, unknown>;
  if (a.kind === 'focusPlace' && typeof a.placeId === 'string') {
    return { kind: 'focusPlace', placeId: a.placeId };
  }
  if (a.kind === 'showPlaces' && Array.isArray(a.placeIds)) {
    const ids = (a.placeIds as unknown[]).filter(
      (x): x is string => typeof x === 'string',
    );
    if (ids.length > 0) return { kind: 'showPlaces', placeIds: ids };
    return null;
  }
  if (a.kind === 'showCategory' && typeof a.cat === 'string') {
    return { kind: 'showCategory', cat: a.cat };
  }
  if (
    a.kind === 'planRoute' &&
    typeof a.from === 'string' &&
    typeof a.to === 'string'
  ) {
    return { kind: 'planRoute', from: a.from, to: a.to };
  }
  return null;
}

export async function askAssistant(
  message: string,
  history: HistoryTurn[],
  userLocation: { lat: number; lng: number } | null,
): Promise<AssistantResult> {
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, message: 'سجّل الدخول أولاً لاستخدام المساعد.', needsSignIn: true };
  }
  let res: Response;
  try {
    res = await fetch(`${SITE_URL}/api/assistant`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `ps_session=${token}`,
      },
      body: JSON.stringify({
        message,
        history: history.slice(-6).map((t) => ({ role: t.role, text: t.text })),
        userLocation,
      }),
    });
  } catch {
    return { ok: false, message: 'تعذر الاتصال — اتأكد من النت وجرّب تاني.', needsSignIn: false };
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.ok !== true) {
    const msg =
      typeof data.message === 'string' && data.message
        ? data.message
        : 'تعذر معالجة الرسالة — جرّب تاني.';
    return { ok: false, message: msg, needsSignIn: res.status === 401 };
  }
  return {
    ok: true,
    data: {
      reply: typeof data.reply === 'string' ? data.reply : '',
      suggestedPlaces: Array.isArray(data.suggestedPlaces)
        ? (data.suggestedPlaces as unknown[])
            .map(toSuggestedPlace)
            .filter((p): p is SuggestedPlace => p !== null)
        : [],
      mapAction: toMapAction(data.mapAction),
      userDistrict: typeof data.userDistrict === 'string' ? data.userDistrict : null,
      provider: typeof data.provider === 'string' ? data.provider : undefined,
    },
  };
}
