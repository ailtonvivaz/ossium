/**
 * Validated environment variables
 * Fails fast at import time if required variables are missing
 */

function getRequiredEnvVar(key: string, context: string): string {
    const value = process.env[key];
    if (!value) {
        throw new Error(
            `Missing required environment variable: ${key}. ` +
            `This is required for ${context}. ` +
            `Please set it in your .env file or deployment environment.`
        );
    }
    return value;
}

// Validate CRON_SECRET (required in production for cron job authentication)
export const CRON_SECRET = process.env.NODE_ENV === 'production'
    ? getRequiredEnvVar('CRON_SECRET', 'cron job authentication')
    : process.env.CRON_SECRET || 'dev-cron-secret';

// Cloudinary configuration for image storage (forum images, etc.)
// Required in production. In dev, can be empty (forum image upload will fail gracefully if not set).
export const CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || '';
export const CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || '';
export const CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || '';

if (process.env.NODE_ENV === 'production') {
  if (!CLOUDINARY_CLOUD_NAME) {
    throw new Error('Missing required environment variable: CLOUDINARY_CLOUD_NAME. This is required for Cloudinary image storage. Please set it in your .env file or deployment environment.');
  }
  if (!CLOUDINARY_API_KEY) {
    throw new Error('Missing required environment variable: CLOUDINARY_API_KEY. This is required for Cloudinary image storage.');
  }
  if (!CLOUDINARY_API_SECRET) {
    throw new Error('Missing required environment variable: CLOUDINARY_API_SECRET. This is required for Cloudinary image storage.');
  }
}
