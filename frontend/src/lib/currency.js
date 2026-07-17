// All amounts travel as integer centavos; only format at the edge.
const fmt = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });

export const formatCentavos = (centavos) => fmt.format((centavos || 0) / 100);

// "1,234.50" | "₱1234.5" | 1234.5 → 123450
export const pesosToCentavos = (value) => {
  const n = parseFloat(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
};

// For pre-filling form inputs.
export const centavosToPesos = (centavos) =>
  centavos === null || centavos === undefined ? '' : (centavos / 100).toFixed(2);

// Compact for axis ticks / direct labels: ₱1.2k, ₱3.4M
export const formatCompact = (centavos) => {
  const v = (centavos || 0) / 100;
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `₱${(v / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `₱${(v / 1_000).toFixed(1)}k`;
  return `₱${Math.round(v)}`;
};
