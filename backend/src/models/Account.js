import mongoose from 'mongoose';

// All money fields are integer centavos. For credit accounts, `balance` is the
// amount OWED; available credit = creditLimit - balance.
const accountSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['cash', 'debit', 'credit'], required: true },
    balance: { type: Number, default: 0 },
    // Anchor for recalculation: balance = startingBalance + Σ transaction effects.
    // Direct balance corrections shift this anchor instead of touching history.
    startingBalance: { type: Number, default: 0 },
    creditLimit: { type: Number, default: null },
    lowBalanceThreshold: { type: Number, default: null },
    lowBalanceNotifiedAt: { type: Date, default: null },
    icon: { type: String, default: 'wallet' },
    color: { type: String, default: 'pastel-pink' },
    isArchived: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model('Account', accountSchema);
