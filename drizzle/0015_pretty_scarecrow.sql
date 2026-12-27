-- Incremental migration for GSoC features (gsocStage, gsocProgress, gsoc_proposal, gsoc_tip)
-- Pruned to avoid re-creating existing tables (snapshot drift fix). Safe to apply.
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "gsoc_stage" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "gsoc_progress" text;--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "gsoc_proposal" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"gsoc_org_slug" text NOT NULL,
	"gsoc_org_name" text,
	"year" integer,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"checklist_state" text,
	"is_public" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "gsoc_tip" (
	"id" text PRIMARY KEY NOT NULL,
	"gsoc_org_slug" text,
	"year" integer,
	"question" text NOT NULL,
	"answer" text NOT NULL,
	"submitted_by" text NOT NULL,
	"approved" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint

ALTER TABLE "gsoc_proposal" ADD CONSTRAINT IF NOT EXISTS "gsoc_proposal_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gsoc_tip" ADD CONSTRAINT IF NOT EXISTS "gsoc_tip_submitted_by_user_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;