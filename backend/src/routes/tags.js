import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as tags from '../controllers/tagController.js';

const router = Router();

router.get('/', asyncHandler(tags.list));
router.post('/', asyncHandler(tags.create));
router.patch('/:id', asyncHandler(tags.update));
router.delete('/:id', asyncHandler(tags.remove));

export default router;
