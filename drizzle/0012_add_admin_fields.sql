-- Add admin functionality and premium grant tracking
ALTER TABLE "user" ADD COLUMN "is_admin" boolean DEFAULT false NOT NULL;
ALTER TABLE "user" ADD COLUMN "premium_granted_by" text;

-- Create admin audit log table for security tracking
CREATE TABLE IF NOT EXISTS "admin_audit_log" (
  "id" text PRIMARY KEY,
  "admin_id" text NOT NULL,
  "target_user_id" text NOT NULL,
  "action" text NOT NULL,
  "details" text,
  "ip_address" text,
  "user_agent" text,
  "created_at" timestamp DEFAULT now() NOT NULL
);

-- Add index for faster admin log queries
CREATE INDEX IF NOT EXISTS "admin_audit_log_admin_id_idx" ON "admin_audit_log" ("admin_id");
CREATE INDEX IF NOT EXISTS "admin_audit_log_target_user_id_idx" ON "admin_audit_log" ("target_user_id");
CREATE INDEX IF NOT EXISTS "admin_audit_log_created_at_idx" ON "admin_audit_log" ("created_at");
