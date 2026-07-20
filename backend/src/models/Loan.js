import mongoose from 'mongoose';

// Money lent to / borrowed from a person. If accountId is set, the origination
// and every repayment create linked transactions (via loanService) so account
// balances stay true; without it the loan is just a ledger entry.
const repaymentSchema = new mongoose.Schema(
  {
    amount: { type: Number, required: true, min: 1 }, // centavos
    date: { type: Date, default: Date.now },
    note: { type: String, default: '', trim: true },
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      default: null,
    },
  },
  { timestamps: true }
);

const loanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    personName: { type: String, required: true, trim: true },
    direction: { type: String, enum: ['lent', 'borrowed'], required: true },
    principal: { type: Number, required: true, min: 1 }, // centavos
    repayments: [repaymentSchema],
    status: { type: String, enum: ['open', 'settled'], default: 'open' },
    date: { type: Date, default: Date.now },
    dueDate: { type: Date, default: null },
    note: { type: String, default: '', trim: true },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: 'Account', default: null },
    // the origination transaction, when linked
    transactionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Transaction',
      default: null,
    },
  },
  { timestamps: true }
);

loanSchema.index({ status: 1, date: -1 });

export default mongoose.model('Loan', loanSchema);
