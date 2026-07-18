import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as recurring from '../controllers/recurringController.js';

const router = Router();

router.get('/', asyncHandler(recurring.list));
router.post('/', asyncHandler(recurring.create));
router.patch('/:id', asyncHandler(recurring.update));
router.delete('/:id', asyncHandler(recurring.remove));
router.post('/:id/post-now', asyncHandler(recurring.postNowHandler));

export default router;
