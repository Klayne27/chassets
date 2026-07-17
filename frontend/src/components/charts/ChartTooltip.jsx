import { formatCentavos } from '../../lib/currency.js';

// Shared Recharts tooltip content in the app's card language.
// Identity is carried by the chip + name text (text tokens, never series color).
export default function ChartTooltip({ active, payload, label, labelFormatter }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="card-base !shadow-lift px-3 py-2 text-xs">
      {label !== undefined && (
        <p className="font-bold text-content-muted mb-1">
          {labelFormatter ? labelFormatter(label) : label}
        </p>
      )}
      {payload.map((entry) => (
        <p key={entry.dataKey || entry.name} className="flex items-center gap-1.5 font-bold">
          <span
            className="w-2.5 h-2.5 rounded-full border border-line inline-block"
            style={{ background: entry.color || entry.payload?.fill }}
          />
          <span className="text-content-muted">{entry.name}:</span>
          <span>{formatCentavos(entry.value)}</span>
        </p>
      ))}
    </div>
  );
}
