import { useState } from 'react';
import AmountInput from '../../components/ui/AmountInput.jsx';
import SegControl from '../../components/ui/SegControl.jsx';
import IconByName from '../../components/ui/IconByName.jsx';
import { ACCOUNT_TYPES, PALETTE, colorHex } from '../../lib/constants.js';
import { pesosToCentavos, centavosToPesos } from '../../lib/currency.js';
import { useCreateAccount, useUpdateAccount } from '../../hooks/queries/useAccounts.js';
import { useIsDesktop } from '../../hooks/useIsDesktop.js';

const ACCOUNT_ICONS = ['wallet', 'piggy-bank', 'banknote', 'credit-card', 'coins'];

export default function AccountForm({ account = null, onDone }) {
  const isEdit = Boolean(account);
  const isDesktop = useIsDesktop();
  const [form, setForm] = useState({
    name: account?.name || '',
    type: account?.type || 'cash',
    balance: centavosToPesos(account?.balance ?? 0),
    creditLimit: centavosToPesos(account?.creditLimit),
    lowBalanceEnabled: account?.lowBalanceThreshold != null,
    lowBalanceThreshold: centavosToPesos(account?.lowBalanceThreshold),
    icon: account?.icon || 'wallet',
    color: account?.color || 'pastel-pink',
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const createMutation = useCreateAccount();
  const updateMutation = useUpdateAccount();
  const pending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = (e) => {
    e.preventDefault();
    const body = {
      name: form.name,
      type: form.type,
      balance: pesosToCentavos(form.balance),
      creditLimit: form.type === 'credit' ? pesosToCentavos(form.creditLimit) : null,
      lowBalanceThreshold: form.lowBalanceEnabled
        ? pesosToCentavos(form.lowBalanceThreshold)
        : null,
      icon: form.icon,
      color: form.color,
    };
    const opts = { onSuccess: onDone };
    if (isEdit) updateMutation.mutate({ id: account._id, ...body }, opts);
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
          placeholder="e.g. GCash, BPI, Wallet"
          required
          autoFocus={isDesktop}
        />
      </div>

      <div>
        <label className="section-label block mb-1.5">Type</label>
        <SegControl options={ACCOUNT_TYPES} value={form.type} onChange={(type) => set({ type })} />
      </div>

      <div>
        <label className="section-label block mb-1.5">
          {form.type === 'credit' ? 'Amount owed' : isEdit ? 'Balance' : 'Starting balance'}
        </label>
        <AmountInput value={form.balance} onChange={(balance) => set({ balance })} />
      </div>

      {form.type === 'credit' && (
        <div>
          <label className="section-label block mb-1.5">Credit limit</label>
          <AmountInput value={form.creditLimit} onChange={(creditLimit) => set({ creditLimit })} />
        </div>
      )}

      {form.type !== 'credit' && (
        <div>
          <label className="flex items-center gap-2 mb-1.5 cursor-pointer">
            <input
              type="checkbox"
              className="w-4 h-4 accent-[rgb(var(--accent))]"
              checked={form.lowBalanceEnabled}
              onChange={(e) => set({ lowBalanceEnabled: e.target.checked })}
            />
            <span className="section-label">Low balance warning</span>
          </label>
          {form.lowBalanceEnabled && (
            <AmountInput
              value={form.lowBalanceThreshold}
              onChange={(lowBalanceThreshold) => set({ lowBalanceThreshold })}
              placeholder="e.g. 500.00"
            />
          )}
        </div>
      )}

      <div>
        <label className="section-label block mb-1.5">Icon</label>
        <div className="flex flex-wrap gap-2">
          {ACCOUNT_ICONS.map((name) => (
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
                form.color === key ? 'scale-110 ring-2 ring-accent ring-offset-2 ring-offset-surface-2' : ''
              }`}
              style={{ background: hex }}
              aria-label={key}
            />
          ))}
        </div>
      </div>

      <button type="submit" className="btn-primary w-full" disabled={pending || !form.name.trim()}>
        {isEdit ? 'Save changes' : 'Add account'}
      </button>
      {isEdit && (
        <p className="text-xs text-content-faint text-center -mt-1">
          Preview: <IconByName name={form.icon} className="inline w-3.5 h-3.5" />{' '}
          <span
            className="inline-block w-3 h-3 rounded-full border border-line align-middle"
            style={{ background: colorHex(form.color) }}
          />
        </p>
      )}
    </form>
  );
}
