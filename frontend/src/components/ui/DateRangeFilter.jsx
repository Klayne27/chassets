import { SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import SegControl from './SegControl.jsx';
import { useFilterStore } from '../../stores/filterStore.js';
import { useCategories } from '../../hooks/queries/useCategories.js';
import { useAccounts } from '../../hooks/queries/useAccounts.js';
import { useTags } from '../../hooks/queries/useTags.js';
import { inputDate } from '../../lib/dates.js';

const PRESETS = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'custom', label: 'Custom' },
];

// Shared filter bar (dates + category/account/type) driven by filterStore —
// the same active filters follow her between pages.
export default function DateRangeFilter({ showDimensions = true }) {
  const filter = useFilterStore();
  const { data: categories } = useCategories();
  const { data: accounts } = useAccounts();
  const { data: tags } = useTags();
  const [expanded, setExpanded] = useState(false);
  const hasDimension = filter.categoryId || filter.accountId || filter.tagId || filter.type;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <SegControl
          className="flex-1"
          options={PRESETS}
          value={filter.preset}
          onChange={(preset) =>
            preset === 'custom'
              ? filter.setCustomRange(
                  filter.customFrom || inputDate(),
                  filter.customTo || inputDate()
                )
              : filter.setPreset(preset)
          }
        />
        {showDimensions && (
          <button
            className={`icon-btn border-2 border-line shadow-soft bg-surface-2 ${
              hasDimension ? '!bg-accent-2 !text-ink' : ''
            }`}
            onClick={() => setExpanded((v) => !v)}
            aria-label="More filters"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>
        )}
      </div>

      {filter.preset === 'custom' && (
        <div className="grid grid-cols-2 gap-3">
          <input
            type="date"
            className="input-field"
            value={filter.customFrom || ''}
            onChange={(e) => filter.setCustomRange(e.target.value, filter.customTo)}
          />
          <input
            type="date"
            className="input-field"
            value={filter.customTo || ''}
            onChange={(e) => filter.setCustomRange(filter.customFrom, e.target.value)}
          />
        </div>
      )}

      {showDimensions && expanded && (
        <div className="card-base p-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          <select
            className="input-field !py-2 text-sm"
            value={filter.type}
            onChange={(e) => filter.setDimension('type', e.target.value)}
          >
            <option value="">All types</option>
            <option value="expense">Expenses</option>
            <option value="income">Income</option>
            <option value="transfer">Transfers</option>
          </select>
          <select
            className="input-field !py-2 text-sm"
            value={filter.categoryId}
            onChange={(e) => filter.setDimension('categoryId', e.target.value)}
          >
            <option value="">All categories</option>
            {(categories || []).map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className="input-field !py-2 text-sm"
            value={filter.accountId}
            onChange={(e) => filter.setDimension('accountId', e.target.value)}
          >
            <option value="">All accounts</option>
            {(accounts || []).map((a) => (
              <option key={a._id} value={a._id}>
                {a.name}
              </option>
            ))}
          </select>
          <select
            className="input-field !py-2 text-sm"
            value={filter.tagId}
            onChange={(e) => filter.setDimension('tagId', e.target.value)}
          >
            <option value="">All tags</option>
            {(tags || []).map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </select>
          {hasDimension && (
            <button className="btn-secondary !py-2 text-sm" onClick={filter.reset}>
              <X className="w-4 h-4" /> Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}
