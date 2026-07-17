import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as transactions from '../controllers/transactionController.js';

const router = Router();

router.get('/', asyncHandler(transactions.list));
router.post('/', asyncHandler(transactions.create));
router.patch('/:id', asyncHandler(transactions.update));
router.delete('/:id', asyncHandler(transactions.remove));

export default router;
