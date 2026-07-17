import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as budgets from '../controllers/budgetController.js';

const router = Router();

router.get('/', asyncHandler(budgets.list));
router.put('/:categoryId', asyncHandler(budgets.upsert));
router.delete('/:categoryId', asyncHandler(budgets.remove));

export default router;
