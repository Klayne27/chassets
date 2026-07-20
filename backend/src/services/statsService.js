import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import Account from '../models/Account.js';
import Category from '../models/Category.js';
import Budget from '../models/Budget.js';
import { APP_TZ, dayjs, manilaNow } from '../utils/dates.js';

// $match doesn't cast strings the way .find() does — force a real ObjectId.
const uid = (userId) => new mongoose.Types.ObjectId(String(userId));

// 'YYYY-MM' → Manila month window (defaults to the current month).
export function monthWindow(month) {
  const base = /^\d{4}-\d{2}$/.test(month || '')
    ? dayjs.tz(`${month}-01`, APP_TZ)
    : manilaNow();
  return {
    from: base.tz(APP_TZ).startOf('month').toDate(),
    to: base.tz(APP_TZ).endOf('month').toDate(),
    label: base.format('YYYY-MM'),
  };
}

export function parseRange(query) {
  const fallback = monthWindow();
  const from = query.from ? new Date(query.from) : fallback.from;
  const to = query.to ? new Date(query.to) : fallback.to;
  return { from, to };
}

const dateMatch = (userId, from, to) => ({
  userId: uid(userId),
  date: { $gte: from, $lte: to },
});

// { income, expense, net } for a range — transfers excluded by nature.
export async function summary(userId, from, to) {
  const rows = await Transaction.aggregate([
    { $match: { ...dateMatch(userId, from, to), type: { $in: ['expense', 'income'] } } },
    { $group: { _id: '$type', total: { $sum: '$amount' } } },
  ]);
  const get = (t) => rows.find((r) => r._id === t)?.total || 0;
  const income = get('income');
  const expense = get('expense');
  return { income, expense, net: income - expense };
}

// [{ categoryId, name, color, icon, total }] sorted by total desc.
export async function byCategory(userId, from, to, type = 'expense') {
  return Transaction.aggregate([
    { $match: { ...dateMatch(userId, from, to), type } },
    { $group: { _id: '$categoryId', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $lookup: { from: 'categories', localField: '_id', foreignField: '_id', as: 'category' } },
    { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        categoryId: '$_id',
        total: 1,
        count: 1,
        name: { $ifNull: ['$category.name', 'Uncategorized'] },
        color: { $ifNull: ['$category.color', 'pastel-pink'] },
        icon: { $ifNull: ['$category.icon', 'sparkles'] },
      },
    },
    { $sort: { total: -1 } },
  ]);
}

