import { useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import ChartTooltip from './ChartTooltip.jsx';
import { categorySlotMap, OTHER_COLOR, CATEGORICAL } from '../../lib/chartColors.js';
import { useIsDark } from '../../hooks/useIsDark.js';
import { formatCentavos, formatCompact } from '../../lib/currency.js';

// Spend by category. Slices render in STABLE category order (creation order =
// the validated palette order); categories beyond the 8 slots fold into a
// single gray "Other". Legend rows (sorted by value) carry identity in text.
export default function CategoryDonut({ rows = [], categories = [] }) {
  const dark = useIsDark();

  const { slices, total } = useMemo(() => {
    const slotMap = categorySlotMap(categories, dark);
    const byId = Object.fromEntries(rows.map((r) => [String(r.categoryId), r]));
    const palette = dark ? CATEGORICAL.dark : CATEGORICAL.light;
    const ordered = [...categories].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );
    const named = [];
    let other = 0;
    ordered.forEach((category, i) => {
      const row = byId[String(category._id)];
      if (!row?.total) return;
      if (i < palette.length) {
        named.push({ name: category.name, value: row.total, color: slotMap[category._id] });
      } else {
        other += row.total;
      }
    });
    // uncategorized / deleted-category rows fold into Other too
    rows.forEach((r) => {
      if (!categories.some((c) => String(c._id) === String(r.categoryId))) other += r.total;
    });
    if (other > 0) named.push({ name: 'Other', value: other, color: OTHER_COLOR });
    return { slices: named, total: named.reduce((s, x) => s + x.value, 0) };
  }, [rows, categories, dark]);

  if (!slices.length) {
    return <p className="text-sm text-content-muted py-6 text-center">No spending yet</p>;
  }

  const legend = [...slices].sort((a, b) => b.value - a.value);

  return (
    <div className="flex items-center gap-4">
      <div className="relative w-36 h-36 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="100%"
              stroke="rgb(var(--surface-2))"
              strokeWidth={2}
              isAnimationActive={false}
            >
              {slices.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
          <div className="text-center">
            <p className="text-[10px] font-bold text-content-muted uppercase">Total</p>
            <p className="font-display font-bold text-sm">{formatCompact(total)}</p>
          </div>
        </div>
      </div>
      <ul className="flex-1 min-w-0 space-y-1.5">
        {legend.map((slice) => (
          <li key={slice.name} className="flex items-center gap-2 text-sm">
            <span
              className="w-3 h-3 rounded-full border border-line shrink-0"
              style={{ background: slice.color }}
            />
            <span className="font-bold truncate flex-1">{slice.name}</span>
            <span className="font-display font-bold shrink-0">
              {formatCentavos(slice.value)}
            </span>
            <span className="text-content-faint text-xs w-9 text-right shrink-0">
              {Math.round((slice.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
