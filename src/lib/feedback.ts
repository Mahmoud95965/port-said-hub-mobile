// Feedback — same endpoint as the website (POST /api/feedback,
// src/app/api/feedback/route.ts, FeedbackView.tsx).
//
// The session decides the user (the server inserts user_id from the
// ps_session cookie, status always 'new'); rate limit 5 / hour per
// user. The message must be 5-2000 characters.
//
// There is NO endpoint to list the user's own feedback — the website
// has only this POST route (no GET), and /api/user exposes only
// avatar + favorites. The app therefore offers submit-only; it does
// not invent a list endpoint or read the feedback table directly
// (the public INSERT policy was dropped; writes are server-only).

import { SITE_URL } from './site';
import { getSessionToken } from './auth';

export type FeedbackKind = 'suggestion' | 'complaint';

export interface FeedbackResult {
  ok: boolean;
  message?: string;
  needsSignIn?: boolean;
}

export async function submitFeedback(
  kind: FeedbackKind,
  message: string,
): Promise<FeedbackResult> {
  const token = await getSessionToken();
  if (!token) {
    return { ok: false, message: 'سجّل الدخول أولاً لإرسال ملاحظتك.', needsSignIn: true };
  }
  let res: Response;
  try {
    res = await fetch(`${SITE_URL}/api/feedback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `ps_session=${token}`,
      },
      body: JSON.stringify({ kind, message: message.trim() }),
    });
  } catch {
    return { ok: false, message: 'تعذر الاتصال — اتأكد من النت وجرّب تاني.' };
  }
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || data.ok !== true) {
    const msg =
      typeof data.message === 'string' && data.message
        ? data.message
        : 'تعذّر الإرسال، حاول مجدداً.';
    return { ok: false, message: msg, needsSignIn: res.status === 401 };
  }
  return { ok: true };
}
