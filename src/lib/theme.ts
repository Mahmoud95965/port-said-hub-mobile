// Theme tokens ported from the website's src/app/globals.css
// (light-mode tokens: warm cream paper, navy ink, gold accent, teal).
// The website is dark-navy header + cream pages; the app matches it.

export const colors = {
  paper: '#F6F1E6', // warm cream page background
  surface: '#FFFFFF', // cards
  surface2: '#FFFAF0', // raised / hover
  line: '#E3D5B3', // warm sand borders
  ink: '#0B2A5B', // navy text
  muted: '#5B6B7F', // readable muted text
  gold: '#FFB938', // primary accent
  goldLight: '#FFD27A',
  teal: '#0A9A92',
  tealDark: '#0E5F8A',
  navy: '#0B3080',
  navyDeep: '#071E4A', // header / hero deep navy
  white: '#FFFFFF',
  danger: '#C9391F',
  star: '#F5A623',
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

/** Shared card elevation — one soft navy shadow on iOS, elevation on Android. */
export const shadows = {
  card: {
    shadowColor: '#071E4A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  raised: {
    shadowColor: '#071E4A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 4,
  },
} as const;

export interface Category {
  code: CategoryCode;
  title: string;
  /** FontAwesome5 icon name */
  icon: string;
  color: string;
}

// Same categories as the website's CATS in src/lib/constants.ts
// (icon names mapped from the site's FontAwesome `fa-*` classes).
export const CATEGORIES: Category[] = [
  { code: 'explore', title: 'استكشف بورسعيد', icon: 'compass', color: '#0F6FB8' },
  { code: 'offers', title: 'العروض والخصومات', icon: 'percent', color: '#D97706' },
  { code: 'fun', title: 'معالم وترفيه', icon: 'star', color: '#C77D00' },
  { code: 'food', title: 'مطاعم', icon: 'utensils', color: '#C9391F' },
  { code: 'cafe', title: 'كافيهات', icon: 'coffee', color: '#7A5230' },
  { code: 'sweets', title: 'حلويات', icon: 'ice-cream', color: '#C93D78' },
  { code: 'shop', title: 'تسوق', icon: 'shopping-bag', color: '#13809C' },
  { code: 'clothes', title: 'الملابس', icon: 'tshirt', color: '#4F46E5' },
  { code: 'sport', title: 'رياضة', icon: 'dumbbell', color: '#2B8A57' },
  { code: 'hotels', title: 'الفنادق والأوتيلات', icon: 'hotel', color: '#1559B7' },
  { code: 'housing', title: 'السكن', icon: 'bed', color: '#D97706' },
  { code: 'bus', title: 'مواصلات', icon: 'bus', color: '#1559B7' },
];

export const categoryByCode = (code: string): Category | undefined =>
  CATEGORIES.find((c) => c.code === code);
