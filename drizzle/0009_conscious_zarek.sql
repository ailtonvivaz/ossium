ALTER TABLE "subscriptions" DROP CONSTRAINT "subscriptions_payment_id_payments_id_fk";
--> statement-breakpoint
ALTER TABLE "subscriptions" ADD COLUMN "dodopay_subscription_id" text;