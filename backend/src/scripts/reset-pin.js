// Forgot-PIN valve: NEW_PIN=1234 npm run reset-pin (uses MONGODB_URI from env).
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';
import User from '../models/User.js';

const run = async () => {
  const newPin = process.env.NEW_PIN || '';
  if (!/^\d{4,6}$/.test(newPin)) {
    throw new Error('Set NEW_PIN to a 4-6 digit PIN, e.g. NEW_PIN=1234 npm run reset-pin');
  }
  await mongoose.connect(config.mongoUri);
  const user = await User.findOne();
  if (!user) throw new Error('No user exists yet — open the app to run first-time setup');
  user.pinHash = await bcrypt.hash(newPin, 10);
  user.failedAttempts = 0;
  user.lockedUntil = null;
  await user.save();
  await mongoose.disconnect();
  console.log('PIN reset');
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
