import mongoose from 'mongoose';

// Singleton document — the app has exactly one user.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, default: '', trim: true },
    pinHash: { type: String, required: true },
    failedAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    notificationPrefs: {
      budgetAlerts: { type: Boolean, default: true },
      billReminders: { type: Boolean, default: true },
      lowBalance: { type: Boolean, default: true },
      autoPostReceipts: { type: Boolean, default: true },
    },
    pushSubscriptions: [
      {
        endpoint: { type: String, required: true },
        keys: {
          p256dh: String,
          auth: String,
        },
        userAgent: String,
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
