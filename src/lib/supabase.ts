import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

// Same Supabase project as the website ("Tolzy", ref txnmrfhctdbmgpipqiay).
// The anon key is public by design — it ships in the live website's JS bundle.
// Stage 2 wires AsyncStorage-backed session persistence into the client
// (needed by Supabase Auth for the future Google sign-in bridge; the
// website account session itself lives in src/lib/auth.tsx).
//
// SSR guard: AsyncStorage's web implementation reads window.localStorage,
// which does not exist during the web SSR render on the dev server (Node)
// — constructing the client with it there crashes `npx expo start`
// outright (ReferenceError: window is not defined). The guard must be
// platform-based, not a bare `typeof window` check: Hermes on native has
// no window either, so only the Node SSR case (web platform + no window)
// gets the in-memory fallback.
const memoryStorage = {
  getItem: async (_key: string): Promise<string | null> => null,
  setItem: async (_key: string, _value: string): Promise<void> => {},
  removeItem: async (_key: string): Promise<void> => {},
};
const authStorage =
  Platform.OS === 'web' && typeof window === 'undefined' ? memoryStorage : AsyncStorage;
const supabaseUrl =
  process.env.EXPO_PUBLIC_SUPABASE_URL ??
  (Constants.expoConfig?.extra?.supabaseUrl as string | undefined) ??
  '';
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const isSupabaseConfigured = (): boolean =>
  !!supabaseUrl && !!supabaseAnonKey && !supabaseUrl.includes('your-project');

export const supabase = isSupabaseConfigured()
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: authStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        // PKCE is required: @supabase/auth-js defaults to the implicit flow,
        // which returns tokens in the URL fragment (#access_token=...) that
        // the app never reads — signInWithGoogle and the callback route only
        // read the ?code= query param, so `code` was always null and Google
        // sign-in always failed. PKCE makes Supabase return ?code= instead.
        flowType: 'pkce',
      },
    })
  : null;
