import User from '../models/User.js';
import { config } from '../config/env.js';
import { webpushConfigured } from '../config/webpush.js';
import { ApiError } from '../middleware/errorHandler.js';

export async function publicKey(req, res) {
  if (!webpushConfigured) {
    throw new ApiError(503, 'Push notifications are not configured', 'NOT_CONFIGURED');
  }
  res.json({ publicKey: config.vapid.publicKey });
}

export async function subscribe(req, res) {
  const { endpoint, keys } = req.body || {};
  if (!endpoint || !keys?.p256dh || !keys?.auth) {
    throw new ApiError(400, 'Invalid subscription', 'VALIDATION');
  }
  const user = await User.findById(req.userId);
  if (!user) throw new ApiError(409, 'Not set up yet', 'NOT_INITIALIZED');

  // Upsert by endpoint (a device re-subscribing shouldn't create duplicates).
  user.pushSubscriptions = user.pushSubscriptions.filter((s) => s.endpoint !== endpoint);
  user.pushSubscriptions.push({
    endpoint,
    keys,
    userAgent: req.headers['user-agent'] || '',
    createdAt: new Date(),
  });
  await user.save();
  res.status(201).json({ ok: true });
}

export async function unsubscribe(req, res) {
  const { endpoint } = req.body || {};
  await User.updateOne({ _id: req.userId }, { $pull: { pushSubscriptions: { endpoint } } });
  res.json({ ok: true });
}
