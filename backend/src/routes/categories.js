import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as categories from '../controllers/categoryController.js';

const router = Router();

router.get('/', asyncHandler(categories.list));
router.post('/', asyncHandler(categories.create));
router.patch('/:id', asyncHandler(categories.update));
router.delete('/:id', asyncHandler(categories.remove));

export default router;
