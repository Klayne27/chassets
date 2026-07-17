import { useIsDark } from '../../hooks/useIsDark.js';
import { LINE_COLOR } from '../../lib/chartColors.js';
import { formatCentavos } from '../../lib/currency.js';

// Spend by tag — magnitude job, single hue; identity lives in the text labels.
// Plain HTML bars (no axis needed at this size), values direct-labeled.
export default function TagBars({ rows = [] }) {
  const dark = useIsDark();
  const color = dark ? LINE_COLOR.dark : LINE_COLOR.light;
  if (!rows.length) {
    return <p className="text-sm text-content-muted py-6 text-center">No tagged spending yet</p>;
  }
  const max = Math.max(...rows.map((r) => r.total));

  return (
    <ul className="space-y-2.5">
      {rows.map((row) => (
        <li key={row.tagId}>
          <div className="flex items-baseline justify-between text-sm mb-1">
            <span className="font-bold">{row.name}</span>
            <span className="font-display font-bold">{formatCentavos(row.total)}</span>
          </div>
          <div className="h-2.5 rounded-full bg-content/10 overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${Math.max((row.total / max) * 100, 3)}%`, background: color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
