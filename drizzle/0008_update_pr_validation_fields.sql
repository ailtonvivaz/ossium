-- Migration: Update tracked_pr table with invalidReason and ensure isCreatedByUser exists
-- This migration ensures all necessary fields exist for PR validation

-- Add invalidReason if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tracked_pr' AND column_name = 'invalid_reason'
    ) THEN
        ALTER TABLE "tracked_pr" ADD COLUMN "invalid_reason" text;
    END IF;
END $$;

-- Add isCreatedByUser if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tracked_pr' AND column_name = 'is_created_by_user'
    ) THEN
        ALTER TABLE "tracked_pr" ADD COLUMN "is_created_by_user" boolean DEFAULT false NOT NULL;
    END IF;
END $$;

-- Add isValidForLeaderboard if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tracked_pr' AND column_name = 'is_valid_for_leaderboard'
    ) THEN
        ALTER TABLE "tracked_pr" ADD COLUMN "is_valid_for_leaderboard" boolean DEFAULT false NOT NULL;
    END IF;
END $$;

-- Update existing manually tracked PRs (those added through dashboard) to have isCreatedByUser = true
-- This is a one-time update for existing data
-- We assume PRs without lastSyncedAt were manually added
UPDATE "tracked_pr" 
SET "is_created_by_user" = true 
WHERE "last_synced_at" IS NULL AND "is_created_by_user" = false;
