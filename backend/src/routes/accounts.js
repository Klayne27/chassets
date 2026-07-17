import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as accounts from '../controllers/accountController.js';

const router = Router();

router.get('/', asyncHandler(accounts.list));
router.post('/', asyncHandler(accounts.create));
router.patch('/:id', asyncHandler(accounts.update));
router.post('/:id/recalculate', asyncHandler(accounts.recalculate));
router.delete('/:id', asyncHandler(accounts.archive));

export default router;
