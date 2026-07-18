import { useState } from 'react';
import dayjs from 'dayjs';
import toast from 'react-hot-toast';
import { Trash2, HandCoins, CheckCircle2, RotateCcw } from 'lucide-react';
import ResponsiveFormShell from '../../components/ui/ResponsiveFormShell.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import AmountInput from '../../components/ui/AmountInput.jsx';
import Money from '../../components/ui/Money.jsx';
import BudgetProgressBar from '../budgets/BudgetProgressBar.jsx';
import {
  useAddRepayment,
  useRemoveRepayment,
  useUpdateLoan,
  useDeleteLoan,
} from '../../hooks/queries/useLoans.js';
import { pesosToCentavos, formatCentavos } from '../../lib/currency.js';
import { inputDate } from '../../lib/dates.js';

const repaidTotal = (loan) => loan.repayments.reduce((s, r) => s + r.amount, 0);

export default function LoanDetailSheet({ loan, onClose, onEdit }) {
  const open = Boolean(loan);
  const addRepayment = useAddRepayment();
  const removeRepayment = useRemoveRepayment();
  const updateLoan = useUpdateLoan();
  const deleteLoan = useDeleteLoan();

  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(inputDate());
  const [deletingLoan, setDeletingLoan] = useState(false);
  const [deletingRepayment, setDeletingRepayment] = useState(null);

  if (!open) return <ResponsiveFormShell open={false} onClose={onClose} title="" />;

  const repaid = repaidTotal(loan);
  const remaining = loan.principal - repaid;
  const owesYou = loan.direction === 'lent';
  const settled = loan.status === 'settled';

  const submitRepayment = (e) => {
    e.preventDefault();
    const centavos = pesosToCentavos(amount);
    if (centavos <= 0) return toast.error('Enter an amount');
    addRepayment.mutate(
      { id: loan._id, amount: centavos, date: new Date(`${date}T12:00:00`).toISOString() },
      { onSuccess: () => setAmount('') }
    );
  };

  return (
    <>
      <ResponsiveFormShell open={open} onClose={onClose} title={loan.personName}>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className={settled ? 'badge-solid' : 'badge'}>
              {settled ? 'settled' : owesYou ? 'owes you' : 'you owe'}
            </span>
            <div className="flex gap-1.5">
              <button className="btn-secondary !px-3 !py-1.5 text-xs" onClick={onEdit}>
                Edit
              </button>
              <button
                className="btn-danger !px-3 !py-1.5 text-xs"
                onClick={() => setDeletingLoan(true)}
                aria-label="Delete loan"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <Money centavos={remaining} className="text-2xl font-bold" />
              <span className="text-xs text-content-muted">
                of <Money centavos={loan.principal} /> left
              </span>
            </div>
            <BudgetProgressBar spent={repaid} budget={loan.principal} />
            <div className="flex justify-between text-xs text-content-muted mt-1.5">
              <span>{dayjs(loan.date).format('MMM D, YYYY')}</span>
              {loan.dueDate && <span>due {dayjs(loan.dueDate).format('MMM D, YYYY')}</span>}
            </div>
            {loan.note && <p className="text-sm text-content-muted mt-1">{loan.note}</p>}
          </div>

          {loan.repayments.length > 0 && (
            <div>
              <p className="section-label mb-2">Repayments</p>
              <ul className="space-y-1.5">
                {loan.repayments.map((r) => (
                  <li
                    key={r._id}
                    className="flex items-center gap-2 rounded-xl border-2 border-line/20 px-3 py-2 text-sm"
                  >
                    <HandCoins className="w-4 h-4 text-content-faint shrink-0" />
                    <span className="flex-1 font-bold">{formatCentavos(r.amount)}</span>
                    <span className="text-xs text-content-muted">
                      {dayjs(r.date).format('MMM D')}
                    </span>
                    <button
                      className="icon-btn-danger !p-1"
                      onClick={() => setDeletingRepayment(r)}
                      aria-label="Remove repayment"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {!settled ? (
            <form onSubmit={submitRepayment} className="space-y-2">
              <p className="section-label">Add repayment</p>
              <div className="grid grid-cols-2 gap-2">
                <AmountInput
                  value={amount}
                  onChange={setAmount}
                  placeholder={(remaining / 100).toFixed(2)}
                />
                <input
                  type="date"
                  className="input-field"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="btn-primary flex-1 !py-2 text-sm"
                  disabled={addRepayment.isPending}
                >
                  Record repayment
                </button>
                <button
                  type="button"
                  className="btn-secondary !py-2 text-sm"
                  onClick={() =>
                    updateLoan.mutate({ id: loan._id, status: 'settled' }, { onSuccess: onClose })
                  }
                  data-tooltip-id="app-tip"
                  data-tooltip-content="Forgive the rest"
                >
                  <CheckCircle2 className="w-4 h-4" /> Settle
                </button>
              </div>
            </form>
          ) : (
            <button
              className="btn-secondary w-full !py-2 text-sm"
              onClick={() => updateLoan.mutate({ id: loan._id, status: 'open' })}
            >
              <RotateCcw className="w-4 h-4" /> Reopen
            </button>
          )}
        </div>
      </ResponsiveFormShell>

      <ConfirmDialog
        open={deletingLoan}
        title={`Delete loan with ${loan.personName}?`}
        message={
          loan.transactionId
            ? 'Its linked transactions will be removed and balances adjusted back.'
            : 'This removes the ledger entry.'
        }
        onCancel={() => setDeletingLoan(false)}
        onConfirm={() => {
          setDeletingLoan(false);
          deleteLoan.mutate(loan._id, { onSuccess: onClose });
        }}
      />
      <ConfirmDialog
        open={Boolean(deletingRepayment)}
        title={`Remove ${deletingRepayment ? formatCentavos(deletingRepayment.amount) : ''} repayment?`}
        message="Its linked transaction (if any) is reversed too."
        confirmLabel="Remove"
        onCancel={() => setDeletingRepayment(null)}
        onConfirm={() => {
          removeRepayment.mutate({ id: loan._id, repaymentId: deletingRepayment._id });
          setDeletingRepayment(null);
        }}
      />
    </>
  );
}
