// Theme tokens ported from the website's src/app/globals.css
// (light-mode tokens: navy ink, gold accent, teal). The website header is
// dark navy; the app pages are white now (round-3 polish) so cards and
// gradients read crisp instead of washed-out beige.
//
// Round-2 design system (Dec 2026): one radius scale, one type scale,
// one shadow scale, and a two-stop gradient per category (no photos).
// Round-3 (Dec 2026): white paper, neutral borders, deeper gradients.
// Round-4 (Dec 2026): feature shadow + navyBright hero stop for the
// bold gradient-forward home (hero, featured +90 band, bento tiles).
//
// Redesign v2 — foundation (Dec 2026): the blue system below (primary /
// background / text / radii / spacing / fonts / textStyles) is the new
// shared system for redesigned screens. EVERYTHING above this comment is
// untouched legacy: untouched screens (admin, scan, partners, feedback,
// place/offer details) keep importing the legacy tokens exactly as before.
// One deliberate unification: legacy `danger` was #C9391F (a red); it is
// now the v2 danger #DC2626 — same meaning, one red for the whole app.

export const colors = {
  paper: '#FFFFFF', // white page background (was warm cream — looked washed out)
  surface: '#FFFFFF', // cards
  surface2: '#F4F6F8', // raised / hover
  line: '#E4E7EC', // neutral borders
  ink: '#0B2A5B', // navy text
  muted: '#5B6B7F', // readable muted text
  gold: '#FFB938', // primary accent
  goldLight: '#FFD27A',
  goldSoft: '#FFF3D6', // light gold tint for pills / active tab icons
  teal: '#0A9A92',
  tealDark: '#0E5F8A',
  navy: '#0B3080',
  navyDeep: '#071E4A', // header / hero deep navy
  navyBright: '#14418F', // hero third stop — brighter deep blue
  white: '#FFFFFF',
  danger: '#DC2626', // v2 red (was legacy #C9391F — same meaning, unified)
  dangerSoft: '#FDECEA', // light red tint for error boxes
  star: '#F5A623',
  skeleton: '#E9EDF1', // skeleton loading blocks
  // ---- Redesign v2 blue system (new screens use these) ----
  primary: '#2563EB',
  primaryDeep: '#1747B8',
  accent: '#60A5FA',
  background: '#F8FAFC',
  text: '#111827',
  textSecondary: '#64748B',
  border: '#E5E7EB',
  success: '#16A34A',
  warning: '#F59E0B',
} as const;

/** Unified corner radii — one scale for the whole app. */
export const radius = {
  sheet: 24, // bottom sheets / modals
  card: 20, // cards and heroes
  thumb: 16, // thumbnails and inputs
  small: 12, // small buttons and boxes
  pill: 999, // chips and pills
} as const;

/** Redesign v2 radii — finer scale for new screens. */
export const radii = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  pill: 999,
} as const;

/** Redesign v2 spacing scale. */
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

/** Unified type scale — system font, no custom font (Mahmoud's decision). */
export const type = {
  hero: 28,
  section: 20,
  title: 17,
  placeName: 16,
  body: 14,
  caption: 12,
} as const;

/**
 * Redesign v2 fonts — loaded in app/_layout.tsx with expo-font.
 * Arabic UI text and display headings use Tajawal; Latin/digits use Inter.
 * IBM Plex Sans Arabic was dropped (Dec 2026, APK size fix — it was
 * redundant with Tajawal; headings now use Tajawal_800ExtraBold).
 * NOTE: this supersedes the old "system font only" decision for the
 * redesigned screens only; untouched screens keep `type` + system font.
 */
export const fonts = {
  regular: 'Tajawal_400Regular',
  medium: 'Tajawal_500Medium',
  bold: 'Tajawal_700Bold',
  extraBold: 'Tajawal_800ExtraBold',
  display: 'Tajawal_800ExtraBold',
  latin: 'Inter_400Regular',
  latinBold: 'Inter_700Bold',
} as const;

