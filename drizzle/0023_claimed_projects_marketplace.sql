CREATE TABLE IF NOT EXISTS "claimed_project" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"repo_full_name" text NOT NULL,
	"github_username" text NOT NULL,
	"verification_method" text NOT NULL,
	"status" text DEFAULT 'verified' NOT NULL,
	"claimed_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "claimed_project_repo_full_name_unique" UNIQUE("repo_full_name")
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "marketplace_job" (
	"id" text PRIMARY KEY NOT NULL,
	"claimed_project_id" text NOT NULL,
	"posted_by_user_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"company_name" text NOT NULL,
	"employment_type" text DEFAULT 'full-time' NOT NULL,
	"location" text,
	"is_remote" boolean DEFAULT true NOT NULL,
	"salary_min" integer,
	"salary_max" integer,
	"salary_currency" text DEFAULT 'USD',
	"skills" text,
	"contact_email" text,
	"contact_url" text,
	"apply_url" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "claimed_project" ADD CONSTRAINT "claimed_project_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "marketplace_job" ADD CONSTRAINT "marketplace_job_claimed_project_id_claimed_project_id_fk" FOREIGN KEY ("claimed_project_id") REFERENCES "public"."claimed_project"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "marketplace_job" ADD CONSTRAINT "marketplace_job_posted_by_user_id_user_id_fk" FOREIGN KEY ("posted_by_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "claimed_project_user_id_idx" ON "claimed_project" ("user_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "marketplace_job_status_idx" ON "marketplace_job" ("status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "marketplace_job_claimed_project_id_idx" ON "marketplace_job" ("claimed_project_id");
