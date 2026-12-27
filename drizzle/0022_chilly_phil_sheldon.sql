CREATE TABLE "analysis_request" (
	"id" text PRIMARY KEY NOT NULL,
	"ip" text NOT NULL,
	"repo_url" text NOT NULL,
	"user_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_activity_log" (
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
CREATE TABLE "bot_contributor" (
	"id" text PRIMARY KEY NOT NULL,
	"installation_id" text NOT NULL,
	"github_username" text NOT NULL,
	"first_issue_at" timestamp,
	"first_pr_at" timestamp,
	"first_contribution_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_custom_command" (
	"id" text PRIMARY KEY NOT NULL,
	"installation_id" text NOT NULL,
	"name" text NOT NULL,
	"response" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_event_config" (
	"id" text PRIMARY KEY NOT NULL,
	"installation_id" text NOT NULL,
	"event_type" text NOT NULL,
	"category" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"template_id" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_installation" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"repo_full_name" text NOT NULL,
	"repo_owner" text NOT NULL,
	"repo_name" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"maintainer_name" text,
	"installer_github_login" text,
	"webhook_id" integer,
	"webhook_secret" text NOT NULL,
	"github_app_installation_id" integer,
	"last_event_at" timestamp,
	"last_token_error" text,
	"last_token_error_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "bot_installation_repo_full_name_unique" UNIQUE("repo_full_name")
);
--> statement-breakpoint
CREATE TABLE "bot_message_template" (
	"id" text PRIMARY KEY NOT NULL,
	"installation_id" text NOT NULL,
	"name" text NOT NULL,
	"content" text NOT NULL,
	"event_type" text,
	"mentions" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "bot_processed_delivery" (
	"id" text PRIMARY KEY NOT NULL,
	"delivery_id" text NOT NULL,
	"installation_id" text,
	"event_name" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "bot_processed_delivery_delivery_id_unique" UNIQUE("delivery_id")
);
--> statement-breakpoint
CREATE TABLE "claimed_project" (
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
CREATE TABLE "custom_timeline" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "custom_timeline_repo" (
	"id" text PRIMARY KEY NOT NULL,
	"timeline_id" text NOT NULL,
	"repo_full_name" text NOT NULL,
	"repo_owner" text NOT NULL,
	"repo_name" text NOT NULL,
	"description" text,
	"language" text,
	"stargazers_count" integer,
	"logo_url" text,
	"html_url" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "marketplace_job" (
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
CREATE TABLE "oss_repo_bookmark" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"repo_full_name" text NOT NULL,
	"repo_owner" text NOT NULL,
	"repo_name" text NOT NULL,
	"description" text,
	"language" text,
	"stargazers_count" integer,
	"logo_url" text,
	"html_url" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "oss_submission" (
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
--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN "device_label" text;--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN "location" text;--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN "revoked_at" timestamp;--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN "last_active_at" timestamp;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "email_product_updates" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "bot_activity_log" ADD CONSTRAINT "bot_activity_log_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bot_contributor" ADD CONSTRAINT "bot_contributor_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bot_custom_command" ADD CONSTRAINT "bot_custom_command_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bot_event_config" ADD CONSTRAINT "bot_event_config_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bot_event_config" ADD CONSTRAINT "bot_event_config_template_id_bot_message_template_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."bot_message_template"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bot_installation" ADD CONSTRAINT "bot_installation_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bot_message_template" ADD CONSTRAINT "bot_message_template_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bot_processed_delivery" ADD CONSTRAINT "bot_processed_delivery_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "claimed_project" ADD CONSTRAINT "claimed_project_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "custom_timeline" ADD CONSTRAINT "custom_timeline_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "custom_timeline_repo" ADD CONSTRAINT "custom_timeline_repo_timeline_id_custom_timeline_id_fk" FOREIGN KEY ("timeline_id") REFERENCES "public"."custom_timeline"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "marketplace_job" ADD CONSTRAINT "marketplace_job_claimed_project_id_claimed_project_id_fk" FOREIGN KEY ("claimed_project_id") REFERENCES "public"."claimed_project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "marketplace_job" ADD CONSTRAINT "marketplace_job_posted_by_user_id_user_id_fk" FOREIGN KEY ("posted_by_user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "oss_repo_bookmark" ADD CONSTRAINT "oss_repo_bookmark_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "bot_contributor_install_user_uidx" ON "bot_contributor" USING btree ("installation_id","github_username");--> statement-breakpoint
CREATE UNIQUE INDEX "bot_custom_command_install_name_uidx" ON "bot_custom_command" USING btree ("installation_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "bot_event_config_install_event_uidx" ON "bot_event_config" USING btree ("installation_id","event_type");--> statement-breakpoint
CREATE UNIQUE INDEX "custom_timeline_user_name_uidx" ON "custom_timeline" USING btree ("user_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "custom_timeline_repo_timeline_repo_uidx" ON "custom_timeline_repo" USING btree ("timeline_id","repo_full_name");--> statement-breakpoint
CREATE UNIQUE INDEX "oss_repo_bookmark_user_repo_uidx" ON "oss_repo_bookmark" USING btree ("user_id","repo_full_name");