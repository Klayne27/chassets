import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as auth from '../controllers/authController.js';

const router = Router();

router.get('/', asyncHandler(auth.getMe));
router.patch('/', asyncHandler(auth.updateMe));

export default router;
