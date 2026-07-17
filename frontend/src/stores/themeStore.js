import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useThemeStore = create(
  persist(
    (set) => ({
      theme: 'pink', // pink | blue | lavender | mint
      mode: 'system', // light | dark | system
      setTheme: (theme) => set({ theme }),
      setMode: (mode) => set({ mode }),
    }),
    { name: 'budget-theme' } // key also read by the inline script in index.html
  )
);

export function applyThemeToDom(theme, mode) {
  const el = document.documentElement;
  if (theme === 'pink') delete el.dataset.theme;
  else el.dataset.theme = theme;
  const dark =
    mode === 'dark' ||
    (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  el.classList.toggle('dark', dark);
}

export function isDarkNow() {
  return document.documentElement.classList.contains('dark');
}
