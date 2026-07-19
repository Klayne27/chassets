import { useState } from 'react';
import AmountInput from '../../components/ui/AmountInput.jsx';
import IconByName from '../../components/ui/IconByName.jsx';
import { useCategories } from '../../hooks/queries/useCategories.js';
import { useUpsertBudget } from '../../hooks/queries/useBudgets.js';
import { useIsDesktop } from '../../hooks/useIsDesktop.js';
import { pesosToCentavos, centavosToPesos } from '../../lib/currency.js';
import { colorHex } from '../../lib/constants.js';

// Create: pick an expense category without a budget yet. Edit: category fixed.
export default function BudgetForm({ budget = null, existingCategoryIds = [], onDone }) {
  const isEdit = Boolean(budget);
  const isDesktop = useIsDesktop();
  const { data: categories } = useCategories();
  const [categoryId, setCategoryId] = useState(budget?.categoryId || '');
  const [amount, setAmount] = useState(centavosToPesos(budget?.amount));

  const upsertMutation = useUpsertBudget();

  const available = (categories || []).filter(
    (c) => c.kind === 'expense' && !existingCategoryIds.includes(c._id)
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    upsertMutation.mutate(
      { categoryId, amount: pesosToCentavos(amount) },
      { onSuccess: onDone }
    );
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {isEdit ? (
        <div className="flex items-center gap-2">
          <span
            className="w-9 h-9 rounded-lg border-2 border-line grid place-items-center"
            style={{ background: colorHex(budget.color) }}
          >
            <IconByName name={budget.icon} className="w-4 h-4 text-ink" />
          </span>
          <span className="font-display font-bold">{budget.name}</span>
        </div>
      ) : (
        <div>
          <label className="section-label block mb-1.5">Category</label>
          <div className="flex flex-wrap gap-2">
            {available.map((category) => (
              <button
                key={category._id}
                type="button"
                onClick={() => setCategoryId(category._id)}
                className={`inline-flex items-center gap-1.5 rounded-full border-2 border-line px-3 py-1.5 text-sm font-bold transition-all duration-100 ${
                  categoryId === category._id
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
            {!available.length && (
              <p className="text-sm text-content-muted">
                Every expense category already has a budget 🎉
              </p>
            )}
          </div>
        </div>
      )}

      <div>
        <label className="section-label block mb-1.5">Monthly budget</label>
        <AmountInput value={amount} onChange={setAmount} autoFocus={isDesktop && isEdit} />
      </div>

      <button
        type="submit"
        className="btn-primary w-full"
        disabled={upsertMutation.isPending || !categoryId || pesosToCentavos(amount) <= 0}
      >
        {isEdit ? 'Save budget' : 'Add budget'}
      </button>
    </form>
  );
}
