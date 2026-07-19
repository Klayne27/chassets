import { useMemo } from 'react';
import dayjs from 'dayjs';
import { Plus } from 'lucide-react';
import ResponsiveFormShell from '../../components/ui/ResponsiveFormShell.jsx';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import TransactionRow from '../transactions/TransactionRow.jsx';
import Money from '../../components/ui/Money.jsx';
import { useTransactions } from '../../hooks/queries/useTransactions.js';
import { useCategories } from '../../hooks/queries/useCategories.js';
import { useAccounts } from '../../hooks/queries/useAccounts.js';
import { useTags } from '../../hooks/queries/useTags.js';
import { useUiStore } from '../../stores/uiStore.js';

// Drill-down for a single day. `day` is a 'YYYY-MM-DD' string (or null = closed).
export default function DayDetailSheet({ day, onClose }) {
  const open = Boolean(day);
  const params = useMemo(
    () =>
      day
        ? {
            from: dayjs(`${day}T00:00:00`).toISOString(),
            to: dayjs(`${day}T23:59:59.999`).toISOString(),
          }
        : {},
    [day]
  );

  const { data, isLoading } = useTransactions(params);
  const { data: categories } = useCategories();
  const { data: accounts } = useAccounts();
  const { data: tags } = useTags();
  const openSheet = useUiStore((s) => s.openSheet);

  const byId = (list) => Object.fromEntries((list || []).map((x) => [x._id, x]));
  const items = data?.pages?.[0]?.items || [];

  const totals = items.reduce(
    (acc, t) => {
      if (t.type === 'expense') acc.expense += t.amount;
      if (t.type === 'income') acc.income += t.amount;
      return acc;
    },
    { expense: 0, income: 0 }
  );

  // Close this sheet first — the transaction sheet is its own overlay and
  // would otherwise open stacked behind it.
  const openTransaction = (payload) => {
    onClose();
    openSheet('transaction', payload);
  };
  const addForDay = () => openTransaction({ defaultDate: day });

  return (
    <ResponsiveFormShell
      open={open}
      onClose={onClose}
      title={day ? dayjs(day).format('dddd, MMM D') : ''}
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex gap-4 text-sm">
            {totals.income > 0 && (
              <span className="font-bold text-success">
                +<Money centavos={totals.income} />
              </span>
            )}
            {totals.expense > 0 && (
              <span className="font-bold">
                −<Money centavos={totals.expense} />
              </span>
            )}
          </div>
          <button className="btn-secondary px-3 py-1.5 text-xs" onClick={addForDay}>
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>

        {isLoading ? (
          <SkeletonList count={3} height="h-16" />
        ) : !items.length ? (
          <EmptyState title="Nothing on this day" caption="tap add to log something ✨" />
        ) : (
          <div className="space-y-2">
            {items.map((tx) => (
              <TransactionRow
                key={tx._id}
                tx={tx}
                categoryMap={byId(categories)}
                accountMap={byId(accounts)}
                tagMap={byId(tags)}
                onClick={() => openTransaction({ transaction: tx })}
              />
            ))}
          </div>
        )}
      </div>
    </ResponsiveFormShell>
  );
}
