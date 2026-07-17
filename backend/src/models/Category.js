import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    icon: { type: String, default: 'sparkles' },
    color: { type: String, default: 'pastel-pink' },
    kind: { type: String, enum: ['expense', 'income'], default: 'expense' },
    isArchived: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Case-insensitive uniqueness ("food" == "Food")
categorySchema.index(
  { name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);

export default mongoose.model('Category', categorySchema);
