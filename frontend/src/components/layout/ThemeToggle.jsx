import { Moon, Sun } from 'lucide-react';
import { useThemeStore } from '../../stores/themeStore.js';

// Cycles light ↔ dark (leaving 'system' once tapped — explicit beats implicit).
export default function ThemeToggle({ className = '' }) {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const dark =
    mode === 'dark' ||
    (mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <button
      className={`icon-btn ${className}`}
      onClick={() => setMode(dark ? 'light' : 'dark')}
      aria-label="Toggle dark mode"
    >
      {dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
    </button>
  );
}
