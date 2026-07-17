export class ApiError extends Error {
  constructor(status, message, code = 'ERROR', extra = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export function notFound(req, res) {
  res.status(404).json({ error: { message: 'Not found', code: 'NOT_FOUND' } });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res
      .status(err.status)
      .json({ error: { message: err.message, code: err.code, ...err.extra } });
  }
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: { message: err.message, code: 'VALIDATION' } });
  }
  if (err.name === 'CastError') {
    return res.status(400).json({ error: { message: 'Invalid id', code: 'BAD_ID' } });
  }
  if (err.code === 11000) {
    return res
      .status(409)
      .json({ error: { message: 'That name is already taken', code: 'DUPLICATE' } });
  }
  console.error(err);
  res.status(500).json({ error: { message: 'Something went wrong', code: 'INTERNAL' } });
}
