import { useState } from 'react';
import SegControl from '../../components/ui/SegControl.jsx';
import IconByName, { ICON_NAMES } from '../../components/ui/IconByName.jsx';
import { PALETTE } from '../../lib/constants.js';
import { useCreateCategory, useUpdateCategory } from '../../hooks/queries/useCategories.js';
import { useIsDesktop } from '../../hooks/useIsDesktop.js';

const KINDS = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
];

export default function CategoryForm({ category = null, onDone }) {
  const isEdit = Boolean(category);
  const isDesktop = useIsDesktop();
  const [form, setForm] = useState({
    name: category?.name || '',
    kind: category?.kind || 'expense',
    icon: category?.icon || 'sparkles',
    color: category?.color || 'pastel-pink',
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const createMutation = useCreateCategory();
  const updateMutation = useUpdateCategory();
  const pending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e) => {
    e.preventDefault();
    const opts = { onSuccess: onDone };
    if (isEdit) updateMutation.mutate({ id: category._id, ...form }, opts);
    else createMutation.mutate(form, opts);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="section-label block mb-1.5">Name</label>
        <input
          className="input-field"
          value={form.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder="e.g. Groceries"
          required
          autoFocus={isDesktop}
        />
      </div>

      <div>
        <label className="section-label block mb-1.5">Kind</label>
        <SegControl options={KINDS} value={form.kind} onChange={(kind) => set({ kind })} />
      </div>

      <div>
        <label className="section-label block mb-1.5">Icon</label>
        <div className="flex flex-wrap gap-2">
          {ICON_NAMES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => set({ icon: name })}
              className={`w-11 h-11 rounded-xl border-2 border-line grid place-items-center transition-all ${
                form.icon === name ? 'bg-accent shadow-press' : 'bg-surface-2 hover:bg-accent-2/30'
              }`}
              aria-label={name}
            >
              <IconByName name={name} className="w-5 h-5 text-ink dark:text-content" />
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="section-label block mb-1.5">Color</label>
        <div className="flex flex-wrap gap-2">
          {PALETTE.map(({ key, hex }) => (
            <button
              key={key}
              type="button"
              onClick={() => set({ color: key })}
              className={`w-9 h-9 rounded-full border-2 border-line transition-transform ${
                form.color === key
                  ? 'scale-110 ring-2 ring-accent ring-offset-2 ring-offset-surface-2'
                  : ''
              }`}
              style={{ background: hex }}
              aria-label={key}
            />
          ))}
        </div>
      </div>

      <button type="submit" className="btn-primary w-full" disabled={pending || !form.name.trim()}>
        {isEdit ? 'Save changes' : 'Add category'}
      </button>
    </form>
  );
}
