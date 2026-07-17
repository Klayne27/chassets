import Tag from '../models/Tag.js';
import Category from '../models/Category.js';

const DEFAULT_TAGS = ['wants', 'needs', 'House', 'travel'];

const DEFAULT_CATEGORIES = [
  { name: 'Food', icon: 'utensils', color: 'peach', kind: 'expense', sortOrder: 0 },
  { name: 'Transport', icon: 'car', color: 'pastel-blue', kind: 'expense', sortOrder: 1 },
  { name: 'Rent', icon: 'home', color: 'lavender', kind: 'expense', sortOrder: 2 },
  { name: 'Utilities', icon: 'zap', color: 'butter', kind: 'expense', sortOrder: 3 },
  { name: 'Shopping', icon: 'shopping-bag', color: 'pastel-pink', kind: 'expense', sortOrder: 4 },
  { name: 'Health', icon: 'heart-pulse', color: 'mint', kind: 'expense', sortOrder: 5 },
  { name: 'Fun', icon: 'gamepad-2', color: 'pastel-pink-dark', kind: 'expense', sortOrder: 6 },
  { name: 'Salary', icon: 'banknote', color: 'mint', kind: 'income', sortOrder: 7 },
];

// Idempotent — safe to run on every server boot.
export async function ensureSeeded() {
  if ((await Tag.countDocuments()) === 0) {
    await Tag.insertMany(DEFAULT_TAGS.map((name) => ({ name })));
    console.log('Seeded default tags');
  }
  if ((await Category.countDocuments()) === 0) {
    await Category.insertMany(DEFAULT_CATEGORIES);
    console.log('Seeded default categories');
  }
}
