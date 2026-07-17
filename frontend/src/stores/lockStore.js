import { create } from 'zustand';

// isLocked is intentionally NOT persisted — every cold launch starts locked,
// including the installed PWA. hasUnlockedOnce gates mounting the app tree so
// queries never fire before a token exists.
export const useLockStore = create((set) => ({
  isLocked: true,
  hasUnlockedOnce: false,
  unlock: () => set({ isLocked: false, hasUnlockedOnce: true }),
  lock: () => set({ isLocked: true }),
}));
