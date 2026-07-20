import mongoose from 'mongoose';

// One doc per user+category; the amount applies to every calendar month.
// notified* stamps are set by alertService (phase 7) once per month.
const budgetSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
    },
    amount: { type: Number, required: true, min: 1 }, // centavos per month
    notified80At: { type: Date, default: null },
    notified100At: { type: Date, default: null },
  },
  { timestamps: true }
);

budgetSchema.index({ userId: 1, categoryId: 1 }, { unique: true });

export default mongoose.model('Budget', budgetSchema);
