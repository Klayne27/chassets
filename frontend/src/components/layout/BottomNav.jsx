import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus } from 'lucide-react';
import { NAV_ITEMS } from './navItems.js';


const primaryItems = NAV_ITEMS.slice(0, 4);
const leftItems = primaryItems.slice(0, 2);
const rightItems = primaryItems.slice(2, 4);

// The tabs that don't fit the bar fan out from the plus button instead.
const quickActions = NAV_ITEMS.filter((item) =>
  ["/budgets", "/recurring", "/loans"].includes(item.to),
);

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

function QuickActionButton({ item, index, total, onNavigate }) {
  // Subtle arc: items rise toward the middle.
  const center = (total - 1) / 2;
  const dist = Math.abs(index - center);
  const yOffset = -10 - 22 * (1 - dist / Math.max(center, 1));

  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.3 }}
      animate={{ opacity: 1, y: yOffset, scale: 1 }}
      exit={{ opacity: 0, y: 20, scale: 0.5 }}
      transition={{
        type: 'spring',
        stiffness: 350,
        damping: 22,
        delay: index * 0.04, // staggered entrance
      }}
      className="group pointer-events-auto flex flex-col items-center gap-1.5"
    >
      <NavLink
        to={item.to}
        onClick={onNavigate}
        aria-label={item.label}
        className="flex items-center justify-center w-12 h-12 bg-surface-2 border-2 border-line rounded-full shadow-soft
          transition-all duration-200 ease-out-soft hover:shadow-lift hover:scale-105 active:scale-95"
      >
        {({ isActive }) => (
          <item.icon
            className={
              isActive
                ? 'text-content'
                : 'text-content-muted group-hover:text-content transition-colors duration-300'
            }
          />
        )}
      </NavLink>
      {/* <span className="text-[10px] font-bold text-content">{item.label}</span> */}
    </motion.div>
  );
}

export default function BottomNav() {
  const [quickOpen, setQuickOpen] = useState(false);

  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
      <nav className="relative">
        <AnimatePresence>
          {quickOpen && (
            <>
              {/* Backdrop dims the page AND swallows the click: tapping it only
                  closes the quick actions — nothing underneath receives the tap. */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={(e) => {
                  e.stopPropagation();
                  setQuickOpen(false);
                }}
                className="fixed inset-0 bg-surface/30 backdrop-blur-[2px]"
              />

              <motion.div className="absolute flex items-end justify-center gap-5 px-6 pointer-events-none inset-x-0 bottom-[5.5rem]">
                {quickActions.map((item, i) => (
                  <QuickActionButton
                    key={item.to}
                    item={item}
                    index={i}
                    total={quickActions.length}
                    onNavigate={() => setQuickOpen(false)}
                  />
                ))}
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Center FAB sits in the notch — fans the remaining tabs out */}
        <button
          aria-label="More navigation"
          aria-expanded={quickOpen}
          onClick={() => setQuickOpen((v) => !v)}
          className={`${quickOpen ? 'shadow-fab bg-surface-2' : ""} absolute left-1/2 -translate-x-1/2 -top-6 z-10 w-14 h-14 rounded-full bg-accent border-2 border-line  grid place-items-center
            transition-all duration-150 ease-out-soft active:translate-y-[2px] active:shadow-press`}
        >
          <Plus
            className={`w-7 h-7 text-ink transition-transform duration-200 ease-out-soft ${
              quickOpen ? 'rotate-45 ' : ''
            }`}
            strokeWidth={2.75}
          />
        </button>

        <div
          className="relative bottom-nav-cutout border-2 border-line grid grid-cols-5 h-[4.25rem] pt-1"
          onClick={() => setQuickOpen(false)}
        >
          {leftItems.map((item) => (
            <Tab key={item.to} {...item} />
          ))}
          <div aria-hidden />
          {rightItems.map((item) => (
            <Tab key={item.to} {...item} />
          ))}
        </div>
      </nav>
    </div>
  );
}
