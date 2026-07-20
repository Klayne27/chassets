import mongoose from 'mongoose';

// nextDueDate is the single source of truth for scheduling. The atomic advance
// of nextDueDate is the idempotency lock that stops the cron tick and the lazy
// fallback from ever double-posting the same occurrence.
const recurringChargeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 1 }, // centavos
    type: { type: String, enum: ['expense', 'income'], default: 'expense' },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    tagIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tag' }],
    frequency: { type: String, enum: ['weekly', 'monthly', 'yearly'], required: true },
    // Anchors used when advancing the schedule (derived from the start date).
    dayOfMonth: { type: Number, default: null },
    weekday: { type: Number, default: null },
    month: { type: Number, default: null },
    nextDueDate: { type: Date, required: true },
    lastPostedAt: { type: Date, default: null },
    reminderDaysBefore: { type: Number, default: 2 },
    remindedForDueDate: { type: Date, default: null },
    isActive: { type: Boolean, default: true },
    endDate: { type: Date, default: null },
    note: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

recurringChargeSchema.index({ isActive: 1, nextDueDate: 1 });

export default mongoose.model('RecurringCharge', recurringChargeSchema);
