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

## Logo

The header logo is the adopted Port Said Hub logo (21 Nov 2026), cropped
to its emblem only (lighthouse + sun + Suez Canal Authority building +
ship + phone with map pin) — the artwork is not recolored or altered.
`src/components/AppHeader.tsx` shows the mark next to the screen title
on every tab and stack screen; the Home hero shows it larger.

- `assets/images/logo-mark.png` — the cropped emblem (512×512 PNG).
- `src/lib/logoImage.ts` — the identical artwork as a bundled data URI,
  which is what the app actually displays. It exists because the GitHub
  connector used to push this repo cannot push binary files, so the PNG
  alone would not reach a fresh clone; the data URI keeps the logo in
  the repo as tracked text.

## Google sign-in

Implemented in `src/lib/auth.tsx` (`signInWithGoogle`, button on the
Account tab). It ends in the **website's own session** (sealed
`ps_session` cookie), not a Supabase Auth identity: the app opens the
Supabase Google OAuth URL in the system browser with redirect
`portsaidhub://auth/callback`, exchanges the PKCE code in-app, then
POSTs the Supabase access token to the website's `POST /api/auth/google`
— the same bridge the website's `/auth/callback` page uses. An existing
website account signs straight in (claims work the same as email
sign-in); a first-time Google user gets name/email pre-filled into the
app's register form to complete once.

**Dashboard step only Mahmoud can do** (without it the Google button
explains the missing step instead of failing silently): in Supabase
Dashboard → Authentication → URL Configuration → Redirect URLs, add
`portsaidhub://auth/callback`, and confirm the Google provider is
enabled under Authentication → Providers → Google (the website uses the
same provider, same project).

## Verify

```bash
npx tsc --noEmit          # typecheck
npx expo lint             # lint
node scripts/test-supabase.mjs   # live places fetch count
npx expo start            # dev server (Expo Go)
```
