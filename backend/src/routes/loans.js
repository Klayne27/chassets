import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as loans from '../controllers/loanController.js';

const router = Router();

router.get('/', asyncHandler(loans.list));
router.post('/', asyncHandler(loans.create));
router.patch('/:id', asyncHandler(loans.update));
router.delete('/:id', asyncHandler(loans.remove));
router.post('/:id/repayments', asyncHandler(loans.addRepayment));
router.delete('/:id/repayments/:repaymentId', asyncHandler(loans.removeRepayment));

export default router;
