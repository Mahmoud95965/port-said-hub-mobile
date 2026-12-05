// Live check: fetch active places from the same Supabase project as the
// website, using the same query the website's explore page uses.
// Run: node scripts/test-supabase.mjs
import { readFileSync } from 'node:fs';

const env = readFileSync(new URL('../.env', import.meta.url), 'utf8');
const get = (k) => env.split('\n').find((l) => l.startsWith(k + '='))?.slice(k.length + 1).trim();

const SUPABASE_URL = get('EXPO_PUBLIC_SUPABASE_URL');
const ANON = get('EXPO_PUBLIC_SUPABASE_ANON_KEY');

const res = await fetch(
  `${SUPABASE_URL}/rest/v1/places?select=id,name_ar,area_ar,categories(code)&status=eq.active&deleted_at=is.null&limit=3&order=created_at.desc`,
  { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } },
);
const rows = await res.json();
console.log('HTTP', res.status, '| sample rows:', JSON.stringify(rows, null, 0).slice(0, 400));

const countRes = await fetch(
  `${SUPABASE_URL}/rest/v1/places?select=id&status=eq.active&deleted_at=is.null`,
  { headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, Prefer: 'count=exact' } },
);
console.log('active places count:', countRes.headers.get('content-range'));
