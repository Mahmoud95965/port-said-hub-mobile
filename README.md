# Port Said Hub — Mobile App (Stage 1)

React Native + Expo (TypeScript) — the mobile version of
[Port Said Hub](https://port-said-hub.site) (Next.js repo `Mahmoud95965/PortSaid`).
Same design, same Supabase backend, same data in real time.

## Stage 1 — what works now

- Bottom tabs: الرئيسية / استكشف / العروض / المواصلات / حسابي
- Home: hero + category grid (same 12 categories as the website) + places list
- Explore: search + category filter + places list
- Place detail: name, category, rating, description, address, hours,
  discount badge, call button, directions button
- Transport tab: the 5 real transit lines with their stops (from the website)
- Offers + Account tabs: clearly-labelled placeholders — real screens land in
  stage 2 (offers + QR claim, auth with email + Google)

All places come live from the **same Supabase project as the website**
("Tolzy", `txnmrfhctdbmgpipqiay`) — no mock or fake data anywhere.
Public read used: `places` where `status = 'active'` and `deleted_at is null`,
ordered by `created_at` desc — the exact query the website's explore page uses.

## Run it (Expo Go — no store publishing)

```bash
cd port-said-hub-mobile
npm install
npx expo start
```

Then scan the QR code with the **Expo Go** app on your phone
(Android / iOS). The app is Arabic-first RTL.

## Config

`.env` holds the public Supabase URL + anon key (public by design — the same
key ships inside the live website's JS bundle). Never put the service-role
key in this repo.

## Stages ahead

- **Stage 2:** Offers screen (live offers) + QR scanner for claiming,
  auth (email + Google, AsyncStorage session persistence).
- **Stage 3:** Transport route planner (live `/api/transit` data) + map
  (react-native-maps / MapLibre).
- **Stage 4:** AI assistant, feedback, admin dashboard, partners portal.
- **Later:** standalone GitHub repo + EAS build + store publishing
  (Google Play / App Store) — only when Mahmoud approves.

## Verify

```bash
npx tsc --noEmit          # typecheck
node scripts/test-supabase.mjs   # live places fetch count
npx expo start            # dev server (Expo Go)
```
