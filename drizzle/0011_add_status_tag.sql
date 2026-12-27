-- Add status_tag to user profile
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "status_tag" text;