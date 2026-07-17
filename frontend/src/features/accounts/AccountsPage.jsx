import { useState } from 'react';
import { Plus, Archive, Pencil, Wallet } from 'lucide-react';
import ResponsiveFormShell from '../../components/ui/ResponsiveFormShell.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import IconByName from '../../components/ui/IconByName.jsx';
import Money from '../../components/ui/Money.jsx';
import AccountForm from './AccountForm.jsx';
import { useAccounts, useArchiveAccount } from '../../hooks/queries/useAccounts.js';
import { colorHex } from '../../lib/constants.js';

function AccountCard({ account, onEdit, onArchive }) {
  const isCredit = account.type === 'credit';
  const available = isCredit && account.creditLimit != null
    ? account.creditLimit - account.balance
    : null;

  return (
    <div className="card-base p-4 flex items-center gap-3">
      <div
        className="w-12 h-12 rounded-xl border-2 border-line grid place-items-center shrink-0"
        style={{ background: colorHex(account.color) }}
      >
        <IconByName name={account.icon} className="w-6 h-6 text-ink" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="font-display font-bold truncate">{account.name}</p>
          <span className="badge">{account.type}</span>
        </div>
        <Money
          centavos={account.balance}
          className={`text-lg font-bold ${isCredit ? 'text-danger' : ''}`}
        />
        {available != null && (
          <p className="text-xs text-content-muted">
            <Money centavos={available} className="font-bold" /> left of{' '}
            <Money centavos={account.creditLimit} />
          </p>
        )}
      </div>
      <div className="flex shrink-0">
        <button
          className="icon-btn"
          onClick={onEdit}
          aria-label="Edit account"
          data-tooltip-id="app-tip"
          data-tooltip-content="Edit"
        >
          <Pencil className="w-4 h-4" />
        </button>
        <button
          className="icon-btn-danger"
          onClick={onArchive}
          aria-label="Archive account"
          data-tooltip-id="app-tip"
          data-tooltip-content="Archive"
        >
          <Archive className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function AccountsPage() {
  const { data: accounts, isLoading } = useAccounts();
  const archiveMutation = useArchiveAccount();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [archiving, setArchiving] = useState(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (account) => {
    setEditing(account);
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display font-bold text-2xl">Accounts</h1>
        <button className="btn-primary px-4 py-2 text-sm" onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      {isLoading ? (
        <SkeletonList count={3} />
      ) : !accounts?.length ? (
        <EmptyState
          icon={<Wallet className="w-7 h-7 text-ink dark:text-content" />}
          title="No accounts yet"
          caption="add your cash, bank & cards ✨"
          action={
            <button className="btn-primary mt-1" onClick={openCreate}>
              <Plus className="w-4 h-4" /> Add your first account
            </button>
          }
        />
      ) : (
        <div className="space-y-3 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {accounts.map((account) => (
            <AccountCard
              key={account._id}
              account={account}
              onEdit={() => openEdit(account)}
              onArchive={() => setArchiving(account)}
            />
          ))}
        </div>
      )}

      <ResponsiveFormShell
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit account' : 'New account'}
      >
        <AccountForm key={editing?._id || 'new'} account={editing} onDone={() => setFormOpen(false)} />
      </ResponsiveFormShell>

      <ConfirmDialog
        open={Boolean(archiving)}
        title={`Archive ${archiving?.name}?`}
        message="It disappears from lists but its history stays. You can't undo this from the app yet."
        confirmLabel="Archive"
        onCancel={() => setArchiving(null)}
        onConfirm={() => {
          archiveMutation.mutate(archiving._id);
          setArchiving(null);
        }}
      />
    </div>
  );
}
