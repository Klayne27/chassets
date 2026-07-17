import { NavLink } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { NAV_ITEMS, BOTTOM_NAV } from './navItems.js';
import { useUiStore } from '../../stores/uiStore.js';

const items = BOTTOM_NAV.map((to) => NAV_ITEMS.find((n) => n.to === to));
const left = items.slice(0, 2);
const right = items.slice(2);

function Tab({ to, label, icon: Icon }) {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className="flex flex-col items-center justify-center gap-0.5 py-2"
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`w-6 h-6 transition-colors ${
              isActive ? 'text-content' : 'text-content-faint'
            }`}
            strokeWidth={isActive ? 2.5 : 2}
          />
          <span
            className={`text-[10px] font-bold ${
              isActive ? 'text-content' : 'text-content-faint'
            }`}
          >
            {label}
          </span>
        </>
      )}
    </NavLink>
  );
}

export default function BottomNav() {
  const openSheet = useUiStore((s) => s.openSheet);
  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
      <nav className="relative">
        {/* Center FAB sits in the notch — the daily "add transaction" action */}
        <button
          aria-label="Add transaction"
          onClick={() => openSheet('transaction')}
          className="absolute left-1/2 -translate-x-1/2 -top-6 z-10 w-14 h-14 rounded-full bg-accent border-2 border-line shadow-fab grid place-items-center
            transition-all duration-150 ease-out-soft active:translate-y-[2px] active:shadow-press"
        >
          <Plus className="w-7 h-7 text-ink" strokeWidth={2.75} />
        </button>

        <div className="bottom-nav-cutout border-2 border-line grid grid-cols-5 h-[4.25rem] pt-1">
          {left.map((item) => (
            <Tab key={item.to} {...item} />
          ))}
          <div aria-hidden />
          {right.map((item) => (
            <Tab key={item.to} {...item} />
          ))}
        </div>
      </nav>
    </div>
  );
}
