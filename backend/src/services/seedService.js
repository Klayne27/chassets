import Tag from '../models/Tag.js';
import Category from '../models/Category.js';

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

// Idempotent — safe to run on every server boot. Categories are filled in
// per-name so existing databases pick up newly added defaults.
export async function ensureSeeded() {
  if ((await Tag.countDocuments()) === 0) {
    await Tag.insertMany(DEFAULT_TAGS.map((name) => ({ name })));
    console.log('Seeded default tags');
  }
  const have = new Set(
    (await Category.find().select('name').lean()).map((c) => c.name.toLowerCase())
  );
  const missing = DEFAULT_CATEGORIES.filter((c) => !have.has(c.name.toLowerCase()));
  if (missing.length) {
    await Category.insertMany(missing);
    console.log(`Seeded ${missing.length} default categories`);
  }
}
