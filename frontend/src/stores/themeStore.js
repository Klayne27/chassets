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

// Light-mode page-surface hex per theme (mirrors the --surface tokens) so the
// browser chrome / PWA titlebar follows the active theme.
const THEME_SURFACE = {
  pink: '#d8c7ef',
  blue: '#c5ddf5',
  lavender: '#d8c7ef',
  mint: '#cfe6df',
};
const DARK_SURFACE = '#1e162c';

export function applyThemeToDom(theme, mode) {
  const el = document.documentElement;
  if (theme === 'pink') delete el.dataset.theme;
  else el.dataset.theme = theme;
  const dark =
    mode === 'dark' ||
    (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  el.classList.toggle('dark', dark);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', dark ? DARK_SURFACE : THEME_SURFACE[theme] || THEME_SURFACE.pink);
}

export function isDarkNow() {
  return document.documentElement.classList.contains('dark');
}
