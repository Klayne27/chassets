import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { config } from '../config/env.js';

export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: { message: 'Locked', code: 'UNAUTHORIZED' } });
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    // Tokens carry the profile they unlocked; pre-multi-user tokens ('owner')
    // are rejected so the holder re-unlocks as a specific profile.
    if (!mongoose.isValidObjectId(payload.sub)) throw new Error('stale token');
    req.userId = payload.sub;
    next();
  } catch {
    res.status(401).json({ error: { message: 'Session expired', code: 'UNAUTHORIZED' } });
  }
}
