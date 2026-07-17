import { useMemo } from 'react';
import { Plus, ArrowLeftRight, ReceiptText, Paperclip } from 'lucide-react';
import DateRangeFilter from '../../components/ui/DateRangeFilter.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import IconByName from '../../components/ui/IconByName.jsx';
import { useTransactions } from '../../hooks/queries/useTransactions.js';
import { useCategories } from '../../hooks/queries/useCategories.js';
import { useAccounts } from '../../hooks/queries/useAccounts.js';
import { useTags } from '../../hooks/queries/useTags.js';
import { useFilterStore, filterParams } from '../../stores/filterStore.js';
import { useUiStore } from '../../stores/uiStore.js';
import { formatCentavos } from '../../lib/currency.js';
import { dayKey, dayLabel } from '../../lib/dates.js';
import { colorHex } from '../../lib/constants.js';

function TransactionRow({ tx, categoryMap, accountMap, tagMap, onClick }) {
  const category = categoryMap[tx.categoryId];
  const isTransfer = tx.type === 'transfer';
  const amountText =
    tx.type === 'income'
      ? `+${formatCentavos(tx.amount)}`
      : tx.type === 'expense'
        ? `−${formatCentavos(tx.amount)}`
        : formatCentavos(tx.amount);

  return (
    <button
      onClick={onClick}
      disabled={tx.optimistic}
      className={`w-full card-base p-3 flex items-center gap-3 text-left transition-all duration-150 ease-out-soft hover:-translate-y-0.5 hover:shadow-lift ${
        tx.optimistic ? 'opacity-60' : ''
      }`}
    >
      <div
        className="w-10 h-10 rounded-xl border-2 border-line grid place-items-center shrink-0"
        style={{ background: isTransfer ? 'rgb(var(--surface))' : colorHex(category?.color) }}
      >
        {isTransfer ? (
          <ArrowLeftRight className="w-5 h-5" />
        ) : (
          <IconByName name={category?.icon} className="w-5 h-5 text-ink" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-bold text-sm truncate">
          {isTransfer
            ? `${accountMap[tx.accountId]?.name || '?'} → ${accountMap[tx.toAccountId]?.name || '?'}`
            : category?.name || 'Uncategorized'}
          {tx.receipt && <Paperclip className="inline w-3.5 h-3.5 ml-1 text-content-faint" />}
        </p>
        <p className="text-xs text-content-muted truncate">
          {!isTransfer && (accountMap[tx.accountId]?.name || '')}
          {tx.note && ` · ${tx.note}`}
        </p>
        {tx.tagIds?.length > 0 && (
          <div className="flex gap-1 mt-1">
            {tx.tagIds.slice(0, 3).map((id) =>
              tagMap[id] ? (
                <span key={id} className="badge !text-[9px]">
                  {tagMap[id].name}
                </span>
              ) : null
            )}
          </div>
        )}
      </div>
      <span
        className={`font-display font-bold shrink-0 ${
          tx.type === 'income' ? 'text-success' : tx.type === 'transfer' ? 'text-content-muted' : ''
        }`}
      >
        {amountText}
      </span>
    </button>
  );
}

export default function TransactionsPage() {
  const filter = useFilterStore();
  const params = useMemo(() => filterParams(filter), [filter]);
  const { data, isLoading, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useTransactions(params);
  const { data: categories } = useCategories();
  const { data: accounts } = useAccounts();
  const { data: tags } = useTags();
  const openSheet = useUiStore((s) => s.openSheet);

  const byId = (list) => Object.fromEntries((list || []).map((x) => [x._id, x]));
  const categoryMap = useMemo(() => byId(categories), [categories]);
  const accountMap = useMemo(() => byId(accounts), [accounts]);
  const tagMap = useMemo(() => byId(tags), [tags]);

  const items = data?.pages.flatMap((p) => p.items) || [];
  const groups = useMemo(() => {
    const map = new Map();
    for (const tx of items) {
      const key = dayKey(tx.date);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(tx);
    }
    return [...map.entries()];
  }, [items]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-2xl">Transactions</h1>
        <button
          className="btn-primary px-4 py-2 text-sm"
          onClick={() => openSheet('transaction')}
        >
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      <DateRangeFilter />

      {isLoading ? (
        <SkeletonList count={5} height="h-16" />
      ) : !items.length ? (
        <EmptyState
          icon={<ReceiptText className="w-7 h-7 text-ink dark:text-content" />}
          title="Nothing here yet"
          caption="tap + to log your first one ✨"
        />
      ) : (
        <div className="space-y-4">
          {groups.map(([key, txs]) => (
            <div key={key}>
              <p className="section-label mb-2">{dayLabel(txs[0].date)}</p>
              <div className="space-y-2">
                {txs.map((tx) => (
                  <TransactionRow
                    key={tx._id}
                    tx={tx}
                    categoryMap={categoryMap}
                    accountMap={accountMap}
                    tagMap={tagMap}
                    onClick={() => openSheet('transaction', { transaction: tx })}
                  />
                ))}
              </div>
            </div>
          ))}
          {hasNextPage && (
            <button
              className="btn-secondary w-full"
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
            >
              {isFetchingNextPage ? 'Loading…' : 'Load more'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
