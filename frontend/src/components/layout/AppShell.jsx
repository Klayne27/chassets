import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Sidebar from './Sidebar.jsx';
import BottomNav from './BottomNav.jsx';
import TopBar from './TopBar.jsx';
import SkeletonList from '../ui/SkeletonList.jsx';
import TransactionSheetHost from '../../features/transactions/TransactionSheetHost.jsx';

export default function AppShell() {
  const { pathname } = useLocation();
  return (
    <div className="min-h-dvh lg:flex bg-grid-paper [background-size:24px_24px]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />
        <main className="flex-1 pb-28 lg:pb-8">
          {/* Subtle enter-only slide per route — no exit pass, so Suspense and
              scroll restoration stay simple. */}
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="mx-auto w-full max-w-md lg:max-w-5xl page-container"
          >
            <Suspense fallback={<SkeletonList count={4} />}>
              <Outlet />
            </Suspense>
          </motion.div>
        </main>
      </div>
      <BottomNav />
      <TransactionSheetHost />
    </div>
  );
}
