import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import SegControl from '../../components/ui/SegControl.jsx';
import Donut from '../../components/charts/Donut.jsx';
import CategoryDonut from '../../components/charts/CategoryDonut.jsx';
import TagBars from '../../components/charts/TagBars.jsx';
import { useByCategory, useByDay, useByTag } from '../../hooks/queries/useStats.js';
import { useCategories } from '../../hooks/queries/useCategories.js';
import { useIsDark } from '../../hooks/useIsDark.js';
import { useIsDesktop } from '../../hooks/useIsDesktop.js';
import { CATEGORICAL, OTHER_COLOR } from '../../lib/chartColors.js';

const RANGES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

const MODES = [
  { value: 'category', label: 'By category' },
  { value: 'day', label: 'By day' },
  { value: 'tag', label: 'By tag' },
];

const RANGE_UNIT = { weekly: 'week', monthly: 'month', yearly: 'year' };

// Spend share for the current week/month/year, sliced by category, day, or tag.
// Desktop switches modes with a segmented control; mobile swipes like a
// carousel with indicator dots.
export default function SpendDonutCard() {
  const [range, setRange] = useState('monthly');
  const [mode, setMode] = useState('category');
  const [direction, setDirection] = useState(0);
  // 0 = current period; negative steps into the past, positive into the future.
  const [offset, setOffset] = useState(0);
  const dark = useIsDark();
  const isDesktop = useIsDesktop();

  const pickRange = (r) => {
    setRange(r);
    setOffset(0); // switching granularity jumps back to the current period
  };

  const unit = RANGE_UNIT[range];
  const base = useMemo(() => dayjs().add(offset, unit), [offset, unit]);

  const rangeWindow = useMemo(
    () => ({
      from: base.startOf(unit).toISOString(),
      to: base.endOf(unit).toISOString(),
    }),
    [base, unit]
  );

  const periodLabel =
    range === 'weekly'
      ? `${base.startOf('week').format('MMM D')} – ${base.endOf('week').format('MMM D')}`
      : range === 'monthly'
        ? base.format('MMMM YYYY')
        : base.format('YYYY');

  const { data: categories } = useCategories();
  const { data: categoryRows } = useByCategory(rangeWindow);
  const { data: dayRows } = useByDay(rangeWindow);
  const { data: tagRows } = useByTag(rangeWindow);

  // Top spending days get named slices in CHRONOLOGICAL order (stable slot per
  // day, never rank order); the rest fold into gray "Other days".
  const daySlices = useMemo(() => {
    const palette = dark ? CATEGORICAL.dark : CATEGORICAL.light;
    const days = (dayRows || []).filter((d) => d.expense > 0);
    const top = [...days]
      .sort((a, b) => b.expense - a.expense)
      .slice(0, palette.length - 1);
    const topKeys = new Set(top.map((d) => d.day));
    const named = top
      .sort((a, b) => a.day.localeCompare(b.day))
      .map((d, i) => ({
        name: dayjs(d.day).format('MMM D'),
        value: d.expense,
        color: palette[i],
      }));
    const other = days
      .filter((d) => !topKeys.has(d.day))
      .reduce((sum, d) => sum + d.expense, 0);
    if (other > 0) named.push({ name: 'Other days', value: other, color: OTHER_COLOR });
    return named;
  }, [dayRows, dark]);

  const modeIndex = MODES.findIndex((m) => m.value === mode);
  const go = (dir) => {
    const next = MODES[modeIndex + dir];
    if (next) {
      setDirection(dir);
      setMode(next.value);
    }
  };

  const chart = (
    <>
      {mode === 'category' && (
        <CategoryDonut rows={categoryRows || []} categories={categories || []} />
      )}
      {mode === 'day' && <Donut slices={daySlices} emptyText="No spending yet" />}
      {mode === 'tag' && <TagBars rows={tagRows || []} />}
    </>
  );

  return (
    <div className="card-base p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="section-label">Spending breakdown</p>
        <SegControl
          options={RANGES}
          value={range}
          className="min-w-[272px]"
          onChange={pickRange}
        />
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          className="icon-btn"
          onClick={() => setOffset((o) => o - 1)}
          aria-label={`Previous ${unit}`}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="font-display font-bold text-sm w-44 text-center">{periodLabel}</span>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setOffset((o) => o + 1)}
          aria-label={`Next ${unit}`}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
      {isDesktop ? (
        <>
          <SegControl
            options={MODES}
            value={mode}
            onChange={setMode}
          />
          {chart}
        </>
      ) : (
        <>
          <div className="overflow-hidden">
            <motion.div
              key={mode}
              className="touch-pan-y"
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.15}
              onDragEnd={(e, info) => {
                if (info.offset.x < -60 || info.velocity.x < -500) go(1);
                else if (info.offset.x > 60 || info.velocity.x > 500) go(-1);
              }}
              initial={{ x: direction * 60, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
            >
              {chart}
            </motion.div>
          </div>
          <div className="flex justify-center gap-1.5" aria-hidden="true">
            {MODES.map((m) => (
              <span
                key={m.value}
                className={`h-1.5 rounded-full transition-all duration-200 ${
                  m.value === mode ? "w-4 bg-content" : "w-1.5 bg-content/25"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
