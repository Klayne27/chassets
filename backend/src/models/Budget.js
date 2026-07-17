import mongoose from 'mongoose';

// One doc per category; the amount applies to every calendar month.
// notified* stamps are set by alertService (phase 7) once per month.
const budgetSchema = new mongoose.Schema(
  {
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: true,
      unique: true,
    },
    amount: { type: Number, required: true, min: 1 }, // centavos per month
    notified80At: { type: Date, default: null },
    notified100At: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('Budget', budgetSchema);
