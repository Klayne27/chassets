import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import dayjs from 'dayjs';
import { Plus, Target, CalendarDays, Repeat, HandCoins, Wallet, ChevronRight } from 'lucide-react';
import Money from '../../components/ui/Money.jsx';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import IconByName from '../../components/ui/IconByName.jsx';
import TransactionRow from '../transactions/TransactionRow.jsx';
import MonthlyRecapCard from './MonthlyRecapCard.jsx';
import BudgetProgressBar from '../budgets/BudgetProgressBar.jsx';
import CategoryDonut from '../../components/charts/CategoryDonut.jsx';
import BalanceLine from '../../components/charts/BalanceLine.jsx';
import IncomeExpenseBars from '../../components/charts/IncomeExpenseBars.jsx';
import SegControl from '../../components/ui/SegControl.jsx';
import { useAccounts } from '../../hooks/queries/useAccounts.js';
import { useMe } from '../../hooks/queries/useMe.js';
import { useBudgets } from '../../hooks/queries/useBudgets.js';
import { useCategories } from '../../hooks/queries/useCategories.js';
import { useTags } from '../../hooks/queries/useTags.js';
import { useTransactions } from '../../hooks/queries/useTransactions.js';
import {
  useMonthlySummary,
  useByCategory,
  useBalanceHistory,
  useIncomeVsExpense,
} from '../../hooks/queries/useStats.js';
import { useUiStore } from '../../stores/uiStore.js';
import { formatCentavos } from '../../lib/currency.js';
import { colorHex } from '../../lib/constants.js';

const QUICK_LINKS = [
  { to: '/budgets', label: 'Budgets', icon: Target, tint: 'bg-accent-2/40' },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays, tint: 'bg-accent/20' },
  { to: '/recurring', label: 'Recurring', icon: Repeat, tint: 'bg-success/20' },
  { to: '/loans', label: 'Loans', icon: HandCoins, tint: 'bg-danger/15' },
];

// Month-to-date window so the dashboard's headline numbers match the recap.
const monthRange = () => ({
  from: dayjs().startOf('month').toISOString(),
  to: dayjs().endOf('month').toISOString(),
});

function SectionHeader({ title, to }) {
  return (
    <div className="flex items-center justify-between mb-2">
      <p className="section-label">{title}</p>
      {to && (
        <Link to={to} className="text-xs font-bold text-content-muted inline-flex items-center hover:text-content">
          See all <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

export default function DashboardPage() {
  const openSheet = useUiStore((s) => s.openSheet);
  const range = useMemo(monthRange, []);

  const { data: accounts, isLoading: loadingAccounts } = useAccounts();
  const { data: me } = useMe();
  const { data: recap } = useMonthlySummary();
  const { data: budgetData } = useBudgets();
  const { data: categorySpend } = useByCategory(range);
  const { data: balanceHistory } = useBalanceHistory(range);
  const [flowGranularity, setFlowGranularity] = useState('monthly');
  const { data: incomeExpense } = useIncomeVsExpense(flowGranularity);
  const { data: categories } = useCategories();
  const { data: tags } = useTags();
  const { data: recentData } = useTransactions({});

  const byId = (list) => Object.fromEntries((list || []).map((x) => [x._id, x]));
  const categoryMap = useMemo(() => byId(categories), [categories]);
  const accountMap = useMemo(() => byId(accounts), [accounts]);
  const tagMap = useMemo(() => byId(tags), [tags]);

  const spendable = (accounts || [])
    .filter((a) => a.type !== 'credit')
    .reduce((sum, a) => sum + a.balance, 0);
  const owed = (accounts || [])
    .filter((a) => a.type === 'credit')
    .reduce((sum, a) => sum + a.balance, 0);

  const budgetItems = budgetData?.items || [];
  const budgetTotals = budgetItems.reduce(
    (acc, b) => ({ budget: acc.budget + b.amount, spent: acc.spent + b.spent }),
    { budget: 0, spent: 0 }
  );
  const overBudget = budgetItems
    .filter((b) => b.spent > b.amount)
    .sort((a, b) => b.spent - b.amount - (a.spent - a.amount));

  const recent = (recentData?.pages?.[0]?.items || []).slice(0, 5);
  const hasAccounts = accounts?.length > 0;

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <p className="font-hand text-3xl">Hi {me?.name?.trim() || 'love'}!</p>
          <p className="text-sm text-content-muted">Here's your money today.</p>
        </div>
        <button className="btn-primary px-4 py-2 text-sm lg:hidden" onClick={() => openSheet('transaction')}>
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>

      {loadingAccounts ? (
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

          {hasAccounts ? (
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

      <div className="grid gap-5 lg:grid-cols-2">
        <MonthlyRecapCard recap={recap} />

        {/* Budget snapshot */}
        <div className="card-base p-5">
          <SectionHeader title="Budgets this month" to="/budgets" />
          {budgetItems.length ? (
            <>
              <div className="flex items-baseline justify-between mb-1.5 text-sm">
                <span className="font-bold">{formatCentavos(budgetTotals.spent)}</span>
                <span className="text-content-muted">of {formatCentavos(budgetTotals.budget)}</span>
              </div>
              <BudgetProgressBar spent={budgetTotals.spent} budget={budgetTotals.budget} />
              {overBudget.length > 0 ? (
                <ul className="mt-3 space-y-1">
                  {overBudget.slice(0, 3).map((b) => (
                    <li key={b._id} className="flex items-center gap-2 text-xs">
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-line shrink-0"
                        style={{ background: colorHex(b.color) }}
                      />
                      <span className="font-bold flex-1 truncate">{b.name}</span>
                      <span className="text-danger font-bold">
                        {formatCentavos(b.spent - b.amount)} over
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-xs text-content-muted">All budgets on track 🎉</p>
              )}
            </>
          ) : (
            <Link to="/budgets" className="text-sm text-content-muted hover:text-content">
              Set monthly caps to track spending →
            </Link>
          )}
        </div>
      </div>

      {/* Charts */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="card-base p-5">
          <SectionHeader title="Where it went" to="/transactions" />
          <CategoryDonut rows={categorySpend || []} categories={categories || []} />
        </div>
        <div className="card-base p-5">
          <p className="section-label mb-2">Net worth trend</p>
          <BalanceLine data={balanceHistory || []} />
        </div>
      </div>

      <div className="card-base p-5">
        <div className="flex items-center justify-between gap-2 flex-wrap mb-2">
          <p className="section-label">Income vs expenses</p>
          <SegControl
            options={[
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
              { value: 'yearly', label: 'Yearly' },
            ]}
            className='min-w-[272px]'
            value={flowGranularity}
            onChange={setFlowGranularity}
          />
        </div>
        <IncomeExpenseBars data={incomeExpense || []} granularity={flowGranularity} />
      </div>

      {/* Quick links */}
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

      {/* Recent activity */}
      {recent.length > 0 && (
        <div>
          <SectionHeader title="Recent activity" to="/transactions" />
          <div className="space-y-2">
            {recent.map((tx) => (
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
      )}
    </div>
  );
}
