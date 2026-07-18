import ResponsiveFormShell from '../../components/ui/ResponsiveFormShell.jsx';
import TransactionForm from './TransactionForm.jsx';
import { useUiStore } from '../../stores/uiStore.js';

// Global host so the FAB (and any page) can open the add/edit transaction
// sheet from anywhere via uiStore.openSheet('transaction', { transaction }).
export default function TransactionSheetHost() {
  const sheet = useUiStore((s) => s.sheet);
  const closeSheet = useUiStore((s) => s.closeSheet);
  const open = sheet?.name === 'transaction';
  const transaction = sheet?.payload?.transaction || null;
  const defaultDate = sheet?.payload?.defaultDate || null;

  return (
    <ResponsiveFormShell
      open={open}
      onClose={closeSheet}
      title={transaction ? 'Edit transaction' : 'New transaction'}
    >
      {open && (
        <TransactionForm
          key={transaction?._id || defaultDate || 'new'}
          transaction={transaction}
          defaultDate={defaultDate}
          onDone={closeSheet}
        />
      )}
    </ResponsiveFormShell>
  );
}
