ALTER TABLE "subscriptions" ADD COLUMN "plan_type" text;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "status" text;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "current_period_start" timestamp;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "dodopay_customer_id" text;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "cancel_at_period_end" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "cancelled_at" timestamp;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "dodopay_customer_id" text;--> statement-breakpoint
-- Prevent duplicate subscription rows on concurrent webhook redeliveries
CREATE UNIQUE INDEX IF NOT EXISTS "subscriptions_dodopay_subscription_id_unique" ON "subscriptions" USING btree ("dodopay_subscription_id");