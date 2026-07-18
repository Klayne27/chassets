import { SlidersHorizontal, X } from 'lucide-react';
import { useState } from 'react';
import SegControl from './SegControl.jsx';
import Select from './Select.jsx';
import DatePicker from './DatePicker.jsx';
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
          <DatePicker
            value={filter.customFrom || ''}
            onChange={(v) => filter.setCustomRange(v, filter.customTo)}
            placeholder="From"
          />
          <DatePicker
            value={filter.customTo || ''}
            onChange={(v) => filter.setCustomRange(filter.customFrom, v)}
            placeholder="To"
          />
        </div>
      )}

      {showDimensions && expanded && (
        <div className="card-base p-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
          <Select
            value={filter.type}
            onChange={(v) => filter.setDimension('type', v)}
            ariaLabel="Filter by type"
            options={[
              { value: '', label: 'All types' },
              { value: 'expense', label: 'Expenses' },
              { value: 'income', label: 'Income' },
              { value: 'transfer', label: 'Transfers' },
            ]}
          />
          <Select
            value={filter.categoryId}
            onChange={(v) => filter.setDimension('categoryId', v)}
            ariaLabel="Filter by category"
            options={[
              { value: '', label: 'All categories' },
              ...(categories || []).map((c) => ({ value: c._id, label: c.name })),
            ]}
          />
          <Select
            value={filter.accountId}
            onChange={(v) => filter.setDimension('accountId', v)}
            ariaLabel="Filter by account"
            options={[
              { value: '', label: 'All accounts' },
              ...(accounts || []).map((a) => ({ value: a._id, label: a.name })),
            ]}
          />
          <Select
            value={filter.tagId}
            onChange={(v) => filter.setDimension('tagId', v)}
            ariaLabel="Filter by tag"
            options={[
              { value: '', label: 'All tags' },
              ...(tags || []).map((t) => ({ value: t._id, label: t.name })),
            ]}
          />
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
