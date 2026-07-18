import { useState } from 'react';
import toast from 'react-hot-toast';
import AmountInput from '../../components/ui/AmountInput.jsx';
import SegControl from '../../components/ui/SegControl.jsx';
import { useAccounts } from '../../hooks/queries/useAccounts.js';
import { useCreateLoan, useUpdateLoan } from '../../hooks/queries/useLoans.js';
import { pesosToCentavos, centavosToPesos } from '../../lib/currency.js';
import { inputDate } from '../../lib/dates.js';

const DIRECTIONS = [
  { value: 'lent', label: 'I lent money' },
  { value: 'borrowed', label: 'I borrowed' },
];

export default function LoanForm({ loan = null, onDone }) {
  const isEdit = Boolean(loan);
  const { data: accounts } = useAccounts();
  const [form, setForm] = useState({
    personName: loan?.personName || '',
    direction: loan?.direction || 'lent',
    principal: centavosToPesos(loan?.principal) || '',
    date: inputDate(loan?.date || new Date()),
    dueDate: loan?.dueDate ? inputDate(loan.dueDate) : '',
    accountId: loan?.accountId || '',
    note: loan?.note || '',
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const createMutation = useCreateLoan();
  const updateMutation = useUpdateLoan();
  const pending = createMutation.isPending || updateMutation.isPending;
  const principalLocked = isEdit && loan.repayments?.length > 0;

  const handleSubmit = (e) => {
    e.preventDefault();
    const opts = { onSuccess: onDone };
    if (isEdit) {
      const body = {
        personName: form.personName,
        dueDate: form.dueDate ? new Date(`${form.dueDate}T12:00:00`).toISOString() : null,
        note: form.note,
      };
      if (!principalLocked) body.principal = pesosToCentavos(form.principal);
      updateMutation.mutate({ id: loan._id, ...body }, opts);
    } else {
      const principal = pesosToCentavos(form.principal);
      if (principal <= 0) return toast.error('Enter an amount');
      createMutation.mutate(
        {
          personName: form.personName,
          direction: form.direction,
          principal,
          date: new Date(`${form.date}T12:00:00`).toISOString(),
          dueDate: form.dueDate ? new Date(`${form.dueDate}T12:00:00`).toISOString() : null,
          accountId: form.accountId || null,
          note: form.note,
        },
        opts
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="section-label block mb-1.5">Who?</label>
        <input
          className="input-field"
          value={form.personName}
          onChange={(e) => set({ personName: e.target.value })}
          placeholder="e.g. Maria, Kuya Jun"
          required
          autoFocus={!isEdit}
        />
      </div>

      {!isEdit && (
        <SegControl
          options={DIRECTIONS}
          value={form.direction}
          onChange={(direction) => set({ direction })}
        />
      )}

      <div>
        <label className="section-label block mb-1.5">Amount</label>
        <AmountInput
          value={form.principal}
          onChange={(principal) => set({ principal })}
          disabled={principalLocked}
        />
        {principalLocked && (
          <p className="text-xs text-content-faint mt-1">
            Locked — repayments already exist
          </p>
        )}
      </div>

      {!isEdit && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="section-label block mb-1.5">Date</label>
              <input
                type="date"
                className="input-field"
                value={form.date}
                onChange={(e) => set({ date: e.target.value })}
                required
              />
            </div>
            <div>
              <label className="section-label block mb-1.5">Due back (optional)</label>
              <input
                type="date"
                className="input-field"
                value={form.dueDate}
                onChange={(e) => set({ dueDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="section-label block mb-1.5">
              {form.direction === 'lent' ? 'Take the money from' : 'Put the money into'}
            </label>
            <select
              className="input-field"
              value={form.accountId}
              onChange={(e) => set({ accountId: e.target.value })}
            >
              <option value="">Don't touch my accounts</option>
              {(accounts || []).map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-content-faint mt-1">
              Linking an account records real transactions so balances stay true.
            </p>
          </div>
        </>
      )}

      {isEdit && (
        <div>
          <label className="section-label block mb-1.5">Due back (optional)</label>
          <input
            type="date"
            className="input-field"
            value={form.dueDate}
            onChange={(e) => set({ dueDate: e.target.value })}
          />
        </div>
      )}

      <div>
        <label className="section-label block mb-1.5">Note</label>
        <input
          className="input-field"
          value={form.note}
          onChange={(e) => set({ note: e.target.value })}
          placeholder="optional"
        />
      </div>

      <button
        type="submit"
        className="btn-primary w-full"
        disabled={pending || !form.personName.trim()}
      >
        {isEdit ? 'Save changes' : 'Add loan'}
      </button>
    </form>
  );
}
