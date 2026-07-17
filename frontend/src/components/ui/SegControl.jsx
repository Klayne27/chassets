import { useId } from 'react';
import { motion } from 'framer-motion';

// Segmented control on the design system's .seg classes. options:
// [{ value, label, icon? }]
export default function SegControl({ options, value, onChange, className = '' }) {
  const layoutId = useId();
  return (
    <div className={`seg ${className}`}>
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            className={`seg-btn ${active ? 'seg-btn-active' : ''}`}
            onClick={() => onChange(opt.value)}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                className="seg-thumb"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-1.5">
              {opt.icon}
              {opt.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
