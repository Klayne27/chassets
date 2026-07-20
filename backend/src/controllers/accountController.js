import Account from '../models/Account.js';
import { ApiError } from '../middleware/errorHandler.js';
import { toInt, toIntOrNull } from '../utils/money.js';
import { recalculateAccount } from '../services/transactionService.js';

export async function list(req, res) {
  const filter = { userId: req.userId };
  if (req.query.includeArchived !== 'true') filter.isArchived = false;
  const accounts = await Account.find(filter).sort({ sortOrder: 1, createdAt: 1 });
  res.json(accounts);
}

export async function create(req, res) {
  const { name, type, balance, creditLimit, lowBalanceThreshold, icon, color } = req.body || {};
  if (!name?.trim()) throw new ApiError(400, 'Name is required', 'VALIDATION');
  const account = await Account.create({
    userId: req.userId,
    name: name.trim(),
    type,
    balance: toInt(balance),
    startingBalance: toInt(balance),
    creditLimit: type === 'credit' ? toIntOrNull(creditLimit) : null,
    lowBalanceThreshold: toIntOrNull(lowBalanceThreshold),
    icon,
    color,
  });
  res.status(201).json(account);
}

export async function update(req, res) {
  const account = await Account.findOne({ _id: req.params.id, userId: req.userId });
  if (!account) throw new ApiError(404, 'Account not found', 'NOT_FOUND');
  const body = req.body || {};
  if (typeof body.name === 'string' && body.name.trim()) account.name = body.name.trim();
  if (body.type) account.type = body.type;
  // A direct balance edit is a correction: shift the recalculation anchor by
  // the same delta so transaction history stays untouched and consistent.
  if (body.balance !== undefined) {
    const newBalance = toInt(body.balance);
    account.startingBalance = (account.startingBalance || 0) + (newBalance - account.balance);
    account.balance = newBalance;
  }
  if (body.creditLimit !== undefined) {
    account.creditLimit = account.type === 'credit' ? toIntOrNull(body.creditLimit) : null;
  }
  if (body.lowBalanceThreshold !== undefined) {
    account.lowBalanceThreshold = toIntOrNull(body.lowBalanceThreshold);
  }
  if (typeof body.icon === 'string') account.icon = body.icon;
  if (typeof body.color === 'string') account.color = body.color;
  if (typeof body.isArchived === 'boolean') account.isArchived = body.isArchived;
  if (body.sortOrder !== undefined) account.sortOrder = toInt(body.sortOrder);
  await account.save();
  res.json(account);
}

export async function recalculate(req, res) {
  const account = await recalculateAccount(req.userId, req.params.id);
  res.json(account);
}

export async function archive(req, res) {
  const account = await Account.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    { isArchived: true },
    { new: true }
  );
  if (!account) throw new ApiError(404, 'Account not found', 'NOT_FOUND');
  res.json(account);
}
