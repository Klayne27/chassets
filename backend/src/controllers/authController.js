import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../models/User.js';
import { config } from '../config/env.js';
import { ApiError } from '../middleware/errorHandler.js';
import { seedUserDefaults } from '../services/seedService.js';

const PIN_RE = /^\d{4,6}$/;
const MAX_FREE_ATTEMPTS = 5;
const LOCK_BASE_MS = 30_000;
const LOCK_CAP_MS = 15 * 60_000;
const MAX_PROFILES = 10;

// 5th failure locks 30s, each further failure doubles: 30s → 1m → 2m … cap 15m
const lockDurationMs = (failedAttempts) =>
  Math.min(LOCK_BASE_MS * 2 ** Math.max(failedAttempts - MAX_FREE_ATTEMPTS, 0), LOCK_CAP_MS);

const signToken = (userId) =>
  jwt.sign({ sub: String(userId) }, config.jwtSecret, { expiresIn: '12h' });

const assertValidPin = (pin) => {
  if (!PIN_RE.test(String(pin ?? ''))) {
    throw new ApiError(400, 'PIN must be 4 digits', 'INVALID_PIN_FORMAT');
  }
};

const publicUser = (user) => ({ _id: user._id, name: user.name });

// The lock screen needs the profile list to render the picker (names only —
// this is a shared-household app, not a public service).
export async function getStatus(req, res) {
  const users = await User.find().select('name').sort({ createdAt: 1 }).lean();
  res.json({ initialized: users.length > 0, users });
}

// Creates a profile — the first one on a fresh install, or an additional one
// from the lock screen's "Add profile". Each gets its own seeded defaults.
export async function setup(req, res) {
  const { pin, name = '' } = req.body || {};
  assertValidPin(pin);
  if ((await User.countDocuments()) >= MAX_PROFILES) {
    throw new ApiError(409, 'Profile limit reached', 'PROFILE_LIMIT');
  }
  const pinHash = await bcrypt.hash(String(pin), 10);
  const user = await User.create({ pinHash, name: String(name).trim().slice(0, 60) });
  await seedUserDefaults(user._id);
  res.status(201).json({ token: signToken(user._id), user: publicUser(user) });
}

export async function unlock(req, res) {
  const { userId, pin } = req.body || {};

  let user;
  if (userId) {
    if (!mongoose.isValidObjectId(userId)) throw new ApiError(400, 'Invalid profile', 'VALIDATION');
    user = await User.findById(userId);
  } else {
    // Legacy single-profile clients omit userId — unambiguous only when
    // exactly one profile exists.
    const users = await User.find().limit(2);
    if (users.length > 1) throw new ApiError(400, 'Pick a profile', 'PICK_PROFILE');
    user = users[0];
  }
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
  res.json({ token: signToken(user._id), user: publicUser(user) });
}

export async function changePin(req, res) {
  const { currentPin, newPin } = req.body || {};
  assertValidPin(newPin);
  const user = await User.findById(req.userId);
  if (!user) throw new ApiError(409, 'Not set up yet', 'NOT_INITIALIZED');
  const ok = await bcrypt.compare(String(currentPin ?? ''), user.pinHash);
  if (!ok) throw new ApiError(401, 'Current PIN is wrong', 'WRONG_PIN');
  user.pinHash = await bcrypt.hash(String(newPin), 10);
  await user.save();
  res.json({ ok: true });
}

export async function getMe(req, res) {
  const user = await User.findById(req.userId).select('name notificationPrefs createdAt');
  if (!user) throw new ApiError(409, 'Not set up yet', 'NOT_INITIALIZED');
  res.json(user);
}

export async function updateMe(req, res) {
  const user = await User.findById(req.userId);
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
