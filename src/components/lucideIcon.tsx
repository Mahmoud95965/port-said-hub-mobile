// Lucide icon resolution by string key.
//
// CategoryCard takes `icon` as a plain string (a lucide icon key) so data
// and callers never import the icon set directly. This module is the one
// place that maps keys to components. Every name listed here was verified
// against the installed lucide-react-native 1.90.0 package (icon files +
// type exports). Unknown keys fall back to Sparkles — never a crash.
//
// Sibling components (EmptyState, FilterPanel, ProfileHeader, …) import
// `LucideIcon` from here instead of building their own maps.

import type { ComponentType } from 'react';
import { createElement } from 'react';
import {
  Anchor,
  ArrowLeft,
  BadgePercent,
  Bed,
  BedDouble,
  Bell,
  Building2,
  Bus,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  Clock3,
  Coffee,
  Compass,
  Dumbbell,
  Filter,
  Gift,
  Globe,
  Heart,
  Home,
  Hotel,
  IceCreamBowl,
  Info,
  Landmark,
  LogOut,
  Map,
  MapPin,
  MapPinned,
  MessageCircle,
  Navigation,
  Palmtree,
  Pencil,
  Percent,
  Phone,
  RefreshCw,
  Search,
  Shield,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Tag,
  User,
  Utensils,
  UtensilsCrossed,
  Wrench,
  X,
} from 'lucide-react-native';
import { colors } from '@/lib/theme';

export type LucideIconProps = {
  size?: number;
  color?: string;
};

const ICONS: Record<string, ComponentType<LucideIconProps>> = {
  Anchor,
  ArrowLeft,
  BadgePercent,
  Bed,
  BedDouble,
  Bell,
  Building2,
  Bus,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  Clock3,
  Coffee,
  Compass,
  Dumbbell,
  Filter,
  Gift,
  Globe,
  Heart,
  Home,
  Hotel,
  IceCreamBowl,
  Info,
  Landmark,
  LogOut,
  Map,
  MapPin,
  MapPinned,
  MessageCircle,
  Navigation,
  Palmtree,
  Pencil,
  Percent,
  Phone,
  RefreshCw,
  Search,
  Shield,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Tag,
  User,
  Utensils,
  UtensilsCrossed,
  Wrench,
  X,
};

/** Resolve a lucide icon key to its component (Sparkles fallback). */
export function resolveLucideIcon(name: string): ComponentType<LucideIconProps> {
  return ICONS[name] ?? Sparkles;
}

interface LucideIconPropsWithName extends LucideIconProps {
  name: string;
}

/** Render a lucide icon by string key. */
export function LucideIcon({ name, size = 24, color = colors.text }: LucideIconPropsWithName) {
  // createElement (not <Icon />) so the resolved component is not created
  // during render — keeps the react-hooks/static-components rule happy.
  return createElement(resolveLucideIcon(name), { size, color });
}

/**
 * Lucide icon key per theme category code. CategoryCard uses this so the
 * grid never depends on the old FontAwesome5 names in theme.ts.
 */
export const CATEGORY_LUCIDE_ICONS: Record<string, string> = {
  explore: 'Compass',
  offers: 'Percent',
  fun: 'Palmtree',
  food: 'UtensilsCrossed',
  cafe: 'Coffee',
  sweets: 'IceCreamBowl',
  shop: 'ShoppingBag',
  clothes: 'Shirt',
  sport: 'Dumbbell',
  hotels: 'Hotel',
  housing: 'BedDouble',
  bus: 'Bus',
};
