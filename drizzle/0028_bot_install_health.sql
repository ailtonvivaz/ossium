ALTER TABLE "bot_installation" ADD COLUMN IF NOT EXISTS "installer_github_login" text;
--> statement-breakpoint
ALTER TABLE "bot_installation" ADD COLUMN IF NOT EXISTS "last_token_error" text;
--> statement-breakpoint
ALTER TABLE "bot_installation" ADD COLUMN IF NOT EXISTS "last_token_error_at" timestamp;
