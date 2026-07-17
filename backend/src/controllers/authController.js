import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { ApiError } from '../middleware/errorHandler.js';

const PIN_RE = /^\d{4,6}$/;
const MAX_FREE_ATTEMPTS = 5;
const LOCK_BASE_MS = 30_000;
const LOCK_CAP_MS = 15 * 60_000;

// 5th failure locks 30s, each further failure doubles: 30s → 1m → 2m … cap 15m
const lockDurationMs = (failedAttempts) =>
  Math.min(LOCK_BASE_MS * 2 ** Math.max(failedAttempts - MAX_FREE_ATTEMPTS, 0), LOCK_CAP_MS);

const signToken = () => jwt.sign({ sub: 'owner' }, config.jwtSecret, { expiresIn: '12h' });

const assertValidPin = (pin) => {
  if (!PIN_RE.test(String(pin ?? ''))) {
    throw new ApiError(400, 'PIN must be 4-6 digits', 'INVALID_PIN_FORMAT');
  }
};

export async function getStatus(req, res) {
  const initialized = Boolean(await User.exists({}));
  res.json({ initialized });
}

export async function setup(req, res) {
  const { pin, name = '' } = req.body || {};
  assertValidPin(pin);
  if (await User.exists({})) {
    throw new ApiError(409, 'Already set up', 'ALREADY_INITIALIZED');
  }
  const pinHash = await bcrypt.hash(String(pin), 10);
  await User.create({ pinHash, name: String(name).slice(0, 60) });
  res.status(201).json({ token: signToken() });
}

export async function unlock(req, res) {
  const { pin } = req.body || {};
  const user = await User.findOne();
  if (!user) throw new ApiError(409, 'Not set up yet', 'NOT_INITIALIZED');

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    throw new ApiError(429, 'Too many attempts', 'LOCKED_OUT', {
      retryAfterMs: user.lockedUntil.getTime() - Date.now(),
    });
  }

  const ok = PIN_RE.test(String(pin ?? '')) && (await bcrypt.compare(String(pin), user.pinHash));
  if (!ok) {
    user.failedAttempts += 1;
    if (user.failedAttempts >= MAX_FREE_ATTEMPTS) {
      user.lockedUntil = new Date(Date.now() + lockDurationMs(user.failedAttempts));
    }
    await user.save();
    const attemptsLeft = Math.max(MAX_FREE_ATTEMPTS - user.failedAttempts, 0);
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      throw new ApiError(429, 'Too many attempts', 'LOCKED_OUT', {
        retryAfterMs: user.lockedUntil.getTime() - Date.now(),
      });
    }
    throw new ApiError(401, 'Wrong PIN', 'WRONG_PIN', { attemptsLeft });
  }

  user.failedAttempts = 0;
  user.lockedUntil = null;
  await user.save();
  res.json({ token: signToken() });
}

export async function changePin(req, res) {
  const { currentPin, newPin } = req.body || {};
  assertValidPin(newPin);
  const user = await User.findOne();
  if (!user) throw new ApiError(409, 'Not set up yet', 'NOT_INITIALIZED');
  const ok = await bcrypt.compare(String(currentPin ?? ''), user.pinHash);
  if (!ok) throw new ApiError(401, 'Current PIN is wrong', 'WRONG_PIN');
  user.pinHash = await bcrypt.hash(String(newPin), 10);
  await user.save();
  res.json({ ok: true });
}

export async function getMe(req, res) {
  const user = await User.findOne().select('name notificationPrefs createdAt');
  if (!user) throw new ApiError(409, 'Not set up yet', 'NOT_INITIALIZED');
  res.json(user);
}

export async function updateMe(req, res) {
  const user = await User.findOne();
  if (!user) throw new ApiError(409, 'Not set up yet', 'NOT_INITIALIZED');
  const { name, notificationPrefs } = req.body || {};
  if (typeof name === 'string') user.name = name.trim().slice(0, 60);
  if (notificationPrefs && typeof notificationPrefs === 'object') {
    for (const key of Object.keys(user.notificationPrefs.toObject())) {
      if (typeof notificationPrefs[key] === 'boolean') {
        user.notificationPrefs[key] = notificationPrefs[key];
      }
    }
  }
  await user.save();
  res.json({ name: user.name, notificationPrefs: user.notificationPrefs });
}
