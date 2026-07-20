import Category from '../models/Category.js';
import Transaction from '../models/Transaction.js';
import { ApiError } from '../middleware/errorHandler.js';

export async function list(req, res) {
  const filter = { userId: req.userId };
  if (req.query.includeArchived !== 'true') filter.isArchived = false;
  const categories = await Category.find(filter).sort({ sortOrder: 1, name: 1 });
  res.json(categories);
}

export async function create(req, res) {
  const { name, icon, color, kind } = req.body || {};
  if (!name?.trim()) throw new ApiError(400, 'Name is required', 'VALIDATION');
  const category = await Category.create({
    userId: req.userId,
    name: name.trim(),
    icon,
    color,
    kind,
  });
  res.status(201).json(category);
}

export async function update(req, res) {
  const category = await Category.findOne({ _id: req.params.id, userId: req.userId });
  if (!category) throw new ApiError(404, 'Category not found', 'NOT_FOUND');
  const body = req.body || {};
  if (typeof body.name === 'string' && body.name.trim()) category.name = body.name.trim();
  if (typeof body.icon === 'string') category.icon = body.icon;
  if (typeof body.color === 'string') category.color = body.color;
  if (body.kind) category.kind = body.kind;
  if (typeof body.isArchived === 'boolean') category.isArchived = body.isArchived;
  await category.save();
  res.json(category);
}

export async function remove(req, res) {
  if (await Transaction.exists({ categoryId: req.params.id, userId: req.userId })) {
    throw new ApiError(
      409,
      'This category has transactions — archive it instead, or move them first',
      'IN_USE'
    );
  }
  const category = await Category.findOneAndDelete({ _id: req.params.id, userId: req.userId });
  if (!category) throw new ApiError(404, 'Category not found', 'NOT_FOUND');
  res.json({ ok: true });
}
