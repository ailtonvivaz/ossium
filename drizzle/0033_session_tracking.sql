-- Add session tracking columns: device info, location, revocation, activity tracking

ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "device_label" text;
ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "location" text;
ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "revoked_at" timestamp;
ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "last_active_at" timestamp;
