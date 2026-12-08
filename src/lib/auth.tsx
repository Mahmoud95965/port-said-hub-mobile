// Auth against the WEBSITE's own account system — NOT Supabase Auth.
//
// The website (Port Said Hub) does not use Supabase Auth for user accounts:
// accounts live in the custom `users` table (scrypt password hash) and the
// session is a sealed `ps_session` cookie issued by
// POST /api/auth/login and /api/auth/register, read back by
// GET /api/auth/me, and revoked by POST /api/auth/logout.
// The claim endpoint (POST /api/offers/claim) accepts ONLY that cookie —
// a Supabase Auth (auth.users) identity is a disjoint account that the
// claim endpoint cannot see, so signing in through supabase.auth would
// leave the user unable to claim any offer. That is why the app signs in
// through the same website endpoints and stores the cookie value in
// AsyncStorage, sending it back as a `Cookie: ps_session=...` header
// (React Native fetch does not manage cookies on its own).
//
// Google sign-in IS wired here (via the website's bridge — see below).
// Supabase dashboard step (redirect allow-list entry
// `portsaidhub://auth/callback`) is done — Mahmoud added it 9 Dec 2026.
// The OAuth return lands on the app/auth/callback route, which completes
// the sign-in; email sign-in works with the same account as the website.
//
// How it ends in the WEBSITE session (not a Supabase Auth identity):
// the app opens the Supabase Google OAuth URL in the system browser
// (expo-web-browser) with redirect `portsaidhub://auth/callback`,
// exchanges the PKCE code in-app for a Supabase session, then POSTs
// that session's access token to the website's POST /api/auth/google —
// the same bridge the website's /auth/callback page uses. The server
// verifies the token, looks the Google email up in the custom `users`
// table, and seals the ps_session cookie when the account exists. The
// app stores that cookie value exactly like an email sign-in, so
// offer claims work the same way. A first-time Google user (no website
// account yet) gets their name/email pre-filled into the app's
// register form, same as the website's Google signup form.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as WebBrowser from 'expo-web-browser';
import { SITE_URL } from './site';
import { supabase } from './supabase';

// Android: lets the auth session finish and return to the app.
WebBrowser.maybeCompleteAuthSession();

/** Must match the app scheme in app.json, the Supabase Auth redirect
 * allow-list, and the app/auth/callback route that catches the return. */
export const GOOGLE_REDIRECT_URL = 'portsaidhub://auth/callback';

const SESSION_KEY = 'ps_session_token';
const DEVICE_KEY = 'ps_device_id';

// One completion per Google authorization code. The OAuth return reaches
// the app twice — the pending openAuthSessionAsync promise resolves AND
// Expo Router opens the /auth/callback route for the same deep link — so
// both paths share one completion and the PKCE code is never exchanged
// twice.
const googleCompletions = new Map<string, Promise<GoogleAuthResult>>();

// Same user shape the website's /api/auth/* endpoints return.
export interface SiteUser {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  role: string;
  type?: string;
  gov?: string;
  institution?: string;
  gender?: string;
  points?: number;
  avatar?: string;
  email_verified?: boolean;
  staff?: boolean;
  must_change_password?: boolean;
}

export type Gender = 'male' | 'female';
export type UserType = 'student' | 'visitor' | 'local';

export interface RegisterFields {
  name: string;
  email: string;
  phone: string;
  password: string;
  gender: Gender;
  user_type: UserType;
  governorate: string;
  institution: string;
}

export interface AuthResult {
  ok: boolean;
  message?: string;
}

export interface GoogleAuthResult extends AuthResult {
  /** User closed the browser / dismissed the flow — not an error. */
  cancelled?: boolean;
  /** Google email has no website account yet — complete registration. */
  needsRegistration?: boolean;
  google?: { email: string; name: string };
}

/** Same strong-password rules as the website (src/lib/auth/admin.ts). */
export function validateStrongPassword(password: string): string | null {
  if (!password || password.length < 12) {
    return 'كلمة المرور يجب أن تكون 12 حرفاً على الأقل.';
  }
  if (!/[a-z]/.test(password)) {
    return 'كلمة المرور يجب أن تحتوي على حرف صغير (a-z) واحد على الأقل.';
  }
  if (!/[A-Z]/.test(password)) {
    return 'كلمة المرور يجب أن تحتوي على حرف كبير (A-Z) واحد على الأقل.';
  }
  if (!/[0-9]/.test(password)) {
    return 'كلمة المرور يجب أن تحتوي على رقم واحد على الأقل.';
  }
  if (!/[^A-Za-z0-9]/.test(password)) {
    return 'كلمة المرور يجب أن تحتوي على رمز واحد على الأقل (مثل ! @ # $ %).';
  }
  return null;
}

