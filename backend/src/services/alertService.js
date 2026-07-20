import Transaction from '../models/Transaction.js';
import Account from '../models/Account.js';
import Budget from '../models/Budget.js';
import User from '../models/User.js';
import { webpush, webpushConfigured } from '../config/webpush.js';
import { APP_TZ, dayjs, manilaNow, startOfMonthManila, endOfMonthManila } from '../utils/dates.js';

// Send a push to every subscription of ONE user; prune the ones the browser
// has expired (410/404). Silent no-op when VAPID isn't configured.
export async function sendPush(userId, { title, body, url = '/' }) {
  if (!webpushConfigured) return;
  const user = await User.findById(userId).select('pushSubscriptions');
  if (!user?.pushSubscriptions?.length) return;

  const payload = JSON.stringify({ title, body, url });
  const stale = [];
  await Promise.all(
    user.pushSubscriptions.map(async (sub) => {
      try {
        await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, payload);
      } catch (err) {
        if (err.statusCode === 410 || err.statusCode === 404) stale.push(sub.endpoint);
        else console.warn('Push send failed:', err.statusCode || err.message);
      }
    })
  );
  if (stale.length) {
    await User.updateOne(
      { _id: user._id },
      { $pull: { pushSubscriptions: { endpoint: { $in: stale } } } }
    );
  }
}

const prefEnabled = async (userId, key) => {
  const user = await User.findById(userId).select('notificationPrefs');
  return Boolean(user?.notificationPrefs?.[key]);
};

const peso = (centavos) => `₱${(centavos / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`;

// ---- recurring: auto-post + reminder notifications ----
export async function notifyAutoPost(charge) {
  if (!(await prefEnabled(charge.userId, 'autoPostReceipts'))) return;
  const verb = charge.type === 'income' ? 'received' : 'posted';
  await sendPush(charge.userId, {
    title: 'Recurring charge posted',
    body: `${peso(charge.amount)} ${verb} for ${charge.name}`,
    url: '/transactions',
  });
}

export async function notifyReminder(charge) {
  if (!(await prefEnabled(charge.userId, 'billReminders'))) return;
  const due = dayjs(charge.nextDueDate).tz(APP_TZ).format('MMM D');
  await sendPush(charge.userId, {
    title: 'Upcoming bill',
    body: `${charge.name} (${peso(charge.amount)}) is due ${due}`,
    url: '/recurring',
  });
}

// ---- event-driven: after every transaction write ----
export async function runTransactionAlerts(tx) {
  try {
    await checkLowBalance(tx);
    if (tx.type === 'expense' && tx.categoryId) await checkBudget(tx.userId, tx.categoryId);
  } catch (err) {
    console.warn('Alert check failed:', err.message);
  }
}

async function checkLowBalance(tx) {
  const ids = [tx.accountId];
  if (tx.type === 'transfer' && tx.toAccountId) ids.push(tx.toAccountId);
  const enabled = await prefEnabled(tx.userId, 'lowBalance');

  for (const id of ids) {
    const account = await Account.findById(id);
    if (!account || account.type === 'credit' || account.lowBalanceThreshold == null) continue;

    if (account.balance < account.lowBalanceThreshold) {
      // Notify once per crossing (re-arms when the balance recovers below).
      if (!account.lowBalanceNotifiedAt) {
        account.lowBalanceNotifiedAt = new Date();
        await account.save();
        if (enabled) {
          await sendPush(tx.userId, {
            title: 'Low balance',
            body: `${account.name} is down to ${peso(account.balance)}`,
            url: '/accounts',
          });
        }
      }
    } else if (account.lowBalanceNotifiedAt) {
      account.lowBalanceNotifiedAt = null; // re-arm
      await account.save();
    }
  }
}

const sameMonth = (stamp) =>
  stamp && dayjs(stamp).tz(APP_TZ).isSame(manilaNow(), 'month');

async function checkBudget(userId, categoryId) {
  const budget = await Budget.findOne({ categoryId, userId });
  if (!budget) return;

  const from = startOfMonthManila().toDate();
  const to = endOfMonthManila().toDate();
  const [row] = await Transaction.aggregate([
    { $match: { categoryId: budget.categoryId, type: 'expense', date: { $gte: from, $lte: to } } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);
  const spent = row?.total || 0;
  const pct = spent / budget.amount;
  const enabled = await prefEnabled(userId, 'budgetAlerts');

  const category = await import('../models/Category.js').then((m) =>
    m.default.findById(categoryId).select('name')
  );
  const name = category?.name || 'A category';

  // 100% and 80% fire once each per calendar month (independent stamps).
  if (pct >= 1 && !sameMonth(budget.notified100At)) {
    budget.notified100At = new Date();
    await budget.save();
    if (enabled) {
      await sendPush(userId, {
        title: 'Budget reached',
        body: `${name}: you've spent ${peso(spent)} of ${peso(budget.amount)}`,
        url: '/budgets',
      });
    }
  } else if (pct >= 0.8 && pct < 1 && !sameMonth(budget.notified80At)) {
    budget.notified80At = new Date();
    await budget.save();
    if (enabled) {
      await sendPush(userId, {
        title: 'Budget almost gone',
        body: `${name}: ${Math.round(pct * 100)}% of ${peso(budget.amount)} used`,
        url: '/budgets',
      });
    }
  }
}
