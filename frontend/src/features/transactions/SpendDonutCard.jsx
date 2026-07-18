import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import SegControl from '../../components/ui/SegControl.jsx';
import Donut from '../../components/charts/Donut.jsx';
import CategoryDonut from '../../components/charts/CategoryDonut.jsx';
import TagBars from '../../components/charts/TagBars.jsx';
import { useByCategory, useByDay, useByTag } from '../../hooks/queries/useStats.js';
import { useCategories } from '../../hooks/queries/useCategories.js';
import { useIsDark } from '../../hooks/useIsDark.js';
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

// Spend share for the current week/month/year, sliced by category or by day.
export default function SpendDonutCard() {
  const [range, setRange] = useState('monthly');
  const [mode, setMode] = useState('category');
  const dark = useIsDark();

  const rangeWindow = useMemo(() => {
    const unit = RANGE_UNIT[range];
    return {
      from: dayjs().startOf(unit).toISOString(),
      to: dayjs().endOf(unit).toISOString(),
    };
  }, [range]);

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

  return (
    <div className="card-base p-5 space-y-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <p className="section-label">Spending breakdown</p>
        <SegControl options={RANGES} value={range} onChange={setRange} />
      </div>
      <SegControl options={MODES} value={mode} onChange={setMode} />
      {mode === 'category' && (
        <CategoryDonut rows={categoryRows || []} categories={categories || []} />
      )}
      {mode === 'day' && <Donut slices={daySlices} emptyText="No spending yet" />}
      {mode === 'tag' && <TagBars rows={tagRows || []} />}
    </div>
  );
}
