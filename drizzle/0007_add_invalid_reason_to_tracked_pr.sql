-- Add invalid_reason field to tracked_pr table
ALTER TABLE "tracked_pr" ADD COLUMN "invalid_reason" text;