// ---------------------------------------------------------------------------
// Session token + device id (AsyncStorage)
// ---------------------------------------------------------------------------

export async function getSessionToken(): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

async function storeSessionToken(token: string): Promise<void> {
  await AsyncStorage.setItem(SESSION_KEY, token);
}

async function clearSessionToken(): Promise<void> {
  await AsyncStorage.removeItem(SESSION_KEY);
}

let cachedDeviceId: string | null = null;

/**
 * Persistent device id (website mirror: localStorage `ps_device_id`).
 * Only a secondary record for the server — identity is the account.
 */
export async function getDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;
  try {
    const stored = await AsyncStorage.getItem(DEVICE_KEY);
    if (stored) {
      cachedDeviceId = stored;
      return stored;
    }
  } catch {
    // fall through to generating one
  }
  const id = `app-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
  cachedDeviceId = id;
  try {
    await AsyncStorage.setItem(DEVICE_KEY, id);
  } catch {
    // in-memory id is still usable for this run
  }
  return id;
}

/**
 * Pull the ps_session value out of a Set-Cookie header. React Native's
 * fetch exposes response headers through Headers.get — the cookie value
 * itself is base64url, so it never contains ';' or ','.
 */
export function extractSessionToken(headers: Headers): string | null {
  const raw =
    headers.get('set-cookie') ?? headers.get('Set-Cookie') ?? headers.get('SET-COOKIE');
  if (!raw) return null;
  const m = raw.match(/ps_session=([^;,]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

// ---------------------------------------------------------------------------
// Website API calls
// ---------------------------------------------------------------------------

interface ApiCall {
  res: Response;
  data: Record<string, unknown>;
}

async function callWebsiteApi(
  path: string,
  options: { method?: string; body?: unknown; token?: string | null } = {},
): Promise<ApiCall> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) headers.Cookie = `ps_session=${options.token}`;
  const res = await fetch(`${SITE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { res, data };
}

function apiMessage(data: Record<string, unknown>, fallback: string): string {
  return typeof data.message === 'string' && data.message ? data.message : fallback;
}

function toSiteUser(raw: unknown): SiteUser | null {
  if (!raw || typeof raw !== 'object') return null;
  const u = raw as Record<string, unknown>;
  if (typeof u.id !== 'string' || typeof u.name !== 'string') return null;
  return {
    id: u.id,
    name: u.name,
    email: typeof u.email === 'string' ? u.email : null,
    phone: typeof u.phone === 'string' ? u.phone : null,
    role: typeof u.role === 'string' ? u.role : 'user',
    type: typeof u.type === 'string' ? u.type : undefined,
    gov: typeof u.gov === 'string' ? u.gov : undefined,
    institution: typeof u.institution === 'string' ? u.institution : undefined,
    gender: typeof u.gender === 'string' ? u.gender : undefined,
    points: typeof u.points === 'number' ? u.points : undefined,
    avatar: typeof u.avatar === 'string' ? u.avatar : undefined,
    email_verified: typeof u.email_verified === 'boolean' ? u.email_verified : undefined,
    staff: typeof u.staff === 'boolean' ? u.staff : undefined,
    must_change_password:
      typeof u.must_change_password === 'boolean' ? u.must_change_password : undefined,
  };
}

// ---------------------------------------------------------------------------
// Auth context
// ---------------------------------------------------------------------------

