// Theme tokens ported from the website's src/app/globals.css
// (light-mode tokens: warm cream paper, navy ink, gold accent, teal).
// The website is dark-navy header + cream pages; the app matches it.
//
// Round-2 design system (Dec 2026): one radius scale, one type scale,
// one shadow scale, and a two-stop gradient per category (no photos).

export const colors = {
  paper: '#F6F1E6', // warm cream page background
  surface: '#FFFFFF', // cards
  surface2: '#FFFAF0', // raised / hover
  line: '#E3D5B3', // warm sand borders
  ink: '#0B2A5B', // navy text
  muted: '#5B6B7F', // readable muted text
  gold: '#FFB938', // primary accent
  goldLight: '#FFD27A',
  goldSoft: '#FFF3D6', // light gold tint for pills / active tab icons
  teal: '#0A9A92',
  tealDark: '#0E5F8A',
  navy: '#0B3080',
  navyDeep: '#071E4A', // header / hero deep navy
  white: '#FFFFFF',
  danger: '#C9391F',
  dangerSoft: '#FDECEA', // light red tint for error boxes
  star: '#F5A623',
  skeleton: '#EAE2CF', // skeleton loading blocks
} as const;

/** Unified corner radii — one scale for the whole app. */
export const radius = {
  sheet: 24, // bottom sheets / modals
  card: 20, // cards and heroes
  thumb: 16, // thumbnails and inputs
  small: 12, // small buttons and boxes
  pill: 999, // chips and pills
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

/** Shared card elevation — one soft navy shadow on iOS, elevation on Android. */
export const shadows = {
  card: {
    shadowColor: '#071E4A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 2,
  },
  raised: {
    shadowColor: '#071E4A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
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
  /** Two-stop gradient for thumbs and heroes: [base, ~25% darker]. */
  gradient: readonly [string, string];
}

/** A tile's soft tinted background is its colour at 12% opacity. */
export const categoryTint = (cat: Category): string => cat.color + '1F';

// Same categories as the website's CATS in src/lib/constants.ts
// (icon names mapped from the site's FontAwesome `fa-*` classes).
export const CATEGORIES: Category[] = [
  { code: 'explore', title: 'استكشف بورسعيد', icon: 'compass', color: '#0F6FB8', gradient: ['#0F6FB8', '#0A4E82'] },
  { code: 'offers', title: 'العروض والخصومات', icon: 'percent', color: '#D97706', gradient: ['#D97706', '#9A5204'] },
  { code: 'fun', title: 'معالم وترفيه', icon: 'star', color: '#C77D00', gradient: ['#C77D00', '#8F5700'] },
  { code: 'food', title: 'مطاعم', icon: 'utensils', color: '#C9391F', gradient: ['#C9391F', '#8F2313'] },
  { code: 'cafe', title: 'كافيهات', icon: 'coffee', color: '#7A5230', gradient: ['#7A5230', '#54371F'] },
  { code: 'sweets', title: 'حلويات', icon: 'ice-cream', color: '#C93D78', gradient: ['#C93D78', '#8E2852'] },
  { code: 'shop', title: 'تسوق', icon: 'shopping-bag', color: '#13809C', gradient: ['#13809C', '#0C5A6E'] },
  { code: 'clothes', title: 'الملابس', icon: 'tshirt', color: '#4F46E5', gradient: ['#4F46E5', '#3730A3'] },
  { code: 'sport', title: 'رياضة', icon: 'dumbbell', color: '#2B8A57', gradient: ['#2B8A57', '#1D5F3C'] },
  { code: 'hotels', title: 'الفنادق والأوتيلات', icon: 'hotel', color: '#1559B7', gradient: ['#1559B7', '#0E3D80'] },
  { code: 'housing', title: 'السكن', icon: 'bed', color: '#D97706', gradient: ['#D97706', '#9A5204'] },
  { code: 'bus', title: 'مواصلات', icon: 'bus', color: '#1559B7', gradient: ['#1559B7', '#0E3D80'] },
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
