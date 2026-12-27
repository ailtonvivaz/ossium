CREATE TABLE IF NOT EXISTS "bot_activity_log" (
	"id" text PRIMARY KEY NOT NULL,
	"installation_id" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"event_type" text,
	"github_event" text,
	"github_username" text,
	"issue_number" integer,
	"pr_number" integer,
	"title" text,
	"message_body" text,
	"github_comment_id" text,
	"target_url" text,
	"delivery_id" text,
	"skip_reason" text,
	"error_message" text,
	"meta" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bot_activity_log" ADD CONSTRAINT "bot_activity_log_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "bot_activity_log_install_created_idx" ON "bot_activity_log" ("installation_id", "created_at");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "bot_activity_log_install_status_idx" ON "bot_activity_log" ("installation_id", "status");
