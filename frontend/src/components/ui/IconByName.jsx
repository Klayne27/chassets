import {
  Wallet,
  PiggyBank,
  Banknote,
  CreditCard,
  Coins,
  Utensils,
  Car,
  Home,
  Zap,
  ShoppingBag,
  HeartPulse,
  Gamepad2,
  Plane,
  Gift,
  GraduationCap,
  Sparkles,
  Coffee,
  Shirt,
} from 'lucide-react';

// Icon names stored in the DB map to Lucide components here.
export const ICON_MAP = {
  wallet: Wallet,
  'piggy-bank': PiggyBank,
  banknote: Banknote,
  'credit-card': CreditCard,
  coins: Coins,
  utensils: Utensils,
  car: Car,
  home: Home,
  zap: Zap,
  'shopping-bag': ShoppingBag,
  'heart-pulse': HeartPulse,
  'gamepad-2': Gamepad2,
  plane: Plane,
  gift: Gift,
  'graduation-cap': GraduationCap,
  sparkles: Sparkles,
  coffee: Coffee,
  shirt: Shirt,
};

export const ICON_NAMES = Object.keys(ICON_MAP);

export default function IconByName({ name, className }) {
  const Icon = ICON_MAP[name] || Sparkles;
  return <Icon className={className} />;
}
