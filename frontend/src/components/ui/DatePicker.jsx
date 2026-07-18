import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, X } from 'lucide-react';
import dayjs from 'dayjs';
import { cn } from '../../lib/cn.js';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const POPUP_HEIGHT = 380; // approximate, for flip-above logic

// value in/out is a 'YYYY-MM-DD' string ('' = empty), like <input type="date">.
const parseValue = (v) => {
  if (!v) return null;
  const d = dayjs(v, 'YYYY-MM-DD');
  return d.isValid() ? d : null;
};

export default function DatePicker({
  value,
  onChange,
  placeholder = 'Pick a date',
  clearable = false,
  className = '',
  ...rest
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const popupRef = useRef(null);
  const selected = parseValue(value);
  const [month, setMonth] = useState(() => (selected || dayjs()).startOf('month'));

  const openPicker = () => {
    setMonth((parseValue(value) || dayjs()).startOf('month'));
    const r = triggerRef.current.getBoundingClientRect();
    const width = Math.min(300, window.innerWidth - 16);
    const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8);
    const spaceBelow = window.innerHeight - r.bottom;
    const top = spaceBelow >= POPUP_HEIGHT ? r.bottom + 6 : Math.max(8, r.top - POPUP_HEIGHT - 6);
    setPos({ top, left, width });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (!popupRef.current?.contains(e.target) && !triggerRef.current?.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey, true);
    };
  }, [open]);

  // Full weeks covering the visible month (Sunday-start, like the app).
  const days = useMemo(() => {
    const start = month.startOf('month').startOf('week');
    const end = month.endOf('month').endOf('week');
    const out = [];
    for (let d = start; !d.isAfter(end, 'day'); d = d.add(1, 'day')) out.push(d);
    return out;
  }, [month]);

  const pick = (day) => {
    onChange(day.format('YYYY-MM-DD'));
    setOpen(false);
  };

  const today = dayjs();

  return (
    <>
      <button
        type="button"
        ref={triggerRef}
        onClick={() => (open ? setOpen(false) : openPicker())}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn('input-field flex items-center gap-2 text-left', className)}
        {...rest}
      >
        <CalendarDays className="w-4 h-4 text-accent shrink-0" />
        <span className={cn('flex-1 truncate', !selected && 'text-content-faint')}>
          {selected ? selected.format('MMM D, YYYY') : placeholder}
        </span>
        {clearable && selected && (
          <span
            role="button"
            aria-label="Clear date"
            onClick={(e) => {
              e.stopPropagation();
              onChange('');
            }}
            className="icon-btn p-1 -m-1 text-content-faint"
          >
            <X className="w-3.5 h-3.5" />
          </span>
        )}
      </button>

      {createPortal(
        <AnimatePresence>
          {open && pos && (
            <motion.div
              ref={popupRef}
              tabIndex={-1}
              role="dialog"
              aria-label="Choose a date"
              initial={{ opacity: 0, scale: 0.95, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -6 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
              style={{ position: 'fixed', top: pos.top, left: pos.left, width: pos.width }}
              className="card-base shadow-lift z-[70] p-3 outline-none"
            >
              <div className="flex items-center justify-between mb-2">
                <p className="font-display font-bold text-base pl-1">{month.format('MMMM YYYY')}</p>
                <div className="flex gap-0.5">
                  <button
                    type="button"
                    onClick={() => setMonth((m) => m.subtract(1, 'month'))}
                    aria-label="Previous month"
                    className="icon-btn p-1.5"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMonth((m) => m.add(1, 'month'))}
                    aria-label="Next month"
                    className="icon-btn p-1.5"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7">
                {WEEKDAYS.map((d, i) => (
                  <span key={i} className="text-center text-[10px] font-bold text-content-faint py-1">
                    {d}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-y-0.5">
                {days.map((day) => {
                  const inMonth = day.isSame(month, 'month');
                  const isSelected = selected && day.isSame(selected, 'day');
                  const isToday = day.isSame(today, 'day');
                  return (
                    <button
                      key={day.format('YYYY-MM-DD')}
                      type="button"
                      onClick={() => pick(day)}
                      className={`h-9 rounded-lg text-sm transition-all duration-150 active:scale-90 ${
                        isSelected
                          ? 'bg-accent text-ink font-bold border-2 border-line'
                          : isToday
                            ? 'text-content font-bold border-2 border-dashed border-line/60 hover:bg-accent/15'
                            : inMonth
                              ? 'hover:bg-accent/15'
                              : 'text-content-faint/50 hover:bg-accent/10'
                      }`}
                    >
                      {day.date()}
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end mt-2 pt-2 border-t border-line/40">
                <button
                  type="button"
                  onClick={() => pick(dayjs())}
                  className="text-xs font-bold text-accent px-2 py-1 rounded-lg hover:bg-accent/10 transition"
                >
                  Today
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
