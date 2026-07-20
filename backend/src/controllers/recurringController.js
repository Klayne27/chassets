import mongoose from 'mongoose';
import RecurringCharge from '../models/RecurringCharge.js';
import Account from '../models/Account.js';
import Category from '../models/Category.js';
import { ApiError } from '../middleware/errorHandler.js';
import { toInt } from '../utils/money.js';
import { scheduleFieldsFrom, postNow } from '../services/recurringService.js';

const isId = (v) => mongoose.isValidObjectId(v);

async function validateRefs(userId, accountId, categoryId) {
  if (!isId(accountId) || !(await Account.exists({ _id: accountId, userId }))) {
    throw new ApiError(400, 'Account not found', 'VALIDATION');
  }
  if (!isId(categoryId) || !(await Category.exists({ _id: categoryId, userId }))) {
    throw new ApiError(400, 'Category not found', 'VALIDATION');
  }
}

export async function list(req, res) {
  const charges = await RecurringCharge.find({ userId: req.userId }).sort({
    isActive: -1,
    nextDueDate: 1,
  });
  res.json(charges);
}

export async function create(req, res) {
  const b = req.body || {};
  if (!b.name?.trim()) throw new ApiError(400, 'Name is required', 'VALIDATION');
  const amount = toInt(b.amount);
  if (amount <= 0) throw new ApiError(400, 'Amount must be more than zero', 'VALIDATION');
  await validateRefs(req.userId, b.accountId, b.categoryId);
  if (!b.startDate) throw new ApiError(400, 'Pick a start date', 'VALIDATION');

  const schedule = scheduleFieldsFrom(b.startDate, b.frequency);
  const charge = await RecurringCharge.create({
    userId: req.userId,
    name: b.name.trim(),
    amount,
    type: b.type === 'income' ? 'income' : 'expense',
    accountId: b.accountId,
    categoryId: b.categoryId,
    tagIds: Array.isArray(b.tagIds) ? b.tagIds.filter(isId) : [],
    ...schedule,
    reminderDaysBefore: b.reminderDaysBefore != null ? toInt(b.reminderDaysBefore) : 2,
    endDate: b.endDate ? new Date(b.endDate) : null,
    note: typeof b.note === 'string' ? b.note.trim().slice(0, 500) : '',
  });
  res.status(201).json(charge);
}

export async function update(req, res) {
  const charge = await RecurringCharge.findOne({ _id: req.params.id, userId: req.userId });
  if (!charge) throw new ApiError(404, 'Recurring charge not found', 'NOT_FOUND');
  const b = req.body || {};

  if (typeof b.name === 'string' && b.name.trim()) charge.name = b.name.trim();
  if (b.amount !== undefined) {
    const amount = toInt(b.amount);
    if (amount <= 0) throw new ApiError(400, 'Amount must be more than zero', 'VALIDATION');
    charge.amount = amount;
  }
  if (b.type) charge.type = b.type === 'income' ? 'income' : 'expense';
  if (b.accountId || b.categoryId) {
    await validateRefs(
      req.userId,
      b.accountId || charge.accountId,
      b.categoryId || charge.categoryId
    );
    if (b.accountId) charge.accountId = b.accountId;
    if (b.categoryId) charge.categoryId = b.categoryId;
  }
  if (Array.isArray(b.tagIds)) charge.tagIds = b.tagIds.filter(isId);
  if (typeof b.note === 'string') charge.note = b.note.trim().slice(0, 500);
  if (b.reminderDaysBefore != null) charge.reminderDaysBefore = toInt(b.reminderDaysBefore);
  if (typeof b.isActive === 'boolean') charge.isActive = b.isActive;
  if (b.endDate !== undefined) charge.endDate = b.endDate ? new Date(b.endDate) : null;

  // Reschedule if frequency or start date changed.
  if (b.startDate || b.frequency) {
    const schedule = scheduleFieldsFrom(
      b.startDate || charge.nextDueDate,
      b.frequency || charge.frequency
    );
    Object.assign(charge, schedule);
    charge.remindedForDueDate = null; // new due date → allow a fresh reminder
  }
  await charge.save();
  res.json(charge);
}

export async function remove(req, res) {
  const charge = await RecurringCharge.findOneAndDelete({
    _id: req.params.id,
    userId: req.userId,
  });
  if (!charge) throw new ApiError(404, 'Recurring charge not found', 'NOT_FOUND');
  res.json({ ok: true });
}

export async function postNowHandler(req, res) {
  const tx = await postNow(req.userId, req.params.id);
  res.status(201).json(tx);
}
