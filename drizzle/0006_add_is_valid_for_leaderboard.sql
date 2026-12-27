-- Add isValidForLeaderboard field to tracked_pr table
ALTER TABLE "tracked_pr" ADD COLUMN "is_valid_for_leaderboard" boolean DEFAULT false NOT NULL;

