// End-to-end smoke test against an in-memory MongoDB: npm run smoke
// Exercises phases 2-3: PIN setup/unlock/lockout/change, accounts, categories, tags.
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let passed = 0;
const check = (name, cond) => {
  if (cond) {
    passed += 1;
    console.log(`  ok  ${name}`);
  } else {
    console.error(`FAIL  ${name}`);
    process.exitCode = 1;
  }
};

const run = async () => {
  const mem = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mem.getUri('budget');

  const { config } = await import('../config/env.js');
  config.mongoUri = process.env.MONGODB_URI;
  const { default: app } = await import('../app.js');
  const { ensureSeeded } = await import('../services/seedService.js');

  await mongoose.connect(config.mongoUri);
  await ensureSeeded();

  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}/api`;
  let token = '';

  const req = async (method, path, body, useToken = true) => {
    const res = await fetch(base + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(useToken && token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    let data = null;
    try {
      data = await res.json();
    } catch {}
    return { status: res.status, data };
  };

  // health + auth guard
  let r = await req('GET', '/health', null, false);
  check('health ok', r.status === 200 && r.data.ok && r.data.db === 'connected');
  r = await req('GET', '/accounts', null, false);
  check('accounts requires auth', r.status === 401);

  // first-run setup
  r = await req('GET', '/auth/status');
  check('status uninitialized', r.status === 200 && r.data.initialized === false);
  r = await req('POST', '/auth/setup', { pin: '12', name: 'Test' });
  check('setup rejects short pin', r.status === 400);
  r = await req('POST', '/auth/setup', { pin: '2468', name: 'Test' });
  check(
    'setup returns token + user',
    r.status === 201 && Boolean(r.data.token) && r.data.user.name === 'Test'
  );
  const userAId = r.data.user._id;

  // unlock + lockout backoff (per profile)
  r = await req('POST', '/auth/unlock', { userId: userAId, pin: '0000' });
  check('wrong pin 401 w/ attemptsLeft', r.status === 401 && r.data.error.attemptsLeft === 4);
  for (let i = 0; i < 4; i += 1) {
    r = await req('POST', '/auth/unlock', { userId: userAId, pin: '0000' });
  }
  check('5th failure locks out', r.status === 429 && r.data.error.retryAfterMs > 0);
  r = await req('POST', '/auth/unlock', { userId: userAId, pin: '2468' });
  check('locked out even with right pin', r.status === 429);

  // reset lockout directly (can't wait 30s in a smoke test)
  const { default: User } = await import('../models/User.js');
  await User.updateOne({ _id: userAId }, { failedAttempts: 0, lockedUntil: null });
  r = await req('POST', '/auth/unlock', { userId: userAId, pin: '2468' });
  check('unlock works after lockout clears', r.status === 200 && Boolean(r.data.token));
  token = r.data.token;

  // change pin
  r = await req('POST', '/auth/change-pin', { currentPin: '9999', newPin: '1111' });
  check('change-pin rejects wrong current', r.status === 401);
  r = await req('POST', '/auth/change-pin', { currentPin: '2468', newPin: '135790' });
  check('change-pin works', r.status === 200);
  r = await req('POST', '/auth/unlock', { userId: userAId, pin: '135790' });
  check('unlock with new 6-digit pin', r.status === 200);
  token = r.data.token;

  // me
  r = await req('GET', '/me');
  check('me returns name', r.status === 200 && r.data.name === 'Test');
  r = await req('PATCH', '/me', { name: 'Mahal' });
  check('me updates name', r.status === 200 && r.data.name === 'Mahal');

  // seeds
  r = await req('GET', '/tags');
  check('4 seeded tags', r.status === 200 && r.data.length === 4);
  r = await req('GET', '/categories');
  check('22 seeded categories', r.status === 200 && r.data.length === 22);

  // accounts CRUD (amounts in centavos)
  r = await req('POST', '/accounts', { name: 'GCash', type: 'debit', balance: 150050 });
  check('account created', r.status === 201 && r.data.balance === 150050);
  const accountId = r.data._id;
  r = await req('POST', '/accounts', {
    name: 'CC',
    type: 'credit',
    balance: 20000,
    creditLimit: 1000000,
  });
  check('credit account keeps limit', r.status === 201 && r.data.creditLimit === 1000000);
  r = await req('PATCH', `/accounts/${accountId}`, { name: 'GCash Main', balance: 99900 });
  check('account updated', r.status === 200 && r.data.name === 'GCash Main' && r.data.balance === 99900);
  r = await req('DELETE', `/accounts/${accountId}`);
  check('account archived (soft)', r.status === 200 && r.data.isArchived === true);
  r = await req('GET', '/accounts');
  check('archived hidden from list', r.status === 200 && r.data.length === 1);

  // ---- multi-profile isolation ----
  r = await req('POST', '/auth/setup', { pin: '1357', name: 'Second' });
  check('second profile created', r.status === 201 && r.data.user.name === 'Second');
  const tokenA = token;
  token = r.data.token; // act as profile B
  r = await req('GET', '/accounts');
  check('other profile sees no accounts', r.status === 200 && r.data.length === 0);
  r = await req('GET', '/categories');
  check('other profile has own 22 categories', r.status === 200 && r.data.length === 22);
  r = await req('GET', '/auth/status');
  check('status lists both profiles', r.status === 200 && r.data.users.length === 2);
  r = await req('GET', '/me');
  check('me follows the token', r.status === 200 && r.data.name === 'Second');
  token = tokenA; // back to profile A for the rest of the suite

  // categories + tags CRUD, case-insensitive uniqueness
  r = await req('POST', '/categories', { name: 'Groceries', kind: 'expense' });
  check('category created', r.status === 201);
  r = await req('POST', '/categories', { name: 'groceries', kind: 'expense' });
  check('duplicate category name blocked', r.status === 409);
  r = await req('POST', '/tags', { name: 'gifts' });
  check('tag created', r.status === 201);
  r = await req('DELETE', `/tags/${r.data._id}`);
  check('tag deleted', r.status === 200);

  // ---- phase 4: transactions & balance math ----
  r = await req('GET', '/categories');
  const foodId = r.data.find((c) => c.name === 'Food')._id;
  const salaryId = r.data.find((c) => c.name === 'Salary')._id;
  r = await req('GET', '/accounts');
  const ccId = r.data.find((a) => a.type === 'credit')._id; // owed 20000, limit 1000000
  r = await req('POST', '/accounts', { name: 'Wallet', type: 'cash', balance: 100000 });
  const walletId = r.data._id;

  // validation
  r = await req('POST', '/transactions', { type: 'expense', amount: 5000, accountId: walletId });
  check('expense requires category', r.status === 400);
  r = await req('POST', '/transactions', {
    type: 'transfer', amount: 5000, accountId: walletId, toAccountId: walletId,
  });
  check('transfer to same account blocked', r.status === 400);
  r = await req('POST', '/transactions', {
    type: 'expense', amount: 0, accountId: walletId, categoryId: foodId,
  });
  check('zero amount blocked', r.status === 400);

  // cash expense / income
  r = await req('POST', '/transactions', {
    type: 'expense', amount: 25000, accountId: walletId, categoryId: foodId, note: 'jollibee',
  });
  check('expense created', r.status === 201);
  const e1 = r.data._id;
  r = await req('POST', '/transactions', {
    type: 'income', amount: 50000, accountId: walletId, categoryId: salaryId,
  });
  const i1 = r.data._id;
  const balanceOf = async (id) =>
    (await req('GET', '/accounts')).data.find((a) => a._id === id)?.balance;
  check('cash: expense − / income +', (await balanceOf(walletId)) === 125000);

  // credit: expense grows owed; transfer in (payment) shrinks it
  r = await req('POST', '/transactions', {
    type: 'expense', amount: 10000, accountId: ccId, categoryId: foodId,
  });
  check('credit expense grows owed', (await balanceOf(ccId)) === 30000);
  r = await req('POST', '/transactions', {
    type: 'transfer', amount: 15000, accountId: walletId, toAccountId: ccId,
  });
  check('transfer: source −15000', (await balanceOf(walletId)) === 110000);
  check('transfer: credit owed −15000', (await balanceOf(ccId)) === 15000);

  // edit reverses old effects then applies new
  r = await req('PATCH', `/transactions/${e1}`, { amount: 30000 });
  check('edit adjusts balance', r.status === 200 && (await balanceOf(walletId)) === 105000);
  // delete reverses
  r = await req('DELETE', `/transactions/${i1}`);
  check('delete reverses balance', r.status === 200 && (await balanceOf(walletId)) === 55000);

  // balance correction shifts the anchor; recalculate agrees with it
  r = await req('PATCH', `/accounts/${walletId}`, { balance: 60000 });
  check('balance correction applied', r.data.balance === 60000);
  r = await req('POST', `/accounts/${walletId}/recalculate`);
  check('recalculate preserves correction', r.data.balance === 60000);
  r = await req('POST', `/accounts/${ccId}/recalculate`);
  check('recalculate credit matches running', r.data.balance === 15000);

  // list + filters
  r = await req('GET', '/transactions');
  check('list shape', r.status === 200 && Array.isArray(r.data.items) && r.data.total === 3);
  r = await req('GET', `/transactions?type=transfer`);
  check('filter by type', r.data.total === 1);
  r = await req('GET', `/transactions?categoryId=${foodId}`);
  check('filter by category', r.data.total === 2);
  r = await req('GET', `/transactions?accountId=${ccId}`);
  check('account filter includes transfer dest', r.data.total === 2);
  r = await req('GET', `/transactions?q=jolli`);
  check('note search', r.data.total === 1);
  r = await req('GET', `/transactions?to=${new Date(Date.now() - 86400000).toISOString()}`);
  check('date range filter', r.data.total === 0);

  // guards
  r = await req('DELETE', `/categories/${foodId}`);
  check('category with transactions blocked', r.status === 409);
  r = await req('POST', '/tags', { name: 'temp-tag' });
  const tempTagId = r.data._id;
  r = await req('POST', '/transactions', {
    type: 'expense', amount: 1000, accountId: walletId, categoryId: foodId, tagIds: [tempTagId],
  });
  const taggedTx = r.data._id;
  await req('DELETE', `/tags/${tempTagId}`);
  r = await req('GET', '/transactions?limit=100');
  const tagged = r.data.items.find((t) => t._id === taggedTx);
  check('tag delete pulls from transactions', tagged.tagIds.length === 0);

  // ---- phase 5: budgets + stats ----
  // Current state: expenses 30000 (Food, wallet) + 10000 (Food, cc) + 1000
  // (Food, wallet) = 41000; no income; one 15000 transfer; all dated today.
  r = await req('PUT', `/budgets/${foodId}`, { amount: 0 });
  check('budget rejects zero', r.status === 400);
  r = await req('PUT', `/budgets/${salaryId}`, { amount: 10000 });
  check('budget rejects income category', r.status === 400);
  r = await req('PUT', `/budgets/${foodId}`, { amount: 50000 });
  check('budget upsert', r.status === 200 && r.data.amount === 50000);
  r = await req('PUT', `/budgets/${foodId}`, { amount: 60000 });
  check('budget re-upsert updates', r.status === 200 && r.data.amount === 60000);
  r = await req('GET', '/budgets');
  check(
    'budgets joined with spent',
    r.status === 200 && r.data.items.length === 1 && r.data.items[0].spent === 41000
  );

  r = await req('GET', '/stats/summary');
  check('summary totals', r.data.expense === 41000 && r.data.income === 0 && r.data.net === -41000);
  r = await req('GET', '/stats/by-category');
  check(
    'by-category totals',
    r.data.length === 1 && r.data[0].name === 'Food' && r.data[0].total === 41000
  );
  r = await req('GET', '/stats/by-tag');
  check('by-tag empty after tag cleanup', r.data.length === 0);
  r = await req('GET', '/stats/budget-vs-actual');
  check('budget-vs-actual mirrors budgets', r.data.items[0].spent === 41000);
  r = await req('GET', '/stats/income-vs-expense?months=2');
  check(
    'income-vs-expense fills months',
    r.data.length === 2 && r.data[1].expense === 41000 && r.data[1].income === 0
  );
  r = await req('GET', '/stats/monthly-summary');
  check(
    'monthly summary + top categories',
    r.data.expense === 41000 && r.data.topCategories[0]?.name === 'Food'
  );

  // Net-worth history must end exactly at Σ(cash/debit) − Σ(credit owed)
  r = await req('GET', '/accounts?includeArchived=true');
  const expectedNet = r.data.reduce(
    (sum, a) => sum + (a.type === 'credit' ? -a.balance : a.balance),
    0
  );
  r = await req('GET', '/stats/balance-history');
  const lastPoint = r.data[r.data.length - 1];
  check('balance history ends at live net worth', lastPoint?.balance === expectedNet);
  r = await req('GET', `/stats/balance-history?accountId=${walletId}`);
  check(
    'single-account history ends at live balance',
    r.data[r.data.length - 1]?.balance === (await balanceOf(walletId))
  );

  r = await req('DELETE', `/budgets/${foodId}`);
  check('budget delete', r.status === 200);

  // calendar: all activity is today (3 expenses on Food + 1 transfer = 4 count,
  // expense 41000). Only one active day this month.
  r = await req('GET', '/stats/calendar');
  const todayKey = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' });
  const todayCell = r.data.days.find((d) => d.day === todayKey);
  check('calendar has today only', r.status === 200 && r.data.days.length === 1);
  check(
    'calendar cell totals',
    todayCell?.expense === 41000 && todayCell?.income === 0 && todayCell?.count === 4
  );
  r = await req('GET', '/stats/by-day');
  check(
    'by-day matches calendar days',
    r.status === 200 && r.data.length === 1 && r.data[0].day === todayKey && r.data[0].expense === 41000
  );

  // ---- phase 7: recurring + scheduler + push ----
  const { runDueTasks } = await import('../services/recurringService.js');
  const { default: RecurringCharge } = await import('../models/RecurringCharge.js');

  // Isolated account so posting math is easy to assert.
  r = await req('POST', '/accounts', { name: 'Bills', type: 'cash', balance: 500000 });
  const billsId = r.data._id;
  const countForCharge = async (chargeId) => {
    const res = await req('GET', '/transactions?limit=100');
    return res.data.items.filter((t) => t.recurringChargeId === chargeId).length;
  };

  // validation
  r = await req('POST', '/recurring', {
    name: 'Bad', amount: 5000, accountId: billsId, categoryId: foodId, frequency: 'daily',
    startDate: new Date().toISOString(),
  });
  check('recurring rejects bad frequency', r.status === 400);

  // create one due today (monthly)
  r = await req('POST', '/recurring', {
    name: 'Netflix', amount: 5000, accountId: billsId, categoryId: foodId,
    frequency: 'monthly', startDate: new Date().toISOString(),
  });
  check('recurring created', r.status === 201 && r.data.isActive === true);
  const netflixId = r.data._id;
  const dueBefore = new Date(r.data.nextDueDate).getTime();

  await runDueTasks();
  check('auto-post created a transaction', (await countForCharge(netflixId)) === 1);
  check('auto-post debited account', (await balanceOf(billsId)) === 495000);
  r = await req('GET', '/recurring');
  const netflixAfter = r.data.find((c) => c._id === netflixId);
  check('nextDueDate advanced ~1 month', new Date(netflixAfter.nextDueDate).getTime() > dueBefore);

  // idempotency: a second run must NOT re-post
  await runDueTasks();
  check('second run does not double-post', (await countForCharge(netflixId)) === 1);
  check('balance unchanged after re-run', (await balanceOf(billsId)) === 495000);

  // catch-up: a weekly charge backdated 20 days posts exactly 3 missed occurrences
  r = await req('POST', '/recurring', {
    name: 'Weekly', amount: 5000, accountId: billsId, categoryId: foodId,
    frequency: 'weekly', startDate: new Date().toISOString(),
  });
  const weeklyId = r.data._id;
  await RecurringCharge.updateOne(
    { _id: weeklyId },
    { nextDueDate: new Date(Date.now() - 20 * 86400000) }
  );
  await runDueTasks();
  check('catch-up posts each missed occurrence', (await countForCharge(weeklyId)) === 3);
  check('catch-up debited 3×', (await balanceOf(billsId)) === 480000);
  r = await req('GET', '/recurring');
  const weeklyAfter = r.data.find((c) => c._id === weeklyId);
  check('catch-up leaves nextDueDate in future', new Date(weeklyAfter.nextDueDate) > new Date());

  // manual post-now
  r = await req('POST', `/recurring/${netflixId}/post-now`);
  check('post-now creates a transaction', r.status === 201 && r.data.recurringChargeId === netflixId);
  check('post-now debited account', (await balanceOf(billsId)) === 475000);

  // recurring CRUD
  r = await req('PATCH', `/recurring/${weeklyId}`, { amount: 9900, isActive: false });
  check('recurring update', r.status === 200 && r.data.amount === 9900 && r.data.isActive === false);
  r = await req('DELETE', `/recurring/${weeklyId}`);
  check('recurring delete', r.status === 200);

  // push public key: 200 with a key when VAPID is in the env, 503 otherwise
  const { webpushConfigured } = await import('../config/webpush.js');
  r = await req('GET', '/push/public-key');
  check(
    'public-key matches VAPID config',
    webpushConfigured ? r.status === 200 && Boolean(r.data.publicKey) : r.status === 503
  );
  const fakeSub = { endpoint: 'https://push.example/abc', keys: { p256dh: 'k', auth: 'a' } };
  r = await req('POST', '/push/subscribe', fakeSub);
  check('push subscribe', r.status === 201);
  r = await req('POST', '/push/subscribe', fakeSub); // same endpoint again
  check('push subscribe upsert (no dup)', r.status === 201);
  const { default: UserModel } = await import('../models/User.js');
  const userDoc = await UserModel.findOne().select('pushSubscriptions');
  check('subscription stored once', userDoc.pushSubscriptions.length === 1);
  r = await req('DELETE', '/push/subscribe', { endpoint: fakeSub.endpoint });
  check('push unsubscribe', r.status === 200);

  // ---- phase 8: loans ----
  r = await req('POST', '/accounts', { name: 'LoanAcct', type: 'cash', balance: 100000 });
  const loanAcctId = r.data._id;

  // linked "lent" loan: money leaves the account, Loans category auto-created
  r = await req('POST', '/loans', {
    personName: 'Maria', direction: 'lent', principal: 50000, accountId: loanAcctId,
  });
  check('lent loan created', r.status === 201 && r.data.status === 'open');
  const lentId = r.data._id;
  check('lent loan linked a transaction', Boolean(r.data.transactionId));
  check('lent debited account', (await balanceOf(loanAcctId)) === 50000);
  r = await req('GET', '/categories');
  check('Loans category auto-created', r.data.some((c) => c.name === 'Loans'));

  // partial repayment: money comes back
  r = await req('POST', `/loans/${lentId}/repayments`, { amount: 20000 });
  check('repayment recorded', r.status === 201 && r.data.repayments.length === 1);
  check('repayment credited account', (await balanceOf(loanAcctId)) === 70000);
  check('still open after partial repay', r.data.status === 'open');

  // overpay guard
  r = await req('POST', `/loans/${lentId}/repayments`, { amount: 40000 });
  check('overpay blocked', r.status === 400);

  // principal locked once repayments exist
  r = await req('PATCH', `/loans/${lentId}`, { principal: 99000 });
  check('principal locked after repayments', r.status === 400);

  // repay the rest → settled
  r = await req('POST', `/loans/${lentId}/repayments`, { amount: 30000 });
  check('full repay settles loan', r.data.status === 'settled');
  check('balance restored after full repay', (await balanceOf(loanAcctId)) === 100000);

  // deleting a repayment reverses its transaction and reopens the loan
  const lastRepaymentId = r.data.repayments[1]._id;
  r = await req('DELETE', `/loans/${lentId}/repayments/${lastRepaymentId}`);
  check('repayment delete reopens loan', r.status === 200 && r.data.status === 'open');
  check('repayment delete reversed balance', (await balanceOf(loanAcctId)) === 70000);

  // linked "borrowed" loan: money comes in; deleting reverses it
  r = await req('POST', '/loans', {
    personName: 'Kuya', direction: 'borrowed', principal: 30000, accountId: loanAcctId,
  });
  const borrowedId = r.data._id;
  check('borrowed credited account', (await balanceOf(loanAcctId)) === 100000);
  r = await req('DELETE', `/loans/${borrowedId}`);
  check('borrowed delete reverses balance', r.status === 200 && (await balanceOf(loanAcctId)) === 70000);

  // unlinked loan: pure ledger entry, no balance effect
  r = await req('POST', '/loans', { personName: 'Ate', direction: 'lent', principal: 10000 });
  const unlinkedId = r.data._id;
  check('unlinked loan has no transaction', r.data.transactionId === null);
  check('unlinked loan leaves balance alone', (await balanceOf(loanAcctId)) === 70000);
  r = await req('PATCH', `/loans/${unlinkedId}`, { status: 'settled', note: 'forgiven' });
  check('manual settle works', r.data.status === 'settled' && r.data.note === 'forgiven');
  await req('DELETE', `/loans/${unlinkedId}`);

  // deleting the lent loan reverses origination + remaining repayment
  r = await req('DELETE', `/loans/${lentId}`);
  check(
    'loan delete reverses all linked txs',
    r.status === 200 && (await balanceOf(loanAcctId)) === 100000
  );

  server.close();
  await mongoose.disconnect();
  await mem.stop();
  console.log(`\n${passed} checks passed${process.exitCode ? ' (with failures)' : ''}`);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