interface AuthContextValue {
  user: SiteUser | null;
  loading: boolean;
  signIn: (identifier: string, password: string) => Promise<AuthResult>;
  signUp: (fields: RegisterFields) => Promise<AuthResult>;
  signInWithGoogle: () => Promise<GoogleAuthResult>;
  /** Complete a Google sign-in from a PKCE authorization code (shared by
   * the in-app browser flow and the /auth/callback route). */
  completeGoogleSignIn: (code: string) => Promise<GoogleAuthResult>;
  /** Google identity awaiting registration (the bridge said the email has
   * no website account yet) — the Account screen pre-fills the form
   * from it. Cleared on sign-out. */
  pendingGoogleRegistration: { email: string; name: string } | null;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SiteUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingGoogleRegistration, setPendingGoogleRegistration] = useState<{
    email: string;
    name: string;
  } | null>(null);

  // All setState calls happen in promise continuations (after the first
  // await) — never synchronously, so an effect may call this.
  const refresh = useCallback(async () => {
    const token = await getSessionToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await callWebsiteApi('/api/auth/me', { token });
      const me = data.ok === true ? toSiteUser(data.user) : null;
      if (me) {
        setUser(me);
      } else {
        await clearSessionToken();
        setUser(null);
      }
    } catch {
      // Offline — keep the stored session; the next claim attempt will
      // surface the real state from the server.
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  // Restore the stored session on mount — promise continuations only
  // (stage-1 pattern): the effect never calls setState synchronously.
  // `refresh` below is the same flow exposed for explicit re-checks.
  useEffect(() => {
    let cancelled = false;
    getSessionToken()
      .then(async (token) => {
        if (cancelled) return;
        if (!token) {
          setUser(null);
          return;
        }
        try {
          const { data } = await callWebsiteApi('/api/auth/me', { token });
          if (cancelled) return;
          const me = data.ok === true ? toSiteUser(data.user) : null;
          if (me) {
            setUser(me);
          } else {
            await clearSessionToken();
            if (!cancelled) setUser(null);
          }
        } catch {
          if (!cancelled) setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const signIn = useCallback(async (identifier: string, password: string) => {
    try {
      const { res, data } = await callWebsiteApi('/api/auth/login', {
        method: 'POST',
        body: { identifier: identifier.trim(), password },
      });
      if (!res.ok || data.ok !== true) {
        return { ok: false, message: apiMessage(data, 'بيانات تسجيل الدخول غير صحيحة.') };
      }
      const token = extractSessionToken(res.headers);
      if (token) await storeSessionToken(token);
      const signedIn = toSiteUser(data.user);
      if (signedIn) setUser(signedIn);
      // The login body already carries the user; if the cookie could not
      // be captured, the next /me call will report the real state.
      return { ok: true };
    } catch {
      return { ok: false, message: 'تعذر الاتصال — اتأكد من النت وجرّب تاني.' };
    }
  }, []);

  const signUp = useCallback(async (fields: RegisterFields) => {
    try {
      const body: Record<string, unknown> = {
        name: fields.name.trim(),
        email: fields.email.trim().toLowerCase(),
        phone: fields.phone.trim(),
        password: fields.password,
        gender: fields.gender,
        user_type: fields.user_type,
        governorate: fields.user_type === 'local' ? 'بورسعيد' : fields.governorate.trim(),
        institution: fields.user_type === 'student' ? fields.institution.trim() : undefined,
      };
      const { res, data } = await callWebsiteApi('/api/auth/register', {
        method: 'POST',
        body,
      });
      if (!res.ok || data.ok !== true) {
        return { ok: false, message: apiMessage(data, 'تعذر إنشاء الحساب.') };
      }
      const token = extractSessionToken(res.headers);
      if (token) await storeSessionToken(token);
      const created = toSiteUser(data.user);
      if (created) setUser(created);
      return { ok: true };
    } catch {
      return { ok: false, message: 'تعذر الاتصال — اتأكد من النت وجرّب تاني.' };
    }
  }, []);

  // Shared completion for a Google sign-in from a PKCE authorization
  // code: exchange it for a Supabase session, bridge the verified
  // identity to the website session, and store the ps_session cookie
  // exactly like an email sign-in. Called both by signInWithGoogle
  // (pending browser session) and by the /auth/callback route (deep
  // link) — the map above makes concurrent calls for the same code
  // share one completion.
  const completeGoogleSignIn = useCallback(async (code: string): Promise<GoogleAuthResult> => {
    const inFlight = googleCompletions.get(code);
    if (inFlight) return inFlight;
    const run = (async (): Promise<GoogleAuthResult> => {
      try {
        if (!supabase) {
          return {
            ok: false,
            message: 'تسجيل الدخول بـ Google مش مفعّل — بيانات Supabase ناقصة في التطبيق.',
          };
        }
        // If the code was already exchanged (by the other path racing
        // this one, or by an earlier attempt), the Supabase session is
        // already stored — reuse its access token instead of exchanging
        // the code a second time.
        let accessToken: string | undefined;
        try {
          const { data } = await supabase.auth.getSession();
          accessToken = data.session?.access_token;
        } catch {
          accessToken = undefined;
        }
        if (!accessToken) {
          const { data: exchanged, error: exchangeError } =
            await supabase.auth.exchangeCodeForSession(code);
          if (exchangeError || !exchanged.session?.access_token) {
            return { ok: false, message: 'تعذّر إكمال تسجيل الدخول بـ Google — جرّب تاني.' };
          }
          accessToken = exchanged.session.access_token;
        }
        // Bridge the verified Google identity to the website session —
        // same endpoint the website's /auth/callback page calls. The
        // server verifies the token and seals the ps_session cookie for
        // the website account matching this Google email.
        const { res, data: bridged } = await callWebsiteApi('/api/auth/google', {
          method: 'POST',
          body: { accessToken },
        });
        if (!res.ok || bridged.ok !== true) {
          return { ok: false, message: apiMessage(bridged, 'تعذّر تسجيل الدخول بـ Google.') };
        }
        if (bridged.exists === false) {
          // First-time Google user: no website account yet. The Account
          // screen pre-fills the register form with this identity.
          const google = bridged.google as { email?: unknown; name?: unknown } | undefined;
          const identity = {
            email: typeof google?.email === 'string' ? google.email : '',
            name: typeof google?.name === 'string' ? google.name : '',
          };
          setPendingGoogleRegistration(identity);
          return { ok: false, needsRegistration: true, google: identity };
        }
        const token = extractSessionToken(res.headers);
        if (token) await storeSessionToken(token);
        const signedIn = toSiteUser(bridged.user);
        if (signedIn) setUser(signedIn);
        return { ok: true };
      } catch {
        return { ok: false, message: 'تعذر الاتصال — اتأكد من النت وجرّب تاني.' };
      }
    })();
    googleCompletions.set(code, run);
    try {
      return await run;
    } finally {
      googleCompletions.delete(code);
    }
  }, []);

  const signInWithGoogle = useCallback(async (): Promise<GoogleAuthResult> => {
    if (Platform.OS === 'web') {
      return {
        ok: false,
        message: 'تسجيل الدخول بـ Google متاح من تطبيق الموبايل — جرّبه من التطبيق مش من المتصفح.',
      };
    }
    if (!supabase) {
      return { ok: false, message: 'تسجيل الدخول بـ Google مش مفعّل — بيانات Supabase ناقصة في التطبيق.' };
    }
    try {
      // 1. Ask Supabase for the Google OAuth URL (PKCE; the code verifier
      // is stored in AsyncStorage by the Supabase client). The browser
      // redirect is skipped so WE open the URL and catch the return.
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: GOOGLE_REDIRECT_URL, skipBrowserRedirect: true },
      });
      if (error || !data.url) {
        // The common cause is the missing dashboard step: the redirect
        // URL is not in Supabase's allow-list yet.
        return {
          ok: false,
          message:
            'تعذّر بدء تسجيل الدخول بـ Google — غالبًا لسه ناقص إضافة رابط العودة portsaidhub://auth/callback في لوحة تحكم Supabase. دخول الإيميل شغال عادي.',
        };
      }

      // 2. System browser → Google consent → back to the app scheme.
      const result = await WebBrowser.openAuthSessionAsync(data.url, GOOGLE_REDIRECT_URL);
      if (result.type !== 'success' || !result.url) {
        return { ok: false, cancelled: true };
      }
      let code: string | null = null;
      let oauthError: string | null = null;
      try {
        const params = new URL(result.url).searchParams;
        code = params.get('code');
        oauthError = params.get('error');
      } catch {
        code = null;
      }
      if (oauthError || !code) {
        return { ok: false, message: 'تم إلغاء تسجيل الدخول بـ Google أو تعذّر إكماله.' };
      }

      // 3. Exchange the PKCE code and bridge to the website session.
      // Shared with the /auth/callback route, which the same deep link
      // also opens — one completion per code, never exchanged twice
      // (see completeGoogleSignIn).
      return completeGoogleSignIn(code);
    } catch {
      return { ok: false, message: 'تعذر الاتصال — اتأكد من النت وجرّب تاني.' };
    }
  }, [completeGoogleSignIn]);

  const signOut = useCallback(async () => {
    const token = await getSessionToken();
    try {
      if (token) await callWebsiteApi('/api/auth/logout', { method: 'POST', token });
    } catch {
      // Best effort — the local session is cleared regardless.
    }
    try {
      await supabase?.auth.signOut();
    } catch {
      // Best effort — the website session is the one that matters.
    }
    await clearSessionToken();
    setPendingGoogleRegistration(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      signIn,
      signUp,
      signInWithGoogle,
      completeGoogleSignIn,
      pendingGoogleRegistration,
      signOut,
      refresh,
    }),
    [
      user,
      loading,
      signIn,
      signUp,
      signInWithGoogle,
      completeGoogleSignIn,
      pendingGoogleRegistration,
      signOut,
      refresh,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
