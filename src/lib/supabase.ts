import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';

// Same Supabase project as the website ("Tolzy", ref txnmrfhctdbmgpipqiay).
// The anon key is public by design — it ships in the live website's JS bundle.
// Stage 1 uses anonymous reads only (public places). Auth (stage 2) will add
// AsyncStorage-backed session persistence; until then the client uses the
// default in-memory storage, which keeps the app fully Expo Go compatible.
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
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    })
  : null;
