-- Repo Analyzer daily usage tracking (privacy-first — no code stored)
CREATE TABLE IF NOT EXISTS "analysis_request" (
	"id" text PRIMARY KEY NOT NULL,
	"ip" text NOT NULL,
	"repo_url" text NOT NULL,
	"user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "analysis_request_user_created_idx"
	ON "analysis_request" ("user_id", "created_at");

CREATE INDEX IF NOT EXISTS "analysis_request_ip_created_idx"
	ON "analysis_request" ("ip", "created_at");
