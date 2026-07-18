import { lazy, useEffect } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { Tooltip } from 'react-tooltip';
import 'react-tooltip/dist/react-tooltip.css';
import AppShell from './components/layout/AppShell.jsx';
import LockGate from './features/auth/LockGate.jsx';
import DashboardPage from './features/dashboard/DashboardPage.jsx';
import ComingSoon from './features/placeholder/ComingSoon.jsx';
import { useThemeStore, applyThemeToDom } from './stores/themeStore.js';
import ScrollToTop from './components/layout/ScrollToTop.jsx';

const AccountsPage = lazy(() => import('./features/accounts/AccountsPage.jsx'));
const ProfilePage = lazy(() => import('./features/profile/ProfilePage.jsx'));
const TransactionsPage = lazy(() => import('./features/transactions/TransactionsPage.jsx'));
const BudgetsPage = lazy(() => import('./features/budgets/BudgetsPage.jsx'));
const CalendarPage = lazy(() => import('./features/calendar/CalendarPage.jsx'));
const RecurringPage = lazy(() => import('./features/recurring/RecurringPage.jsx'));
const LoansPage = lazy(() => import('./features/loans/LoansPage.jsx'));

function useThemeEffect() {
  const theme = useThemeStore((s) => s.theme);
  const mode = useThemeStore((s) => s.mode);
  useEffect(() => {
    applyThemeToDom(theme, mode);
    if (mode !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyThemeToDom(theme, mode);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme, mode]);
}

export default function App() {
  useThemeEffect();

  return (
    <>
      <LockGate>
        <ScrollToTop />
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="budgets" element={<BudgetsPage />} />
            <Route path="accounts" element={<AccountsPage />} />
            <Route path="recurring" element={<RecurringPage />} />
            <Route path="loans" element={<LoansPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<ComingSoon title="Lost?" />} />
          </Route>
        </Routes>
      </LockGate>
      <Toaster
        position="top-center"
        toastOptions={{
          className: '!bg-surface-2 !text-content !border-2 !border-line !rounded-2xl !shadow-soft !font-bold',
        }}
      />
      <Tooltip
        id="app-tip"
        className="!bg-content !text-surface-2 !rounded-xl !px-2.5 !py-1 !text-xs !font-bold !z-[70]"
        noArrow
      />
    </>
  );
}
