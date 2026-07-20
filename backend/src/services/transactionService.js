import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import Account from '../models/Account.js';
import Category from '../models/Category.js';
import { ApiError } from '../middleware/errorHandler.js';
import { toInt } from '../utils/money.js';
import { runTransactionAlerts } from './alertService.js';

// The ONLY writer of account.balance.
//
// direction: +1 money-in, -1 money-out. For cash/debit, balance follows the
// money. For credit, balance is the amount OWED, so it moves the opposite way
// (money-out on a card grows the debt; a payment/refund shrinks it).
const effectDelta = (accountType, direction, amount) =>
  accountType === 'credit' ? -direction * amount : direction * amount;

// [{ accountId, direction }] touched by a transaction.
const touches = (tx) => {
  const list = [{ accountId: tx.accountId, direction: tx.type === 'income' ? 1 : -1 }];
  if (tx.type === 'transfer' && tx.toAccountId) {
    list.push({ accountId: tx.toAccountId, direction: 1 });
  }
  return list;
};

async function applyEffects(tx, multiplier) {
  for (const { accountId, direction } of touches(tx)) {
    const account = await Account.findById(accountId).select('type');
    if (!account) continue; // account hard-removed — nothing to update
    const delta = effectDelta(account.type, direction, tx.amount) * multiplier;
    await Account.updateOne({ _id: accountId }, { $inc: { balance: delta } });
  }
}

const isId = (v) => mongoose.isValidObjectId(v);

async function validateAndNormalize(userId, body) {
  const type = body.type;
  if (!['expense', 'income', 'transfer'].includes(type)) {
    throw new ApiError(400, 'Invalid transaction type', 'VALIDATION');
  }
  const amount = toInt(body.amount);
  if (amount <= 0) throw new ApiError(400, 'Amount must be more than zero', 'VALIDATION');

  if (!isId(body.accountId) || !(await Account.exists({ _id: body.accountId, userId }))) {
    throw new ApiError(400, 'Account not found', 'VALIDATION');
  }

  let toAccountId = null;
  let categoryId = null;
  if (type === 'transfer') {
    if (!isId(body.toAccountId) || !(await Account.exists({ _id: body.toAccountId, userId }))) {
      throw new ApiError(400, 'Destination account not found', 'VALIDATION');
    }
    if (String(body.toAccountId) === String(body.accountId)) {
      throw new ApiError(400, "Can't transfer to the same account", 'VALIDATION');
    }
    toAccountId = body.toAccountId;
  } else {
    if (!isId(body.categoryId) || !(await Category.exists({ _id: body.categoryId, userId }))) {
      throw new ApiError(400, 'Pick a category', 'VALIDATION');
    }
    categoryId = body.categoryId;
  }

  const date = body.date ? new Date(body.date) : new Date();
  if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Invalid date', 'VALIDATION');

  return {
    userId,
    type,
    amount,
    accountId: body.accountId,
    toAccountId,
    categoryId,
    tagIds: Array.isArray(body.tagIds) ? body.tagIds.filter(isId) : [],
    date,
    note: typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '',
    receipt:
      body.receipt?.url && body.receipt?.publicId
        ? { url: body.receipt.url, publicId: body.receipt.publicId }
        : null,
  };
}

export async function createTransaction(userId, body, extra = {}) {
  const data = await validateAndNormalize(userId, body);
  const tx = await Transaction.create({ ...data, ...extra });
  await applyEffects(tx, 1);
  await runTransactionAlerts(tx); // budget-threshold + low-balance push (best-effort)
  return tx;
}

export async function updateTransaction(userId, id, body) {
  const tx = await Transaction.findOne({ _id: id, userId });
  if (!tx) throw new ApiError(404, 'Transaction not found', 'NOT_FOUND');
  const data = await validateAndNormalize(userId, { ...tx.toObject(), ...body });
  await applyEffects(tx, -1); // reverse old effects
  const oldReceipt = tx.receipt;
  Object.assign(tx, data);
  await tx.save();
  await applyEffects(tx, 1);
  // best-effort cleanup of a replaced receipt image
  if (oldReceipt?.publicId && oldReceipt.publicId !== tx.receipt?.publicId) {
    destroyReceipt(oldReceipt.publicId);
  }
  await runTransactionAlerts(tx);
  return tx;
}

export async function deleteTransaction(userId, id) {
  const tx = await Transaction.findOne({ _id: id, userId });
  if (!tx) throw new ApiError(404, 'Transaction not found', 'NOT_FOUND');
  await applyEffects(tx, -1);
  await tx.deleteOne();
  if (tx.receipt?.publicId) destroyReceipt(tx.receipt.publicId);
  return tx;
}

// Drift-repair valve: rebuild a balance from the anchor + full history.
export async function recalculateAccount(userId, accountId) {
  const account = await Account.findOne({ _id: accountId, userId });
  if (!account) throw new ApiError(404, 'Account not found', 'NOT_FOUND');
  const txs = await Transaction.find({
    $or: [{ accountId }, { toAccountId: accountId }],
  }).select('type amount accountId toAccountId');

  let balance = account.startingBalance || 0;
  for (const tx of txs) {
    if (String(tx.accountId) === String(accountId)) {
      balance += effectDelta(account.type, tx.type === 'income' ? 1 : -1, tx.amount);
    }
    if (tx.type === 'transfer' && String(tx.toAccountId) === String(accountId)) {
      balance += effectDelta(account.type, 1, tx.amount);
    }
  }
  account.balance = balance;
  await account.save();
  return account;
}

async function destroyReceipt(publicId) {
  try {
    const { cloudinary, cloudinaryConfigured } = await import('../config/cloudinary.js');
    if (cloudinaryConfigured) await cloudinary.uploader.destroy(publicId);
  } catch (err) {
    console.warn('Receipt cleanup failed:', err.message);
  }
}
