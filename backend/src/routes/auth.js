import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/requireAuth.js';
import * as auth from '../controllers/authController.js';

const router = Router();

router.get('/status', asyncHandler(auth.getStatus));
router.post('/setup', asyncHandler(auth.setup));
router.post('/unlock', asyncHandler(auth.unlock));
router.post('/change-pin', requireAuth, asyncHandler(auth.changePin));

export default router;
