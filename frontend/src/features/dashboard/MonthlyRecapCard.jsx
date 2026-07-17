import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import Money from '../../components/ui/Money.jsx';

// Change vs the previous month. Direction is icon + word + sign, never color
// alone (status colors reserved; here we lean on the arrow + label).
function Delta({ current, previous, invert = false }) {
  if (!previous) return <span className="text-content-faint text-xs">—</span>;
  const diff = current - previous;
  const pct = Math.round((diff / previous) * 100);
  if (diff === 0)
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-content-muted">
        <Minus className="w-3 h-3" /> same
      </span>
    );
  const up = diff > 0;
  // For expenses, up is "bad" (danger); for income, up is "good" (success).
  const good = invert ? !up : up;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-xs font-bold ${
        good ? 'text-success' : 'text-danger'
      }`}
    >
      <Icon className="w-3 h-3" />
      {up ? '+' : ''}
      {pct}%
    </span>
  );
}

export default function MonthlyRecapCard({ recap }) {
  if (!recap) return null;
  return (
    <div className="card-base p-5">
      <p className="section-label mb-3">This month so far</p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-content-muted font-bold">Income</p>
          <Money centavos={recap.income} className="text-xl font-bold text-success" />
          <div className="mt-0.5">
            <Delta current={recap.income} previous={recap.prevIncome} invert />
          </div>
        </div>
        <div>
          <p className="text-xs text-content-muted font-bold">Expenses</p>
          <Money centavos={recap.expense} className="text-xl font-bold" />
          <div className="mt-0.5">
            <Delta current={recap.expense} previous={recap.prevExpense} />
          </div>
        </div>
      </div>
      <div className="mt-3 pt-3 border-t-2 border-line/10 flex items-baseline justify-between">
        <span className="text-xs font-bold text-content-muted">Net</span>
        <Money
          centavos={recap.net}
          className={`text-lg font-bold ${recap.net < 0 ? 'text-danger' : 'text-success'}`}
        />
      </div>
    </div>
  );
}
