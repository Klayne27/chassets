import { useState } from 'react';
import dayjs from 'dayjs';
import { Plus, HandCoins } from 'lucide-react';
import ResponsiveFormShell from '../../components/ui/ResponsiveFormShell.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import SegControl from '../../components/ui/SegControl.jsx';
import Money from '../../components/ui/Money.jsx';
import BudgetProgressBar from '../budgets/BudgetProgressBar.jsx';
import LoanForm from './LoanForm.jsx';
import LoanDetailSheet from './LoanDetailSheet.jsx';
import { useLoans } from '../../hooks/queries/useLoans.js';

const FILTERS = [
  { value: 'open', label: 'Open' },
  { value: 'settled', label: 'Settled' },
];

const repaidTotal = (loan) => loan.repayments.reduce((s, r) => s + r.amount, 0);

function LoanCard({ loan, onClick }) {
  const repaid = repaidTotal(loan);
  const remaining = loan.principal - repaid;
  const owesYou = loan.direction === 'lent';
  const overdue =
    loan.status === 'open' && loan.dueDate && dayjs(loan.dueDate).isBefore(dayjs(), 'day');

  return (
    <button
      onClick={onClick}
      className="w-full card-base p-4 text-left transition-all duration-150 ease-out-soft hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="flex items-center gap-3 mb-2">
        <div
          className={`w-11 h-11 rounded-full border-2 border-line grid place-items-center font-display font-bold text-lg shrink-0 ${
            owesYou ? 'bg-accent-2/60' : 'bg-accent/30'
          }`}
        >
          {loan.personName[0]?.toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-display font-bold truncate">{loan.personName}</p>
          <p className="text-xs text-content-muted">
            {owesYou ? 'owes you' : 'you owe'}
            {loan.dueDate && (
              <span className={overdue ? ' text-danger font-bold' : ''}>
                {' '}
                · due {dayjs(loan.dueDate).format('MMM D')}
                {overdue ? ' (overdue)' : ''}
              </span>
            )}
          </p>
        </div>
        <div className="text-right shrink-0">
          <Money centavos={loan.status === 'settled' ? loan.principal : remaining} className="font-bold" />
          {loan.status === 'open' && repaid > 0 && (
            <p className="text-[10px] text-content-muted">of <Money centavos={loan.principal} /></p>
          )}
        </div>
      </div>
      <BudgetProgressBar spent={repaid} budget={loan.principal} />
    </button>
  );
}

export default function LoansPage() {
  const { data: loans, isLoading } = useLoans();
  const [filter, setFilter] = useState('open');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [detailId, setDetailId] = useState(null);

  // Derive from query data so the detail sheet always shows fresh state.
  const detailLoan = (loans || []).find((l) => l._id === detailId) || null;
  const editingLoan = (loans || []).find((l) => l._id === editingId) || null;
  const visible = (loans || []).filter((l) => l.status === filter);

  const openSum = (direction) =>
    (loans || [])
      .filter((l) => l.status === 'open' && l.direction === direction)
      .reduce((sum, l) => sum + (l.principal - repaidTotal(l)), 0);
  const owedToYou = openSum('lent');
  const youOwe = openSum('borrowed');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-2xl">Loans</h1>
        <button
          className="btn-primary px-4 py-2 text-sm"
          onClick={() => {
            setEditingId(null);
            setFormOpen(true);
          }}
        >
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      {(owedToYou > 0 || youOwe > 0) && (
        <div className="card-base p-4 flex items-center justify-around text-center">
          <div>
            <p className="section-label">Owed to you</p>
            <Money centavos={owedToYou} className="font-bold text-success" />
          </div>
          <div className="w-px h-8 bg-line/20" />
          <div>
            <p className="section-label">You owe</p>
            <Money centavos={youOwe} className="font-bold text-danger" />
          </div>
        </div>
      )}

      <SegControl options={FILTERS} value={filter} onChange={setFilter} />

      {isLoading ? (
        <SkeletonList count={3} />
      ) : !visible.length ? (
        <EmptyState
          icon={<HandCoins className="w-7 h-7 text-ink dark:text-content" />}
          title={filter === 'open' ? 'No open loans' : 'No settled loans yet'}
          caption={filter === 'open' ? 'utang-free! ✨' : 'they show up here once repaid'}
          action={
            filter === 'open' ? (
              <button className="btn-primary mt-1" onClick={() => setFormOpen(true)}>
                <Plus className="w-4 h-4" /> Track a loan
              </button>
            ) : null
          }
        />
      ) : (
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {visible.map((loan) => (
            <LoanCard key={loan._id} loan={loan} onClick={() => setDetailId(loan._id)} />
          ))}
        </div>
      )}

      <ResponsiveFormShell
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingLoan ? `Edit — ${editingLoan.personName}` : 'New loan'}
      >
        <LoanForm
          key={editingLoan?._id || 'new'}
          loan={editingLoan}
          onDone={() => setFormOpen(false)}
        />
      </ResponsiveFormShell>

      <LoanDetailSheet
        loan={detailLoan}
        onClose={() => setDetailId(null)}
        onEdit={() => {
          setEditingId(detailId);
          setDetailId(null);
          setFormOpen(true);
        }}
      />
    </div>
  );
}
