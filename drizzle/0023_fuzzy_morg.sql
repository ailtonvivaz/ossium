CREATE TABLE "featured_project" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"logo" text,
	"url" text NOT NULL,
	"language" text,
	"stargazers_count" integer,
	"category" text,
	"topics" text,
	"html_url" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"delay_value" integer,
	"delay_unit" text,
	"display_duration_value" integer,
	"display_duration_unit" text,
	"campaign_start_at" timestamp,
	"campaign_end_at" timestamp,
	"duration_value" integer,
	"duration_unit" text,
	"rotation_interval_value" integer,
	"rotation_interval_unit" text,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_ad" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"logo" text NOT NULL,
	"description" text NOT NULL,
	"url" text NOT NULL,
	"cta_text" text DEFAULT 'Learn more' NOT NULL,
	"color" text NOT NULL,
	"after_repos" integer,
	"placements" text DEFAULT 'home' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"delay_value" integer,
	"delay_unit" text,
	"display_duration_value" integer,
	"display_duration_unit" text,
	"campaign_start_at" timestamp,
	"campaign_end_at" timestamp,
	"duration_value" integer,
	"duration_unit" text,
	"rotation_interval_value" integer,
	"rotation_interval_unit" text,
	"created_by" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP TABLE "sponsored_ad" CASCADE;--> statement-breakpoint
ALTER TABLE "featured_project" ADD CONSTRAINT "featured_project_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "site_ad" ADD CONSTRAINT "site_ad_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;