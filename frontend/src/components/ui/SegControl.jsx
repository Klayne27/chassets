import { motion } from 'framer-motion';

// Segmented control on the design system's .seg classes. options:
// [{ value, label, icon? }]
// One thumb slides by transform between equal-width (flex-1) buttons —
// no layoutId/shared-layout measurement, so it can never fly in from a
// stale position elsewhere on the page.
export default function SegControl({ options, value, onChange, className = '' }) {
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  return (
    <div className={`seg ${className}`}>
      <motion.span
        className="seg-thumb"
        style={{ width: `calc((100% - 0.5rem) / ${options.length})` }}
        initial={false}
        animate={{ x: `${index * 100}%` }}
        transition={{ type: 'spring', stiffness: 400, damping: 32 }}
        aria-hidden="true"
      />
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            className={`seg-btn ${active ? 'seg-btn-active' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            <span className="relative z-10 flex items-center gap-1.5 min-w-0 max-w-full">
              {opt.icon && <span className="hidden sm:inline-flex shrink-0">{opt.icon}</span>}
              <span className="truncate">{opt.label}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
