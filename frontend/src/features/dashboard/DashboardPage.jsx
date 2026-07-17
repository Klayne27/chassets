import { Link } from 'react-router-dom';
import { Plus, Target, CalendarDays, Repeat, HandCoins, Wallet, PieChart } from 'lucide-react';
import Money from '../../components/ui/Money.jsx';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import IconByName from '../../components/ui/IconByName.jsx';
import { useAccounts } from '../../hooks/queries/useAccounts.js';
import { useMe } from '../../hooks/queries/useMe.js';
import { colorHex } from '../../lib/constants.js';

const QUICK_LINKS = [
  { to: '/budgets', label: 'Budgets', icon: Target, tint: 'bg-accent-2/40' },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, tint: 'bg-accent/20' },
  { to: '/recurring', label: 'Recurring', icon: Repeat, tint: 'bg-success/20' },
  { to: '/loans', label: 'Loans', icon: HandCoins, tint: 'bg-danger/15' },
];

export default function DashboardPage() {
  const { data: accounts, isLoading } = useAccounts();
  const { data: me } = useMe();

  const spendable = (accounts || [])
    .filter((a) => a.type !== 'credit')
    .reduce((sum, a) => sum + a.balance, 0);
  const owed = (accounts || [])
    .filter((a) => a.type === 'credit')
    .reduce((sum, a) => sum + a.balance, 0);

  return (
    <div className="space-y-5">
      <div>
        <p className="font-hand text-3xl">Hi {me?.name?.trim() || 'love'}!</p>
        <p className="text-sm text-content-muted">Here's where your money is today.</p>
      </div>

      {isLoading ? (
        <SkeletonList count={2} height="h-24" />
      ) : (
        <>
          <div className="card-base p-5">
            <p className="section-label">Total balance</p>
            <Money centavos={spendable} className="text-4xl font-bold" />
            {owed > 0 && (
              <p className="mt-1 text-sm text-content-muted">
                minus <Money centavos={owed} className="font-bold text-danger" /> owed on credit
              </p>
            )}
          </div>

          {accounts?.length ? (
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 lg:mx-0 lg:px-0 lg:grid lg:grid-cols-4 lg:overflow-visible">
              {accounts.map((account) => (
                <Link
                  key={account._id}
                  to="/accounts"
                  className="card-base p-4 min-w-[9.5rem] hover:-translate-y-0.5 hover:shadow-lift transition-all duration-150 ease-out-soft"
                >
                  <div
                    className="w-9 h-9 rounded-lg border-2 border-line grid place-items-center mb-2"
                    style={{ background: colorHex(account.color) }}
                  >
                    <IconByName name={account.icon} className="w-5 h-5 text-ink" />
                  </div>
                  <p className="text-xs font-bold text-content-muted truncate">{account.name}</p>
                  <Money
                    centavos={account.balance}
                    className={`font-bold ${account.type === 'credit' ? 'text-danger' : ''}`}
                  />
                </Link>
              ))}
            </div>
          ) : (
            <div className="card-base p-5 flex items-center justify-between gap-3">
              <div>
                <p className="font-display font-bold">Set up your accounts</p>
                <p className="font-hand text-lg text-content-muted">cash, bank, cards…</p>
              </div>
              <Link to="/accounts" className="btn-primary px-4 py-2 text-sm shrink-0">
                <Plus className="w-4 h-4" /> <Wallet className="w-4 h-4" />
              </Link>
            </div>
          )}
        </>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {QUICK_LINKS.map(({ to, label, icon: Icon, tint }) => (
          <Link
            key={to}
            to={to}
            className="card-base p-4 flex items-center gap-3 hover:-translate-y-0.5 hover:shadow-lift transition-all duration-150 ease-out-soft"
          >
            <div className={`w-10 h-10 rounded-xl border-2 border-line grid place-items-center ${tint}`}>
              <Icon className="w-5 h-5" />
            </div>
            <span className="font-bold text-sm">{label}</span>
          </Link>
        ))}
      </div>

      <div className="card-base p-5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-accent-2/40 border-2 border-line grid place-items-center shrink-0">
          <PieChart className="w-6 h-6" />
        </div>
        <div>
          <p className="font-display font-bold">Spending charts are on the way</p>
          <p className="text-sm text-content-muted">
            Budgets vs actual, category breakdowns and trends arrive with transactions.
          </p>
        </div>
      </div>
    </div>
  );
}
