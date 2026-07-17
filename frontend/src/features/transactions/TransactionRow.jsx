import { ArrowLeftRight, Paperclip } from 'lucide-react';
import IconByName from '../../components/ui/IconByName.jsx';
import { formatCentavos } from '../../lib/currency.js';
import { colorHex } from '../../lib/constants.js';

export default function TransactionRow({ tx, categoryMap, accountMap, tagMap, onClick }) {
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
