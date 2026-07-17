import { Suspense } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import BottomNav from './BottomNav.jsx';
import TopBar from './TopBar.jsx';
import SkeletonList from '../ui/SkeletonList.jsx';
import TransactionSheetHost from '../../features/transactions/TransactionSheetHost.jsx';

export default function AppShell() {
  return (
    <div className="min-h-dvh lg:flex bg-grid-paper [background-size:24px_24px]">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <TopBar />
        <main className="flex-1 pb-28 lg:pb-8">
          <div className="mx-auto w-full max-w-md lg:max-w-5xl page-container">
            <Suspense fallback={<SkeletonList count={4} />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </div>
      <BottomNav />
      <TransactionSheetHost />
    </div>
  );
}
