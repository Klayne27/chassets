import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useThemeStore = create(
  persist(
    (set) => ({
      theme: 'pink', // any THEMES key (lib/constants.js)
      mode: 'light', // light | dark | system — light unless she says otherwise
      setTheme: (theme) => set({ theme }),
      setMode: (mode) => set({ mode }),
    }),
    { name: 'chassets-theme' } // key also read by the inline script in index.html
  )
);

// Light-mode page-surface hex per theme (mirrors the --surface tokens) so the
// browser chrome / PWA titlebar follows the active theme.
const THEME_SURFACE = {
  pink: '#f8d2e0', // matches :root --surface (248 210 224)
  blue: '#c5ddf5',
  lavender: '#d8c7ef',
  mint: '#cfe6df',
  yellow: '#f7ecc0',
  orange: '#fadfc4',
  red: '#f8cbc4',
  navy: '#c9d3e8',
  gold: '#eeddb4',
  bronze: '#e9d3bd',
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
