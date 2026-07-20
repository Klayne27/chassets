import mongoose from 'mongoose';
import Loan from '../models/Loan.js';
import Account from '../models/Account.js';
import Category from '../models/Category.js';
import { ApiError } from '../middleware/errorHandler.js';
import { toInt } from '../utils/money.js';
import * as transactionService from './transactionService.js';

const isId = (v) => mongoose.isValidObjectId(v);

export const repaidTotal = (loan) =>
  loan.repayments.reduce((sum, r) => sum + r.amount, 0);

const refreshStatus = (loan) => {
  loan.status = repaidTotal(loan) >= loan.principal ? 'settled' : 'open';
};

// Linked loan transactions ride on a per-user "Loans" category (created on
// demand, case-insensitive lookup so a rename to "loans" still matches).
async function ensureLoanCategory(userId) {
  let category = await Category.findOne({ name: 'Loans', userId }).collation({
    locale: 'en',
    strength: 2,
  });
  if (!category) {
    category = await Category.create({
      userId,
      name: 'Loans',
      icon: 'coins',
      color: 'butter',
      kind: 'expense',
      sortOrder: 998,
    });
  }
  return category._id;
}

// direction 'lent': origination = money out, repayment = money in.
// direction 'borrowed': the mirror image.
const originationType = (loan) => (loan.direction === 'lent' ? 'expense' : 'income');
const repaymentType = (loan) => (loan.direction === 'lent' ? 'income' : 'expense');

async function createLinkedTx(loan, { type, amount, date, note }) {
  const categoryId = await ensureLoanCategory(loan.userId);
  return transactionService.createTransaction(loan.userId, {
    type,
    amount,
    accountId: loan.accountId,
    categoryId,
    date,
    note,
  });
}

const bestEffortDeleteTx = async (userId, transactionId) => {
  if (!transactionId) return;
  try {
    await transactionService.deleteTransaction(userId, transactionId);
  } catch {
    // already removed from the transactions page — nothing left to reverse
  }
};

export async function createLoan(userId, body) {
  const b = body || {};
  if (!b.personName?.trim()) throw new ApiError(400, 'Who is it with?', 'VALIDATION');
  if (!['lent', 'borrowed'].includes(b.direction)) {
    throw new ApiError(400, 'Invalid direction', 'VALIDATION');
  }
  const principal = toInt(b.principal);
  if (principal <= 0) throw new ApiError(400, 'Amount must be more than zero', 'VALIDATION');
  if (b.accountId && (!isId(b.accountId) || !(await Account.exists({ _id: b.accountId, userId })))) {
    throw new ApiError(400, 'Account not found', 'VALIDATION');
  }
  const date = b.date ? new Date(b.date) : new Date();
  if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Invalid date', 'VALIDATION');

  const loan = await Loan.create({
    userId,
    personName: b.personName.trim(),
    direction: b.direction,
    principal,
    date,
    dueDate: b.dueDate ? new Date(b.dueDate) : null,
    note: typeof b.note === 'string' ? b.note.trim().slice(0, 500) : '',
    accountId: b.accountId || null,
  });

  if (loan.accountId) {
    const tx = await createLinkedTx(loan, {
      type: originationType(loan),
      amount: principal,
      date,
      note:
        loan.direction === 'lent'
          ? `Lent to ${loan.personName}`
          : `Borrowed from ${loan.personName}`,
    });
    loan.transactionId = tx._id;
    await loan.save();
  }
  return loan;
}

export async function updateLoan(userId, id, body) {
  const loan = await Loan.findOne({ _id: id, userId });
  if (!loan) throw new ApiError(404, 'Loan not found', 'NOT_FOUND');
  const b = body || {};

  if (typeof b.personName === 'string' && b.personName.trim()) {
    loan.personName = b.personName.trim();
  }
  if (b.dueDate !== undefined) loan.dueDate = b.dueDate ? new Date(b.dueDate) : null;
  if (typeof b.note === 'string') loan.note = b.note.trim().slice(0, 500);

  if (b.principal !== undefined) {
    const principal = toInt(b.principal);
    if (principal <= 0) throw new ApiError(400, 'Amount must be more than zero', 'VALIDATION');
    if (loan.repayments.length) {
      throw new ApiError(400, 'Principal is locked once repayments exist', 'VALIDATION');
    }
    loan.principal = principal;
    if (loan.transactionId) {
      await transactionService.updateTransaction(userId, loan.transactionId, {
        amount: principal,
      });
    }
  }

  // Manual settle/reopen (e.g. forgiving the remainder).
  if (b.status === 'settled' || b.status === 'open') loan.status = b.status;
  else refreshStatus(loan);

  await loan.save();
  return loan;
}

export async function addRepayment(userId, id, body) {
  const loan = await Loan.findOne({ _id: id, userId });
  if (!loan) throw new ApiError(404, 'Loan not found', 'NOT_FOUND');
  const amount = toInt(body?.amount);
  if (amount <= 0) throw new ApiError(400, 'Amount must be more than zero', 'VALIDATION');
  const remaining = loan.principal - repaidTotal(loan);
  if (amount > remaining) {
    throw new ApiError(400, `Only ₱${(remaining / 100).toFixed(2)} is left to repay`, 'VALIDATION');
  }
  const date = body?.date ? new Date(body.date) : new Date();
  if (Number.isNaN(date.getTime())) throw new ApiError(400, 'Invalid date', 'VALIDATION');
  const note = typeof body?.note === 'string' ? body.note.trim().slice(0, 500) : '';

  let transactionId = null;
  if (loan.accountId) {
    const tx = await createLinkedTx(loan, {
      type: repaymentType(loan),
      amount,
      date,
      note:
        loan.direction === 'lent'
          ? `Repayment from ${loan.personName}`
          : `Repayment to ${loan.personName}`,
    });
    transactionId = tx._id;
  }

  loan.repayments.push({ amount, date, note, transactionId });
  refreshStatus(loan);
  await loan.save();
  return loan;
}

export async function removeRepayment(userId, id, repaymentId) {
  const loan = await Loan.findOne({ _id: id, userId });
  if (!loan) throw new ApiError(404, 'Loan not found', 'NOT_FOUND');
  const repayment = loan.repayments.id(repaymentId);
  if (!repayment) throw new ApiError(404, 'Repayment not found', 'NOT_FOUND');

  await bestEffortDeleteTx(userId, repayment.transactionId);
  repayment.deleteOne();
  refreshStatus(loan);
  await loan.save();
  return loan;
}

export async function deleteLoan(userId, id) {
  const loan = await Loan.findOne({ _id: id, userId });
  if (!loan) throw new ApiError(404, 'Loan not found', 'NOT_FOUND');
  for (const repayment of loan.repayments) {
    await bestEffortDeleteTx(userId, repayment.transactionId);
  }
  await bestEffortDeleteTx(userId, loan.transactionId);
  await loan.deleteOne();
}
