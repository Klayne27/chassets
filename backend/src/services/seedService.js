import Tag from '../models/Tag.js';
import Category from '../models/Category.js';
import User from '../models/User.js';
import Account from '../models/Account.js';
import Transaction from '../models/Transaction.js';
import Budget from '../models/Budget.js';
import RecurringCharge from '../models/RecurringCharge.js';
import Loan from '../models/Loan.js';

const DEFAULT_TAGS = ['wants', 'needs', 'House', 'travel'];

// Expenses first (0–16), then ALL income categories grouped at the end (17–21)
// — lists sort by sortOrder, so the kinds never interleave.
const DEFAULT_CATEGORIES = [
  { name: 'Food', icon: 'utensils', color: 'peach', kind: 'expense', sortOrder: 0 },
  { name: 'Transport', icon: 'car', color: 'pastel-blue', kind: 'expense', sortOrder: 1 },
  { name: 'Rent', icon: 'home', color: 'lavender', kind: 'expense', sortOrder: 2 },
  { name: 'Utilities', icon: 'zap', color: 'butter', kind: 'expense', sortOrder: 3 },
  { name: 'Shopping', icon: 'shopping-bag', color: 'pastel-pink', kind: 'expense', sortOrder: 4 },
  { name: 'Health', icon: 'heart-pulse', color: 'mint', kind: 'expense', sortOrder: 5 },
  { name: 'Fun', icon: 'gamepad-2', color: 'pastel-pink-dark', kind: 'expense', sortOrder: 6 },
  { name: 'Phone', icon: 'smartphone', color: 'pastel-blue', kind: 'expense', sortOrder: 7 },
  { name: 'Car', icon: 'car-front', color: 'pastel-blue-dark', kind: 'expense', sortOrder: 8 },
  { name: 'Social', icon: 'users', color: 'lavender', kind: 'expense', sortOrder: 9 },
  { name: 'Beauty', icon: 'flower-2', color: 'pastel-pink', kind: 'expense', sortOrder: 10 },
  { name: 'Sports', icon: 'dumbbell', color: 'mint', kind: 'expense', sortOrder: 11 },
  { name: 'Gifts', icon: 'gift', color: 'pastel-pink-dark', kind: 'expense', sortOrder: 12 },
  { name: 'Snacks', icon: 'cookie', color: 'peach', kind: 'expense', sortOrder: 13 },
  { name: 'Education', icon: 'graduation-cap', color: 'butter', kind: 'expense', sortOrder: 14 },
  { name: 'Electronics', icon: 'laptop', color: 'pastel-blue', kind: 'expense', sortOrder: 15 },
  { name: 'Clothing', icon: 'shirt', color: 'lavender', kind: 'expense', sortOrder: 16 },
  { name: 'Salary', icon: 'banknote', color: 'mint', kind: 'income', sortOrder: 17 },
  { name: 'Bonus', icon: 'party-popper', color: 'butter', kind: 'income', sortOrder: 18 },
  { name: 'Part-time', icon: 'briefcase', color: 'peach', kind: 'income', sortOrder: 19 },
  { name: 'Investment', icon: 'trending-up', color: 'mint', kind: 'income', sortOrder: 20 },
  { name: 'Others', icon: 'coins', color: 'pastel-pink', kind: 'income', sortOrder: 21 },
];

// Give one profile its starter tags + categories. Idempotent per user —
// categories are filled in per-name so existing profiles pick up newly added
// defaults too.
export async function seedUserDefaults(userId) {
  if (!(await Tag.exists({ userId }))) {
    await Tag.insertMany(DEFAULT_TAGS.map((name) => ({ name, userId })));
  }
  const have = new Set(
    (await Category.find({ userId }).select('name').lean()).map((c) => c.name.toLowerCase())
  );
  const missing = DEFAULT_CATEGORIES.filter((c) => !have.has(c.name.toLowerCase()));
  if (missing.length) {
    await Category.insertMany(missing.map((c) => ({ ...c, userId })));
    console.log(`Seeded ${missing.length} default categories for ${userId}`);
  }
}

const SCOPED_MODELS = [Account, Category, Tag, Transaction, Budget, RecurringCharge, Loan];

// Idempotent — safe to run on every server boot.
// 1. Multi-user migration: docs created before per-profile scoping have no
//    userId; claim them for the oldest profile (the original owner).
// 2. Rebuild indexes so the old global-unique name indexes become per-user.
// 3. Top up every profile with any newly added default categories/tags.
export async function ensureSeeded() {
  const first = await User.findOne().sort({ createdAt: 1 }).select('_id');
  if (first) {
    for (const Model of SCOPED_MODELS) {
      const { modifiedCount } = await Model.updateMany(
        { userId: { $exists: false } },
        { $set: { userId: first._id } }
      );
      if (modifiedCount) {
        console.log(`Migrated ${modifiedCount} ${Model.modelName} doc(s) to first profile`);
      }
    }
  }
  for (const Model of [Category, Tag, Budget]) {
    try {
      await Model.syncIndexes();
    } catch (err) {
      console.warn(`Index sync failed for ${Model.modelName}:`, err.message);
    }
  }
  const users = await User.find().select('_id').lean();
  for (const user of users) await seedUserDefaults(user._id);
}
