import { useEffect, useRef } from 'react';
import { useLockStore } from '../stores/lockStore.js';

const IDLE_MS = 15 * 60 * 1000;
const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'touchstart'];

// Re-locks the app after 15 minutes idle or backgrounded.
export function useInactivityLock() {
  const lock = useLockStore((s) => s.lock);
  const lastActive = useRef(Date.now());

  useEffect(() => {
    const touch = () => {
      lastActive.current = Date.now();
    };
    ACTIVITY_EVENTS.forEach((e) => window.addEventListener(e, touch, { passive: true }));

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        if (Date.now() - lastActive.current > IDLE_MS) lock();
      } else {
        touch(); // stamp the moment it went to background
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const interval = setInterval(() => {
      if (!useLockStore.getState().isLocked && Date.now() - lastActive.current > IDLE_MS) {
        lock();
      }
    }, 30_000);

    return () => {
      ACTIVITY_EVENTS.forEach((e) => window.removeEventListener(e, touch));
      document.removeEventListener('visibilitychange', onVisibility);
      clearInterval(interval);
    };
  }, [lock]);
}
