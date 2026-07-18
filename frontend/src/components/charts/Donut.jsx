import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import ChartTooltip from './ChartTooltip.jsx';
import { formatCentavos, formatCompact } from '../../lib/currency.js';

// Presentational donut + legend. `slices` arrive in STABLE entity order
// (that ordering is the CVD-safety mechanism); the legend re-sorts by value.
// Identity is carried by the chip + name text, never color alone.
export default function Donut({ slices = [], emptyText = 'Nothing to chart yet' }) {
  if (!slices.length) {
    return <p className="text-sm text-content-muted py-6 text-center">{emptyText}</p>;
  }

  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const legend = [...slices].sort((a, b) => b.value - a.value);

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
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
      <ul className="w-full flex-1 min-w-0 space-y-1.5">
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
