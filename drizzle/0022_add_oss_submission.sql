CREATE TABLE IF NOT EXISTS "oss_submission" (
	"id" text PRIMARY KEY NOT NULL,
	"company" text NOT NULL,
	"repo" text NOT NULL,
	"logo" text,
	"override_logo" text DEFAULT 'no' NOT NULL,
	"email" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"rejection_reason" text,
	"reviewed_at" timestamp,
	"reviewed_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "oss_submission_status_idx" ON "oss_submission" ("status");
CREATE INDEX IF NOT EXISTS "oss_submission_repo_idx" ON "oss_submission" ("repo");
