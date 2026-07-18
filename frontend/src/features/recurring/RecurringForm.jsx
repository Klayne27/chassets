import { useState } from 'react';
import toast from 'react-hot-toast';
import { Trash2 } from 'lucide-react';
import AmountInput from '../../components/ui/AmountInput.jsx';
import SegControl from '../../components/ui/SegControl.jsx';
import IconByName from '../../components/ui/IconByName.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import { useAccounts } from '../../hooks/queries/useAccounts.js';
import { useCategories } from '../../hooks/queries/useCategories.js';
import { useTags } from '../../hooks/queries/useTags.js';
import {
  useCreateRecurring,
  useUpdateRecurring,
  useDeleteRecurring,
} from '../../hooks/queries/useRecurring.js';
import { pesosToCentavos, centavosToPesos } from '../../lib/currency.js';
import { inputDate } from '../../lib/dates.js';
import { colorHex } from '../../lib/constants.js';

const TYPES = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];
const FREQUENCIES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'yearly', label: 'Yearly' },
];

export default function RecurringForm({ charge = null, onDone }) {
  const isEdit = Boolean(charge);
  const { data: accounts } = useAccounts();
  const { data: categories } = useCategories();
  const { data: tags } = useTags();

  const [form, setForm] = useState({
    name: charge?.name || '',
    type: charge?.type || 'expense',
    amount: centavosToPesos(charge?.amount) || '',
    accountId: charge?.accountId || '',
    categoryId: charge?.categoryId || '',
    tagIds: charge?.tagIds || [],
    frequency: charge?.frequency || 'monthly',
    startDate: inputDate(charge?.nextDueDate || new Date()),
    reminderDaysBefore: charge?.reminderDaysBefore ?? 2,
    note: charge?.note || '',
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const [confirmDelete, setConfirmDelete] = useState(false);
  const createMutation = useCreateRecurring();
  const updateMutation = useUpdateRecurring();
  const deleteMutation = useDeleteRecurring();
  const pending = createMutation.isPending || updateMutation.isPending;

  const accountId = form.accountId || accounts?.[0]?._id || '';
  const visibleCategories = (categories || []).filter(
    (c) => c.kind === (form.type === 'income' ? 'income' : 'expense')
  );

  const toggleTag = (id) =>
    set({
      tagIds: form.tagIds.includes(id)
        ? form.tagIds.filter((t) => t !== id)
        : [...form.tagIds, id],
    });

  const handleSubmit = (e) => {
    e.preventDefault();
    const body = {
      name: form.name,
      type: form.type,
      amount: pesosToCentavos(form.amount),
      accountId,
      categoryId: form.categoryId,
      tagIds: form.tagIds,
      frequency: form.frequency,
      startDate: new Date(`${form.startDate}T12:00:00`).toISOString(),
      reminderDaysBefore: Number(form.reminderDaysBefore) || 0,
      note: form.note,
    };
    if (body.amount <= 0) return toast.error('Enter an amount');
    if (!body.categoryId) return toast.error('Pick a category');
    const opts = { onSuccess: onDone };
    if (isEdit) updateMutation.mutate({ id: charge._id, ...body }, opts);
    else createMutation.mutate(body, opts);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="section-label block mb-1.5">Name</label>
        <input
          className="input-field"
          value={form.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="e.g. Netflix, Rent, Salary"
          required
          autoFocus
        />
      </div>

      <SegControl options={TYPES} value={form.type} onChange={(type) => set({ type, categoryId: '' })} />

      <div>
        <label className="section-label block mb-1.5">Amount</label>
        <AmountInput value={form.amount} onChange={(amount) => set({ amount })} />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="section-label block mb-1.5">Account</label>
          <select
            className="input-field"
            value={accountId}
            onChange={(e) => set({ accountId: e.target.value })}
          >
            {(accounts || []).map((a) => (
              <option key={a._id} value={a._id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="section-label block mb-1.5">Frequency</label>
          <select
            className="input-field"
            value={form.frequency}
            onChange={(e) => set({ frequency: e.target.value })}
          >
            {FREQUENCIES.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="section-label block mb-1.5">Category</label>
        <div className="flex flex-wrap gap-2">
          {visibleCategories.map((category) => (
            <button
              key={category._id}
              type="button"
              onClick={() => set({ categoryId: category._id })}
              className={`inline-flex items-center gap-1.5 rounded-full border-2 border-line px-3 py-1.5 text-sm font-bold transition-all duration-100 ${
                form.categoryId === category._id
                  ? 'bg-content text-surface-2 shadow-press'
                  : 'bg-surface-2 hover:bg-accent-2/30'
              }`}
            >
              <span
                className="w-5 h-5 rounded-full border border-line grid place-items-center"
                style={{ background: colorHex(category.color) }}
              >
                <IconByName name={category.icon} className="w-3 h-3 text-ink" />
              </span>
              {category.name}
            </button>
          ))}
        </div>
      </div>

      {(tags || []).length > 0 && (
        <div>
          <label className="section-label block mb-1.5">Tags</label>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <button
                key={tag._id}
                type="button"
                onClick={() => toggleTag(tag._id)}
                className={`rounded-full border-2 border-line px-3 py-1 text-sm font-bold transition-all duration-100 ${
                  form.tagIds.includes(tag._id)
                    ? 'bg-accent-2 shadow-press text-ink'
                    : 'bg-surface-2 hover:bg-accent-2/30'
                }`}
              >
                {tag.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="section-label block mb-1.5">
            {isEdit ? 'Next due' : 'First due'}
          </label>
          <input
            type="date"
            className="input-field"
            value={form.startDate}
            onChange={(e) => set({ startDate: e.target.value })}
            required
          />
        </div>
        <div>
          <label className="section-label block mb-1.5">Remind (days before)</label>
          <input
            type="number"
            min="0"
            max="30"
            className="input-field"
            value={form.reminderDaysBefore}
            onChange={(e) => set({ reminderDaysBefore: e.target.value })}
          />
        </div>
      </div>

      <div>
        <label className="section-label block mb-1.5">Note</label>
        <input
          className="input-field"
          value={form.note}
          onChange={(e) => set({ note: e.target.value })}
          placeholder="optional"
        />
      </div>

      <div className="flex gap-2 pt-1">
        {isEdit && (
          <button
            type="button"
            className="btn-danger px-4"
            onClick={() => setConfirmDelete(true)}
            aria-label="Delete recurring charge"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
        <button type="submit" className="btn-primary flex-1" disabled={pending}>
          {isEdit ? 'Save changes' : 'Add recurring'}
        </button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete "${charge?.name}"?`}
        message="Already-posted transactions stay; only the schedule is removed."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          deleteMutation.mutate(charge._id, { onSuccess: onDone });
        }}
      />
    </form>
  );
}
