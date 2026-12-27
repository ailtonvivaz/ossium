CREATE TABLE "calendar_event" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"short_description" text,
	"description" text,
	"event_type" text DEFAULT 'other' NOT NULL,
	"organization" text,
	"banner_url" text,
	"start_date" timestamp NOT NULL,
	"end_date" timestamp NOT NULL,
	"start_time" text,
	"end_time" text,
	"official_url" text,
	"location" text,
	"mode" text,
	"tags" text,
	"is_important" boolean DEFAULT false NOT NULL,
	"is_published" boolean DEFAULT true NOT NULL,
	"is_admin_event" boolean DEFAULT false NOT NULL,
	"user_id" text,
	"created_by" text,
	"color" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "calendar_event_reminder" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"event_id" text NOT NULL,
	"reminder_value" integer NOT NULL,
	"reminder_unit" text DEFAULT 'minutes' NOT NULL,
	"scheduled_at" timestamp NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"sent_at" timestamp,
	"last_attempt_at" timestamp,
	"failure_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_event" ADD CONSTRAINT "calendar_event_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_event_reminder" ADD CONSTRAINT "calendar_event_reminder_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calendar_event_reminder" ADD CONSTRAINT "calendar_event_reminder_event_id_calendar_event_id_fk" FOREIGN KEY ("event_id") REFERENCES "public"."calendar_event"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "calendar_event_start_date_idx" ON "calendar_event" USING btree ("start_date");--> statement-breakpoint
CREATE INDEX "calendar_event_end_date_idx" ON "calendar_event" USING btree ("end_date");--> statement-breakpoint
CREATE INDEX "calendar_event_user_id_idx" ON "calendar_event" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "calendar_event_type_idx" ON "calendar_event" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "calendar_event_status_idx" ON "calendar_event" USING btree ("status");--> statement-breakpoint
CREATE INDEX "calendar_event_reminder_user_id_idx" ON "calendar_event_reminder" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "calendar_event_reminder_event_id_idx" ON "calendar_event_reminder" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "calendar_event_reminder_status_idx" ON "calendar_event_reminder" USING btree ("status");--> statement-breakpoint
CREATE INDEX "calendar_event_reminder_scheduled_at_idx" ON "calendar_event_reminder" USING btree ("scheduled_at");--> statement-breakpoint
ALTER TABLE "subscriptions" ADD CONSTRAINT "subscriptions_dodopay_subscription_id_unique" UNIQUE("dodopay_subscription_id");