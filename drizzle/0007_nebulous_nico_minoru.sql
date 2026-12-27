ALTER TABLE "tracked_pr" ADD COLUMN "is_valid_for_leaderboard" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "tracked_pr" ADD COLUMN "invalid_reason" text;