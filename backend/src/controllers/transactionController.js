import mongoose from 'mongoose';
import Transaction from '../models/Transaction.js';
import * as transactionService from '../services/transactionService.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function list(req, res) {
  const { from, to, categoryId, tagId, accountId, type, q } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100);

  const filter = { userId: req.userId };
  if (from || to) {
    filter.date = {};
    if (from) filter.date.$gte = new Date(from);
    if (to) filter.date.$lte = new Date(to);
  }
  if (mongoose.isValidObjectId(categoryId)) filter.categoryId = categoryId;
  if (mongoose.isValidObjectId(tagId)) filter.tagIds = tagId;
  if (mongoose.isValidObjectId(accountId)) {
    filter.$or = [{ accountId }, { toAccountId: accountId }];
  }
  if (['expense', 'income', 'transfer'].includes(type)) filter.type = type;
  if (q?.trim()) filter.note = { $regex: escapeRegex(q.trim()), $options: 'i' };

  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);

  res.json({ items, total, page, pages: Math.max(Math.ceil(total / limit), 1) });
}

export async function create(req, res) {
  const tx = await transactionService.createTransaction(req.userId, req.body || {});
  res.status(201).json(tx);
}

export async function update(req, res) {
  const tx = await transactionService.updateTransaction(req.userId, req.params.id, req.body || {});
  res.json(tx);
}

export async function remove(req, res) {
  await transactionService.deleteTransaction(req.userId, req.params.id);
  res.json({ ok: true });
}
