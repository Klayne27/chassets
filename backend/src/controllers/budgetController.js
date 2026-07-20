import mongoose from 'mongoose';
import Budget from '../models/Budget.js';
import Category from '../models/Category.js';
import { ApiError } from '../middleware/errorHandler.js';
import { toInt } from '../utils/money.js';
import { budgetsWithSpent } from '../services/statsService.js';

export async function list(req, res) {
  res.json(await budgetsWithSpent(req.userId, req.query.month));
}

export async function upsert(req, res) {
  const { categoryId } = req.params;
  const amount = toInt(req.body?.amount);
  if (amount <= 0) throw new ApiError(400, 'Budget must be more than zero', 'VALIDATION');
  if (!mongoose.isValidObjectId(categoryId)) {
    throw new ApiError(400, 'Invalid category', 'VALIDATION');
  }
  const category = await Category.findOne({ _id: categoryId, userId: req.userId });
  if (!category) throw new ApiError(404, 'Category not found', 'NOT_FOUND');
  if (category.kind !== 'expense') {
    throw new ApiError(400, 'Budgets are for expense categories', 'VALIDATION');
  }
  const budget = await Budget.findOneAndUpdate(
    { categoryId, userId: req.userId },
    { amount },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  res.json(budget);
}

export async function remove(req, res) {
  const budget = await Budget.findOneAndDelete({
    categoryId: req.params.categoryId,
    userId: req.userId,
  });
  if (!budget) throw new ApiError(404, 'Budget not found', 'NOT_FOUND');
  res.json({ ok: true });
}
