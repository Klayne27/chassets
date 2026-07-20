import { Router } from 'express';
import mongoose from 'mongoose';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as stats from '../services/statsService.js';

const router = Router();

router.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const { from, to } = stats.parseRange(req.query);
    res.json(await stats.summary(req.userId, from, to));
  })
);

router.get(
  '/by-category',
  asyncHandler(async (req, res) => {
    const { from, to } = stats.parseRange(req.query);
    const type = req.query.type === 'income' ? 'income' : 'expense';
    res.json(await stats.byCategory(req.userId, from, to, type));
  })
);

router.get(
  '/by-tag',
  asyncHandler(async (req, res) => {
    const { from, to } = stats.parseRange(req.query);
    res.json(await stats.byTag(req.userId, from, to));
  })
);

router.get(
  '/budget-vs-actual',
  asyncHandler(async (req, res) => {
    res.json(await stats.budgetsWithSpent(req.userId, req.query.month));
  })
);

router.get(
  '/balance-history',
  asyncHandler(async (req, res) => {
    const { from, to } = stats.parseRange(req.query);
    const accountId = mongoose.isValidObjectId(req.query.accountId)
      ? req.query.accountId
      : null;
    res.json(await stats.balanceHistory(req.userId, from, to, accountId));
  })
);

router.get(
  '/income-vs-expense',
  asyncHandler(async (req, res) => {
    const count = parseInt(req.query.months, 10) || undefined;
    res.json(await stats.incomeVsExpense(req.userId, req.query.granularity, count));
  })
);

router.get(
  '/by-day',
  asyncHandler(async (req, res) => {
    const { from, to } = stats.parseRange(req.query);
    res.json(await stats.byDayRange(req.userId, from, to));
  })
);

router.get(
  '/calendar',
  asyncHandler(async (req, res) => {
    res.json(await stats.calendar(req.userId, req.query.month));
  })
);

router.get(
  '/monthly-summary',
  asyncHandler(async (req, res) => {
    res.json(await stats.monthlySummary(req.userId, req.query.month));
  })
);

export default router;