/** Redesign v2 text styles — one place for the common sizes. */
export const textStyles = {
  title: { fontSize: 22, fontFamily: fonts.extraBold },
  subtitle: { fontSize: 16, fontFamily: fonts.bold },
  body: { fontSize: 15, fontFamily: fonts.regular },
  caption: { fontSize: 13, fontFamily: fonts.regular, color: colors.textSecondary },
} as const;

/** Shared card elevation — one soft navy shadow on iOS, elevation on Android. */
export const shadows = {
  card: {
    shadowColor: '#071E4A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 3,
  },
  raised: {
    shadowColor: '#071E4A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 18,
    elevation: 5,
  },
  feature: {
    shadowColor: '#071E4A',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.2,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

export type CategoryCode =
  | 'explore'
  | 'offers'
  | 'fun'
  | 'food'
  | 'cafe'
  | 'sweets'
  | 'shop'
  | 'clothes'
  | 'sport'
  | 'hotels'
  | 'housing'
  | 'bus';

export interface Category {
  code: CategoryCode;
  title: string;
  /** FontAwesome5 icon name */
  icon: string;
  color: string;
  /** Two-stop gradient for thumbs and heroes: [base, deeper second stop]. */
  gradient: readonly [string, string];
}

// Same categories as the website's CATS in src/lib/constants.ts
// (icon names mapped from the site's FontAwesome `fa-*` classes).
export const CATEGORIES: Category[] = [
  { code: 'explore', title: 'استكشف بورسعيد', icon: 'compass', color: '#0F6FB8', gradient: ['#0F6FB8', '#083A61'] },
  { code: 'offers', title: 'العروض والخصومات', icon: 'percent', color: '#D97706', gradient: ['#D97706', '#7A3E02'] },
  { code: 'fun', title: 'معالم وترفيه', icon: 'star', color: '#C77D00', gradient: ['#C77D00', '#6E4200'] },
  { code: 'food', title: 'مطاعم', icon: 'utensils', color: '#C9391F', gradient: ['#C9391F', '#6E1708'] },
  { code: 'cafe', title: 'كافيهات', icon: 'coffee', color: '#7A5230', gradient: ['#7A5230', '#3E2712'] },
  { code: 'sweets', title: 'حلويات', icon: 'ice-cream', color: '#C93D78', gradient: ['#C93D78', '#6E1D3E'] },
  { code: 'shop', title: 'تسوق', icon: 'shopping-bag', color: '#13809C', gradient: ['#13809C', '#084252'] },
  { code: 'clothes', title: 'الملابس', icon: 'tshirt', color: '#4F46E5', gradient: ['#4F46E5', '#2A2378'] },
  { code: 'sport', title: 'رياضة', icon: 'dumbbell', color: '#2B8A57', gradient: ['#2B8A57', '#14452A'] },
  { code: 'hotels', title: 'الفنادق والأوتيلات', icon: 'hotel', color: '#1559B7', gradient: ['#1559B7', '#0A2C5E'] },
  { code: 'housing', title: 'السكن', icon: 'bed', color: '#D97706', gradient: ['#D97706', '#7A3E02'] },
  { code: 'bus', title: 'مواصلات', icon: 'bus', color: '#1559B7', gradient: ['#1559B7', '#0A2C5E'] },
];

export const categoryByCode = (code: string): Category | undefined =>
  CATEGORIES.find((c) => c.code === code);

/** One accent colour per microbus line (Mahmoud's fixed line order is unchanged). */
export const LINE_COLORS: Record<string, string> = {
  'الأمين': '#0B3080',
  'الزهور': '#2B8A57',
  'الـ 5000': '#0A9A92',
  'السلام': '#B7791F',
  'أسوان': '#6D28D9',
};

export const lineColor = (lineName: string): string => LINE_COLORS[lineName] ?? colors.navy;
