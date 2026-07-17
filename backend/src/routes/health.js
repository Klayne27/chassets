import { Router } from 'express';
import mongoose from 'mongoose';

const router = Router();

// No DB writes — a trivial readyState check only. Target of the self-ping.
router.get('/', (req, res) => {
  res.json({
    ok: true,
    uptime: Math.round(process.uptime()),
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

export default router;
