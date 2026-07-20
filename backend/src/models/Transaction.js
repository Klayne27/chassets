import mongoose from 'mongoose';

// amount is always positive integer centavos; `type` carries the direction.
// For transfers, money moves accountId → toAccountId and categoryId is null.
const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['expense', 'income', 'transfer'], required: true },
    amount: { type: Number, required: true, min: 1 },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', required: true },
    toAccountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', default: null },
    categoryId: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
    tagIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Tag' }],
    date: { type: Date, required: true, default: Date.now },
    note: { type: String, default: '', trim: true },
    receipt: {
      type: new mongoose.Schema({ url: String, publicId: String }, { _id: false }),
      default: null,
    },
    recurringChargeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RecurringCharge',
      default: null,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ date: -1 });
transactionSchema.index({ userId: 1, date: -1 });
transactionSchema.index({ categoryId: 1, date: -1 });
transactionSchema.index({ accountId: 1, date: -1 });
transactionSchema.index({ toAccountId: 1, date: -1 });
transactionSchema.index({ recurringChargeId: 1, date: -1 });

export default mongoose.model('Transaction', transactionSchema);
