CREATE TABLE IF NOT EXISTS "bot_installation" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"repo_full_name" text NOT NULL,
	"repo_owner" text NOT NULL,
	"repo_name" text NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"maintainer_name" text,
	"webhook_id" integer,
	"webhook_secret" text NOT NULL,
	"github_app_installation_id" integer,
	"last_event_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "bot_message_template" (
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
CREATE TABLE IF NOT EXISTS "bot_event_config" (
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
CREATE TABLE IF NOT EXISTS "bot_custom_command" (
	"id" text PRIMARY KEY NOT NULL,
	"installation_id" text NOT NULL,
	"name" text NOT NULL,
	"response" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "bot_contributor" (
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
CREATE TABLE IF NOT EXISTS "bot_processed_delivery" (
	"id" text PRIMARY KEY NOT NULL,
	"delivery_id" text NOT NULL,
	"installation_id" text,
	"event_name" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "bot_processed_delivery_delivery_id_unique" UNIQUE("delivery_id")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bot_installation" ADD CONSTRAINT "bot_installation_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bot_message_template" ADD CONSTRAINT "bot_message_template_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bot_event_config" ADD CONSTRAINT "bot_event_config_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bot_event_config" ADD CONSTRAINT "bot_event_config_template_id_bot_message_template_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."bot_message_template"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bot_custom_command" ADD CONSTRAINT "bot_custom_command_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bot_contributor" ADD CONSTRAINT "bot_contributor_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "bot_processed_delivery" ADD CONSTRAINT "bot_processed_delivery_installation_id_bot_installation_id_fk" FOREIGN KEY ("installation_id") REFERENCES "public"."bot_installation"("id") ON DELETE set null ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "bot_installation_repo_full_name_uidx" ON "bot_installation" ("repo_full_name");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "bot_event_config_install_event_uidx" ON "bot_event_config" ("installation_id", "event_type");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "bot_custom_command_install_name_uidx" ON "bot_custom_command" ("installation_id", "name");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "bot_contributor_install_user_uidx" ON "bot_contributor" ("installation_id", "github_username");
