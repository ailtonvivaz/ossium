-- Prefer product updates emails for all existing and new users (default ON)
ALTER TABLE "user"
  ADD COLUMN IF NOT EXISTS "email_product_updates" boolean NOT NULL DEFAULT true;
