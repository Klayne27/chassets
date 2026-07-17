import {
  Home,
  ReceiptText,
  CalendarDays,
  Target,
  Wallet,
  Repeat,
  HandCoins,
  UserRound,
} from 'lucide-react';

export const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/transactions', label: 'Transactions', icon: ReceiptText },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/budgets', label: 'Budgets', icon: Target },
  { to: '/accounts', label: 'Accounts', icon: Wallet },
  { to: '/recurring', label: 'Recurring', icon: Repeat },
  { to: '/loans', label: 'Loans', icon: HandCoins },
  { to: '/profile', label: 'Profile', icon: UserRound },
];

// Mobile bottom nav shows these four; everything else is reachable from
// dashboard cards and the profile page.
export const BOTTOM_NAV = ['/', '/transactions', '/calendar', '/profile'];
