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
// Google sign-in is NOT wired here yet: the website's Google flow needs a
// Supabase Auth OAuth redirect to https://port-said-hub.site/auth/callback
// (a web page that exchanges the PKCE code in the browser), and an app
// redirect (portsaidhub://auth/callback) is not in the Supabase redirect
// allow-list — a dashboard step only Mahmoud can do. See the note on the
// Account screen. Email sign-in works with the same account as the website.

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SITE_URL } from './site';

const SESSION_KEY = 'ps_session_token';
const DEVICE_KEY = 'ps_device_id';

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
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<SiteUser | null>(null);
  const [loading, setLoading] = useState(true);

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

  const signOut = useCallback(async () => {
    const token = await getSessionToken();
    try {
      if (token) await callWebsiteApi('/api/auth/logout', { method: 'POST', token });
    } catch {
      // Best effort — the local session is cleared regardless.
    }
    await clearSessionToken();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, signIn, signUp, signOut, refresh }),
    [user, loading, signIn, signUp, signOut, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
