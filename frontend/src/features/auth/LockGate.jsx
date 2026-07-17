import { AnimatePresence } from 'framer-motion';
import { useLockStore } from '../../stores/lockStore.js';
import { useInactivityLock } from '../../hooks/useInactivityLock.js';
import LockScreen from './LockScreen.jsx';

// The app tree only mounts after the first unlock (so no query fires without a
// token); re-locks overlay the still-mounted app to preserve state.
export default function LockGate({ children }) {
  const isLocked = useLockStore((s) => s.isLocked);
  const hasUnlockedOnce = useLockStore((s) => s.hasUnlockedOnce);
  useInactivityLock();

  return (
    <>
      {hasUnlockedOnce && children}
      <AnimatePresence>{isLocked && <LockScreen key="lock-screen" />}</AnimatePresence>
    </>
  );
}
