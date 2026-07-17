import { Router } from 'express';
import multer from 'multer';
import { asyncHandler, ApiError } from '../middleware/errorHandler.js';
import { cloudinary, cloudinaryConfigured } from '../config/cloudinary.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype?.startsWith('image/')) cb(null, true);
    else cb(new ApiError(400, 'Only images are allowed', 'VALIDATION'));
  },
});

const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'chassets/receipts',
        resource_type: 'image',
        transformation: [{ width: 1600, height: 1600, crop: 'limit', quality: 'auto' }],
      },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });

router.post(
  '/receipt',
  upload.single('file'),
  asyncHandler(async (req, res) => {
    if (!cloudinaryConfigured) {
      throw new ApiError(503, 'Receipt uploads are not configured yet', 'NOT_CONFIGURED');
    }
    if (!req.file) throw new ApiError(400, 'No file uploaded', 'VALIDATION');
    const result = await uploadToCloudinary(req.file.buffer);
    res.status(201).json({ url: result.secure_url, publicId: result.public_id });
  })
);

export default router;
