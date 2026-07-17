import { useState } from 'react';
import dayjs from 'dayjs';
import { Plus, Pencil, Trash2, ChevronLeft, ChevronRight, Target } from 'lucide-react';
import ResponsiveFormShell from '../../components/ui/ResponsiveFormShell.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import IconByName from '../../components/ui/IconByName.jsx';
import Money from '../../components/ui/Money.jsx';
import BudgetForm from './BudgetForm.jsx';
import BudgetProgressBar from './BudgetProgressBar.jsx';
import { useBudgets, useDeleteBudget } from '../../hooks/queries/useBudgets.js';
import { formatCentavos } from '../../lib/currency.js';
import { colorHex } from '../../lib/constants.js';

export default function BudgetsPage() {
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
  const { data, isLoading } = useBudgets(month);
  const deleteMutation = useDeleteBudget();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const items = data?.items || [];
  const totals = items.reduce(
    (acc, b) => ({ budget: acc.budget + b.amount, spent: acc.spent + b.spent }),
    { budget: 0, spent: 0 }
  );
  const isCurrentMonth = month === dayjs().format('YYYY-MM');
  const shift = (n) => setMonth(dayjs(`${month}-01`).add(n, 'month').format('YYYY-MM'));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-2xl">Budgets</h1>
        <button
          className="btn-primary px-4 py-2 text-sm"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      <div className="flex items-center justify-center gap-2">
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="font-display font-bold w-36 text-center">
          {dayjs(`${month}-01`).format('MMMM YYYY')}
        </span>
        <button
          className="icon-btn"
          onClick={() => shift(1)}
          disabled={isCurrentMonth}
          aria-label="Next month"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {isLoading ? (
        <SkeletonList count={3} />
      ) : !items.length ? (
        <EmptyState
          icon={<Target className="w-7 h-7 text-ink dark:text-content" />}
          title="No budgets yet"
          caption="give each category a monthly cap ✨"
          action={
            <button className="btn-primary mt-1" onClick={() => setFormOpen(true)}>
              <Plus className="w-4 h-4" /> Set your first budget
            </button>
          }
        />
      ) : (
        <>
          <div className="card-base p-5">
            <div className="flex items-baseline justify-between mb-2">
              <p className="section-label">This month overall</p>
              <p className="text-sm font-bold">
                {formatCentavos(totals.spent)}{' '}
                <span className="text-content-muted font-normal">
                  of {formatCentavos(totals.budget)}
                </span>
              </p>
            </div>
            <BudgetProgressBar spent={totals.spent} budget={totals.budget} />
          </div>

          <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
            {items.map((b) => {
              const pct = b.amount > 0 ? Math.round((b.spent / b.amount) * 100) : 0;
              const left = b.amount - b.spent;
              return (
                <div key={b._id} className="card-base p-4">
                  <div className="flex items-center gap-3 mb-2">
                    <div
                      className="w-10 h-10 rounded-xl border-2 border-line grid place-items-center shrink-0"
                      style={{ background: colorHex(b.color) }}
                    >
                      <IconByName name={b.icon} className="w-5 h-5 text-ink" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-display font-bold truncate">{b.name}</p>
                      <p className="text-xs text-content-muted">
                        <Money centavos={b.spent} className="font-bold" /> of{' '}
                        <Money centavos={b.amount} /> · {pct}%
                      </p>
                    </div>
                    <button
                      className="icon-btn"
                      aria-label={`Edit ${b.name} budget`}
                      onClick={() => {
                        setEditing(b);
                        setFormOpen(true);
                      }}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      className="icon-btn-danger"
                      aria-label={`Remove ${b.name} budget`}
                      onClick={() => setDeleting(b)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <BudgetProgressBar spent={b.spent} budget={b.amount} />
                  <p className="mt-1.5 text-xs font-bold">
                    {left >= 0 ? (
                      <span className="text-content-muted">
                        {formatCentavos(left)} left
                      </span>
                    ) : (
                      <span className="text-danger">
                        {formatCentavos(-left)} over budget
                      </span>
                    )}
                  </p>
                </div>
              );
            })}
          </div>
        </>
      )}

      <ResponsiveFormShell
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit budget' : 'New budget'}
      >
        <BudgetForm
          key={editing?._id || 'new'}
          budget={editing}
          existingCategoryIds={items.map((b) => String(b.categoryId))}
          onDone={() => setFormOpen(false)}
        />
      </ResponsiveFormShell>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Remove ${deleting?.name} budget?`}
        message="Transactions and history stay — only the monthly cap goes."
        confirmLabel="Remove"
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          deleteMutation.mutate(String(deleting.categoryId));
          setDeleting(null);
        }}
      />
    </div>
  );
}
