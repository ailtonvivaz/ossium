import { Resend } from 'resend';

// Fail-fast validation for RESEND_API_KEY
function getResendApiKey(): string {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'Missing required environment variable: RESEND_API_KEY. ' +
        'This is required for email notifications in production. ' +
        'Please set it in your .env file or deployment environment.'
      );
    }
    console.warn('RESEND_API_KEY is not set. Email notifications will not work.');
    return 'dev-key'; // Placeholder for development
  }

  return apiKey;
}

export const resend = new Resend(getResendApiKey());

export const FROM_EMAIL = process.env.RESEND_FROM_EMAIL || 'help@mail.ossium.in';