// Spend per tag (expenses) — [{ tagId, name, total }] desc.
export async function byTag(userId, from, to) {
  return Transaction.aggregate([
    { $match: { ...dateMatch(userId, from, to), type: 'expense', 'tagIds.0': { $exists: true } } },
    { $unwind: '$tagIds' },
    { $group: { _id: '$tagIds', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    { $lookup: { from: 'tags', localField: '_id', foreignField: '_id', as: 'tag' } },
    { $unwind: { path: '$tag', preserveNullAndEmptyArrays: true } },
    {
      $project: {
        _id: 0,
        tagId: '$_id',
        total: 1,
        count: 1,
        name: { $ifNull: ['$tag.name', '(deleted)'] },
      },
    },
    { $sort: { total: -1 } },
  ]);
}

// Budgets joined with month-to-date spend for the given month.
export async function budgetsWithSpent(userId, month) {
  const { from, to, label } = monthWindow(month);
  const [budgets, spentRows, categories] = await Promise.all([
    Budget.find({ userId }).lean(),
    byCategory(userId, from, to, 'expense'),
    Category.find({ userId }).select('name color icon sortOrder').lean(),
  ]);
  const categoryMap = Object.fromEntries(categories.map((c) => [String(c._id), c]));
  const spentMap = Object.fromEntries(spentRows.map((r) => [String(r.categoryId), r.total]));
  const items = budgets
    .map((b) => {
      const category = categoryMap[String(b.categoryId)];
      return {
        _id: b._id,
        categoryId: b.categoryId,
        amount: b.amount,
        spent: spentMap[String(b.categoryId)] || 0,
        name: category?.name || 'Deleted category',
        color: category?.color || 'pastel-pink',
        icon: category?.icon || 'sparkles',
        sortOrder: category?.sortOrder ?? 999,
      };
    })
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  return { month: label, items };
}

// Effect of a transaction on one account's balance (mirrors transactionService).
const accountEffect = (accountType, direction, amount) =>
  accountType === 'credit' ? -direction * amount : direction * amount;

// Net-worth effect across all accounts: transfers cancel out; for credit,
// growing debt lowers net worth — which is exactly -amount for an expense,
// +amount for income, regardless of account type.
const netEffect = (tx) =>
  tx.type === 'income' ? tx.amount : tx.type === 'expense' ? -tx.amount : 0;

// Daily running balance. All accounts (incl. archived) → net worth;
// accountId → that account's own balance line.
export async function balanceHistory(userId, from, to, accountId = null) {
  const accounts = await Account.find({ userId }).select('type startingBalance').lean();
  const accountType = Object.fromEntries(accounts.map((a) => [String(a._id), a.type]));

  const filter = accountId
    ? { userId, $or: [{ accountId }, { toAccountId: accountId }] }
    : { userId };
  const txs = await Transaction.find(filter)
    .select('type amount accountId toAccountId date')
    .sort({ date: 1 })
    .lean();

  const effect = (tx) => {
    if (!accountId) return netEffect(tx);
    let delta = 0;
    const type = accountType[String(accountId)];
    if (String(tx.accountId) === String(accountId)) {
      delta += accountEffect(type, tx.type === 'income' ? 1 : -1, tx.amount);
    }
    if (tx.type === 'transfer' && String(tx.toAccountId) === String(accountId)) {
      delta += accountEffect(type, 1, tx.amount);
    }
    return delta;
  };

  let opening = accountId
    ? accounts.find((a) => String(a._id) === String(accountId))?.startingBalance || 0
    : accounts.reduce(
        (sum, a) => sum + (a.type === 'credit' ? -a.startingBalance : a.startingBalance),
        0
      );

  const deltasByDay = new Map();
  for (const tx of txs) {
    if (tx.date < from) {
      opening += effect(tx);
    } else if (tx.date <= to) {
      const key = dayjs(tx.date).tz(APP_TZ).format('YYYY-MM-DD');
      deltasByDay.set(key, (deltasByDay.get(key) || 0) + effect(tx));
    }
  }

  // One point per Manila day, carried forward; never chart the future.
  const points = [];
  let running = opening;
  let cursor = dayjs(from).tz(APP_TZ).startOf('day');
  const today = manilaNow().endOf('day');
  const stop = dayjs(to).tz(APP_TZ).isBefore(today) ? dayjs(to).tz(APP_TZ) : today;
  let guard = 0;
  while (cursor.isBefore(stop) && guard < 400) {
    const key = cursor.format('YYYY-MM-DD');
    running += deltasByDay.get(key) || 0;
    points.push({ date: key, balance: running });
    cursor = cursor.add(1, 'day');
    guard += 1;
  }
  return points;
}

// Trailing Manila periods: [{ period, income, expense }]. Weekly periods are
// keyed by their Sunday start ('YYYY-MM-DD'), monthly 'YYYY-MM', yearly 'YYYY'.
const GRANULARITIES = {
  weekly: { unit: 'week', count: 8, fmt: 'YYYY-MM-DD' },
  monthly: { unit: 'month', count: 6, fmt: 'YYYY-MM' },
  yearly: { unit: 'year', count: 5, fmt: 'YYYY' },
};

export async function incomeVsExpense(userId, granularity = 'monthly', count) {
  const g = GRANULARITIES[granularity] || GRANULARITIES.monthly;
  const n = Math.min(Math.max(count || g.count, 1), 24);
  const start = manilaNow().startOf(g.unit).subtract(n - 1, g.unit);
  // Group by Manila day, then bucket into periods here — $dateToString has no
  // week format, and days-with-activity stays a small result set.
  const rows = await Transaction.aggregate([
    {
      $match: {
        userId: uid(userId),
        date: { $gte: start.toDate() },
        type: { $in: ['expense', 'income'] },
      },
    },
    {
      $group: {
        _id: {
          day: { $dateToString: { format: '%Y-%m-%d', date: '$date', timezone: APP_TZ } },
          type: '$type',
        },
        total: { $sum: '$amount' },
      },
    },
  ]);
  const buckets = new Map();
  for (const r of rows) {
    const key = dayjs.tz(r._id.day, APP_TZ).startOf(g.unit).format(g.fmt);
    const entry = buckets.get(key) || { income: 0, expense: 0 };
    entry[r._id.type] += r.total;
    buckets.set(key, entry);
  }
  const result = [];
  for (let i = 0; i < n; i += 1) {
    const period = start.add(i, g.unit).format(g.fmt);
    const totals = buckets.get(period) || { income: 0, expense: 0 };
    result.push({ period, income: totals.income, expense: totals.expense });
  }
  return result;
}

// Per-day expense/income/count for a date range.
// [{ day:'2026-07-01', expense, income, count }] — only days with activity.
export async function byDayRange(userId, from, to) {
  const rows = await Transaction.aggregate([
    { $match: { ...dateMatch(userId, from, to) } },
    {
      $group: {
        _id: {
          day: { $dateToString: { format: '%Y-%m-%d', date: '$date', timezone: APP_TZ } },
          type: '$type',
        },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
  ]);
  const byDay = new Map();
  for (const r of rows) {
    const day = r._id.day;
    const entry = byDay.get(day) || { day, expense: 0, income: 0, count: 0 };
    if (r._id.type === 'expense') entry.expense += r.total;
    if (r._id.type === 'income') entry.income += r.total;
    entry.count += r.count; // transfers count toward activity but not in/out totals
    byDay.set(day, entry);
  }
  return [...byDay.values()].sort((a, b) => a.day.localeCompare(b.day));
}

// The month's calendar grid rides on the same per-day aggregation.
export async function calendar(userId, month) {
  const { from, to, label } = monthWindow(month);
  return { month: label, days: await byDayRange(userId, from, to) };
}

// Recap of a month: totals, top categories, deltas vs the month before it.
export async function monthlySummary(userId, month) {
  const { from, to, label } = monthWindow(month);
  const prev = monthWindow(dayjs(from).tz(APP_TZ).subtract(1, 'month').format('YYYY-MM'));
  const [current, previous, topCategories] = await Promise.all([
    summary(userId, from, to),
    summary(userId, prev.from, prev.to),
    byCategory(userId, from, to, 'expense'),
  ]);
  return {
    month: label,
    ...current,
    prevIncome: previous.income,
    prevExpense: previous.expense,
    topCategories: topCategories.slice(0, 3),
  };
}
