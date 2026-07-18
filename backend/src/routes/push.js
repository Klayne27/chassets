import { Router } from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import * as push from '../controllers/pushController.js';

const router = Router();

router.get('/public-key', asyncHandler(push.publicKey));
router.post('/subscribe', asyncHandler(push.subscribe));
router.delete('/subscribe', asyncHandler(push.unsubscribe));

export default router;
