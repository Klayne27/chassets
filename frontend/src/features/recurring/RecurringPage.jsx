import { useState } from 'react';
import dayjs from 'dayjs';
import { Plus, Repeat, Zap, Pencil, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import ResponsiveFormShell from '../../components/ui/ResponsiveFormShell.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import IconByName from '../../components/ui/IconByName.jsx';
import Money from '../../components/ui/Money.jsx';
import RecurringForm from './RecurringForm.jsx';
import { useRecurring, usePostNow } from '../../hooks/queries/useRecurring.js';
import { useCategories } from '../../hooks/queries/useCategories.js';
import { colorHex } from '../../lib/constants.js';

const FREQ_LABEL = { weekly: 'Weekly', monthly: 'Monthly', yearly: 'Yearly' };

function ChargeCard({ charge, category, onEdit, onPostNow, posting }) {
  const due = dayjs(charge.nextDueDate);
  const daysAway = due.startOf('day').diff(dayjs().startOf('day'), 'day');
  const dueLabel =
    daysAway < 0 ? 'overdue' : daysAway === 0 ? 'due today' : daysAway === 1 ? 'tomorrow' : `in ${daysAway} days`;
  const isIncome = charge.type === 'income';

  return (
    <div className={`card-base p-4 ${charge.isActive ? '' : 'opacity-60'}`}>
      <div className="flex items-center gap-3">
        <div
          className="w-11 h-11 rounded-xl border-2 border-line grid place-items-center shrink-0"
          style={{ background: colorHex(category?.color) }}
        >
          <IconByName name={category?.icon} className="w-5 h-5 text-ink" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="font-display font-bold truncate">{charge.name}</p>
            {isIncome ? (
              <ArrowDownLeft className="w-3.5 h-3.5 text-success shrink-0" />
            ) : (
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            )}
          </div>
          <p className="text-xs text-content-muted">
            {FREQ_LABEL[charge.frequency]} ·{' '}
            {charge.isActive ? (
              <span className={daysAway <= 2 ? 'text-danger font-bold' : ''}>
                {due.format('MMM D')} ({dueLabel})
              </span>
            ) : (
              'paused'
            )}
          </p>
        </div>
        <Money
          centavos={charge.amount}
          className={`font-bold shrink-0 ${isIncome ? 'text-success' : ''}`}
        />
      </div>
      <div className="flex gap-2 mt-3">
        <button
          className="btn-secondary flex-1 !py-1.5 text-xs"
          onClick={onPostNow}
          disabled={posting}
        >
          <Zap className="w-3.5 h-3.5" /> Post now
        </button>
        <button className="btn-secondary !px-3 !py-1.5 text-xs" onClick={onEdit} aria-label="Edit">
          <Pencil className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

export default function RecurringPage() {
  const { data: charges, isLoading } = useRecurring();
  const { data: categories } = useCategories();
  const postNow = usePostNow();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const categoryMap = Object.fromEntries((categories || []).map((c) => [c._id, c]));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-2xl">Recurring</h1>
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

      <p className="text-sm text-content-muted">
        These post automatically on their due date — even if the app is closed.
      </p>

      {isLoading ? (
        <SkeletonList count={3} />
      ) : !charges?.length ? (
        <EmptyState
          icon={<Repeat className="w-7 h-7 text-ink dark:text-content" />}
          title="No recurring charges"
          caption="add rent, subscriptions, salary… ✨"
          action={
            <button className="btn-primary mt-1" onClick={() => setFormOpen(true)}>
              <Plus className="w-4 h-4" /> Add your first
            </button>
          }
        />
      ) : (
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {charges.map((charge) => (
            <ChargeCard
              key={charge._id}
              charge={charge}
              category={categoryMap[charge.categoryId]}
              posting={postNow.isPending}
              onPostNow={() => postNow.mutate(charge._id)}
              onEdit={() => {
                setEditing(charge);
                setFormOpen(true);
              }}
            />
          ))}
        </div>
      )}

      <ResponsiveFormShell
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit recurring' : 'New recurring charge'}
      >
        <RecurringForm key={editing?._id || 'new'} charge={editing} onDone={() => setFormOpen(false)} />
      </ResponsiveFormShell>
    </div>
  );
}
