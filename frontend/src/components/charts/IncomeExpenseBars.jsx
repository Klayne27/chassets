import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import dayjs from 'dayjs';
import ChartTooltip from './ChartTooltip.jsx';
import { INCOME_COLOR, EXPENSE_COLOR, chartChrome } from '../../lib/chartColors.js';
import { formatCompact } from '../../lib/currency.js';

const PERIOD_LABEL = {
  weekly: (p) => dayjs(p).format('MMM D'),
  monthly: (p) => dayjs(`${p}-01`).format('MMM'),
  yearly: (p) => p,
};

// Two fixed series (validated blue/rose pair) — legend chips carry identity.
export default function IncomeExpenseBars({ data = [], granularity = 'monthly' }) {
  const toLabel = PERIOD_LABEL[granularity] || PERIOD_LABEL.monthly;
  const rows = data.map((d) => ({ ...d, label: toLabel(d.period) }));
  const empty = rows.every((r) => !r.income && !r.expense);
  if (empty) {
    return <p className="text-sm text-content-muted py-6 text-center">Nothing to chart yet</p>;
  }

  return (
    <div>
      <div className="flex gap-4 mb-2 text-xs font-bold">
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border border-line" style={{ background: INCOME_COLOR }} />
          Income
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border border-line" style={{ background: EXPENSE_COLOR }} />
          Expenses
        </span>
      </div>
      <ResponsiveContainer width="100%" height={180}>
        <BarChart data={rows} barGap={2} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={chartChrome.grid} />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: chartChrome.axis, fontSize: chartChrome.tickFontSize }}
          />
          <YAxis
            tickFormatter={formatCompact}
            tickLine={false}
            axisLine={false}
            width={44}
            tick={{ fill: chartChrome.axis, fontSize: chartChrome.tickFontSize }}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgb(var(--content) / 0.06)' }} />
          <Bar dataKey="income" name="Income" fill={INCOME_COLOR} radius={[4, 4, 0, 0]} maxBarSize={16} isAnimationActive={false} />
          <Bar dataKey="expense" name="Expenses" fill={EXPENSE_COLOR} radius={[4, 4, 0, 0]} maxBarSize={16} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
