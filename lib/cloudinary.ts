import { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } from './env';

type Transformation = { width?: number; height?: number; crop?: string; gravity?: string; quality?: string };
const transformKeys = { width: 'w', height: 'h', crop: 'c', gravity: 'g', quality: 'q' };

async function signedRequest(action: string, params: Record<string, string>, file?: string) {
  const values = { ...params, timestamp: String(Math.floor(Date.now() / 1000)) };
  const signing = Object.entries(values).sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`).join('&') + CLOUDINARY_API_SECRET;
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(signing));
  const signature = Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('');
  const body = new FormData();
  for (const [key, value] of Object.entries(values)) body.set(key, value);
  body.set('api_key', CLOUDINARY_API_KEY);
  body.set('signature', signature);
  if (file) body.set('file', file);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(CLOUDINARY_CLOUD_NAME)}/image/${action}`, {
    method: 'POST', body, signal: AbortSignal.timeout(30_000),
  });
  const result = await response.json() as { secure_url: string; public_id: string; result?: string; error?: { message: string } };
  if (!response.ok || result.error) throw new Error(`Cloudinary: ${result.error?.message || response.status}`);
  return result;
}

// Preserve existing upload/delete behavior using the signed HTTPS API.
const cloudinary = {
  uploader: {
    upload(file: string, options: { folder: string; public_id: string; resource_type: string; transformation: Transformation[] }) {
      const transformation = options.transformation.map(t => Object.entries(t)
        .map(([key, value]) => `${transformKeys[key as keyof Transformation]}_${value}`).join(',')).join('/');
      return signedRequest('upload', { folder: options.folder, public_id: options.public_id, transformation }, file);
    },
    destroy(public_id: string, _options?: { resource_type: string }) {
      return signedRequest('destroy', { public_id });
    },
  },
};

export default cloudinary;

/**
 * Helper to extract public_id from a Cloudinary URL for deletion.
 * Example URL: https://res.cloudinary.com/<cloud>/image/upload/v1234567890/forum-images/abc123.jpg
 * Returns: forum-images/abc123
 */
export function getCloudinaryPublicId(url: string): string | null {
  if (!url || !url.includes('cloudinary.com')) {
    return null;
  }
  // Match the part after /upload/ (optionally with version) up to the extension
  const match = url.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.[^/.]+)?$/);
  return match ? match[1] : null;
}
