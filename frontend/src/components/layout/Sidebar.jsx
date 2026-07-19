import { Link, NavLink } from 'react-router-dom';
import { Lock, Plus } from 'lucide-react';
import ChaMark from '../ui/ChaMark.jsx';
import { NAV_ITEMS } from './navItems.js';
import { APP_NAME } from '../../lib/constants.js';
import { useLockStore } from '../../stores/lockStore.js';
import { useUiStore } from '../../stores/uiStore.js';
import ThemeToggle from './ThemeToggle.jsx';

export default function Sidebar() {
  const lock = useLockStore((s) => s.lock);
  const openSheet = useUiStore((s) => s.openSheet);

  return (
    <aside className="hidden lg:flex sticky top-0 h-dvh w-64 shrink-0 flex-col border-r-2 border-line bg-surface-2 p-4">
      <Link to="/" className="flex items-center gap-2 px-2 py-3">
        <div className="w-10 h-10 rounded-xl bg-accent border-2 border-line shadow-press grid place-items-center">
          <ChaMark className="w-6 h-6" />
        </div>
        <span className="font-hand text-3xl leading-none">{APP_NAME}</span>
      </Link>

      <button className="btn-primary w-full mt-3" onClick={() => openSheet('transaction')}>
        <Plus className="w-4 h-4" /> New transaction
      </button>

      <nav className="mt-4 flex-1 space-y-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-full px-4 py-2.5 font-bold transition-colors duration-150 ${
                isActive
                  ? 'bg-content text-surface-2'
                  : 'text-content-muted hover:bg-content/10 hover:text-content'
              }`
            }
          >
            <Icon className="w-5 h-5" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="flex items-center justify-between border-t-2 border-line/20 pt-3">
        <button className="icon-btn" onClick={lock} aria-label="Lock app">
          <Lock className="w-5 h-5" />
        </button>
        <ThemeToggle />
      </div>
    </aside>
  );
}
