import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import dayjs from 'dayjs';
import ChartTooltip from './ChartTooltip.jsx';
import { LINE_COLOR, chartChrome } from '../../lib/chartColors.js';
import { useIsDark } from '../../hooks/useIsDark.js';
import { formatCompact } from '../../lib/currency.js';

// Single series (the card title names it — no legend needed).
export default function BalanceLine({ data = [] }) {
  const dark = useIsDark();
  const color = dark ? LINE_COLOR.dark : LINE_COLOR.light;

  if (data.length < 2) {
    return <p className="text-sm text-content-muted py-6 text-center">Not enough days yet</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={180}>
      <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={chartChrome.grid} />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          interval="preserveStartEnd"
          minTickGap={40}
          tickFormatter={(d) => dayjs(d).format('MMM D')}
          tick={{ fill: chartChrome.axis, fontSize: chartChrome.tickFontSize }}
        />
        <YAxis
          tickFormatter={formatCompact}
          tickLine={false}
          axisLine={false}
          width={48}
          domain={['auto', 'auto']}
          tick={{ fill: chartChrome.axis, fontSize: chartChrome.tickFontSize }}
        />
        <Tooltip
          content={<ChartTooltip labelFormatter={(d) => dayjs(d).format('ddd, MMM D')} />}
          cursor={{ stroke: chartChrome.axis, strokeDasharray: '3 3' }}
        />
        <Area
          type="monotone"
          dataKey="balance"
          name="Balance"
          stroke={color}
          strokeWidth={2}
          fill={color}
          fillOpacity={0.12}
          dot={false}
          activeDot={{ r: 4, strokeWidth: 2, stroke: 'rgb(var(--surface-2))' }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
