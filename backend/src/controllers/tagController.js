import Tag from '../models/Tag.js';
import Transaction from '../models/Transaction.js';
import { ApiError } from '../middleware/errorHandler.js';

export async function list(req, res) {
  const filter = req.query.includeArchived === 'true' ? {} : { isArchived: false };
  const tags = await Tag.find(filter).sort({ name: 1 });
  res.json(tags);
}

export async function create(req, res) {
  const { name } = req.body || {};
  if (!name?.trim()) throw new ApiError(400, 'Name is required', 'VALIDATION');
  const tag = await Tag.create({ name: name.trim() });
  res.status(201).json(tag);
}

export async function update(req, res) {
  const tag = await Tag.findById(req.params.id);
  if (!tag) throw new ApiError(404, 'Tag not found', 'NOT_FOUND');
  const body = req.body || {};
  if (typeof body.name === 'string' && body.name.trim()) tag.name = body.name.trim();
  if (typeof body.isArchived === 'boolean') tag.isArchived = body.isArchived;
  await tag.save();
  res.json(tag);
}

export async function remove(req, res) {
  const tag = await Tag.findByIdAndDelete(req.params.id);
  if (!tag) throw new ApiError(404, 'Tag not found', 'NOT_FOUND');
  // Transactions keep their other tags.
  await Transaction.updateMany({ tagIds: tag._id }, { $pull: { tagIds: tag._id } });
  res.json({ ok: true });
}
