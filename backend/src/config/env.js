import 'dotenv/config';

const isProd = process.env.NODE_ENV === 'production';

export const config = {
  isProd,
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/budget',
  jwtSecret: process.env.JWT_SECRET || (isProd ? '' : 'dev-secret-do-not-use-in-prod'),
  corsOrigin: process.env.CORS_ORIGIN || '',
  // Render sets RENDER_EXTERNAL_URL automatically; SELF_URL is a manual override.
  selfUrl: process.env.SELF_URL || process.env.RENDER_EXTERNAL_URL || '',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
  vapid: {
    publicKey: process.env.VAPID_PUBLIC_KEY || '',
    privateKey: process.env.VAPID_PRIVATE_KEY || '',
    subject: process.env.VAPID_SUBJECT || '',
  },
};

if (isProd && !config.jwtSecret) {
  throw new Error('JWT_SECRET is required in production');
}
