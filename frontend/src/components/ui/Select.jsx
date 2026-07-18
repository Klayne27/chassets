import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn.js';

// Custom listbox replacing native <select>. options: [{ value, label, icon? }]
// (icon is a component). Keyboard: arrows/home/end navigate, enter/space pick,
// escape closes.
export default function Select({
  value,
  onChange,
  options = [],
  placeholder = 'Select...',
  className = '',
  ariaLabel,
  dropUp = false,
}) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const listRef = useRef(null);

  const selected = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  useEffect(() => {
    if (open) setHighlighted(Math.max(0, options.findIndex((o) => o.value === value)));
  }, [open, options, value]);

  useEffect(() => {
    if (!open || highlighted < 0) return;
    listRef.current?.children[highlighted]?.scrollIntoView({ block: 'nearest' });
  }, [open, highlighted]);

  const pick = (option) => {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e) => {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        setOpen(true);
      }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlighted((h) => Math.min(options.length - 1, h + 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlighted((h) => Math.max(0, h - 1));
        break;
      case 'Home':
        e.preventDefault();
        setHighlighted(0);
        break;
      case 'End':
        e.preventDefault();
        setHighlighted(options.length - 1);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (options[highlighted]) pick(options[highlighted]);
        break;
      case 'Escape':
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
        break;
      case 'Tab':
        setOpen(false);
        break;
      default:
        break;
    }
  };

  return (
    <div ref={wrapperRef} className={cn('relative', className)} onKeyDown={handleKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel || placeholder}
        onClick={() => setOpen((v) => !v)}
        className="input-field flex items-center justify-between gap-2 text-left"
      >
        <span className={cn('flex items-center gap-2 truncate', !selected && 'text-content-faint')}>
          {selected?.icon && <selected.icon className="w-4 h-4 text-accent shrink-0" />}
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn(
            'w-4 h-4 text-content-faint shrink-0 transition-transform duration-200',
            open && 'rotate-180'
          )}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            ref={listRef}
            role="listbox"
            initial={{ opacity: 0, scale: 0.95, y: dropUp ? 6 : -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: dropUp ? 6 : -6 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className={cn(
              'card-base shadow-lift absolute z-30 w-full max-h-56 overflow-y-auto p-1.5',
              dropUp ? 'bottom-full mb-2 origin-bottom' : 'mt-2 origin-top'
            )}
          >
            {options.map((option, i) => (
              <li
                key={String(option.value)}
                role="option"
                aria-selected={option.value === value}
                onMouseEnter={() => setHighlighted(i)}
                onClick={() => pick(option)}
                className={cn(
                  'flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors duration-150',
                  i === highlighted && 'bg-accent/15 text-accent',
                  option.value === value && 'font-semibold'
                )}
              >
                <span className="flex items-center gap-2 truncate">
                  {option.icon && <option.icon className="w-4 h-4 text-accent shrink-0" />}
                  {option.label}
                </span>
                {option.value === value && <Check className="w-4 h-4 text-accent shrink-0" />}
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
