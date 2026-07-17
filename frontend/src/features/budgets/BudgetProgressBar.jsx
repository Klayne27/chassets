// Budget progress: color signals status but never alone — the % and amounts
// are always printed beside it.
export default function BudgetProgressBar({ spent, budget, className = '' }) {
  const pct = budget > 0 ? (spent / budget) * 100 : 0;
  const fill =
    pct >= 100 ? 'bg-danger' : pct >= 80 ? 'bg-accent-2' : 'bg-accent';
  return (
    <div className={`h-3 rounded-full bg-content/10 border border-line/30 overflow-hidden ${className}`}>
      <div
        className={`h-full rounded-full transition-all duration-300 ${fill}`}
        style={{ width: `${Math.min(Math.max(pct, pct > 0 ? 3 : 0), 100)}%` }}
      />
    </div>
  );
}
