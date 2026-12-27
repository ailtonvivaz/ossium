-- Add indexes for better query performance
-- 
-- IMPORTANT: This migration uses CREATE INDEX CONCURRENTLY to avoid blocking
-- table locks in production. CONCURRENTLY cannot run inside a transaction block.
-- 
-- DEPLOYMENT INSTRUCTIONS:
-- 1. These statements MUST be executed outside of a transaction
-- 2. If your migration tool automatically wraps migrations in transactions,
--    run these statements manually during a maintenance window:
--    psql -d your_database -f 0015_add_performance_indexes.sql
-- 3. Or configure your migration runner to disable transactions for this file
-- 4. Each CONCURRENTLY operation may take longer but won't block writes
--
-- Note: IF NOT EXISTS is not supported with CONCURRENTLY in PostgreSQL < 9.5
-- We handle this by attempting to create and ignoring errors if index exists

-- User table indexes for frequently searched fields
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_github_username ON "user"("github_username") WHERE "github_username" IS NOT NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_github_connected ON "user"("github_connected") WHERE "github_connected" = true;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_email ON "user"("email");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_is_premium ON "user"("is_premium") WHERE "is_premium" = true;

-- UserStats table indexes for leaderboard and contributor queries
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_stats_contribution_score ON "user_stats"("contribution_score" DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_stats_user_id ON "user_stats"("user_id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_stats_github_username ON "user_stats"("github_username");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_stats_last_synced ON "user_stats"("last_synced_at" DESC);

-- TrackedPR table indexes for validation and user queries
-- TODO: Monitor usage of idx_tracked_pr_is_valid over time to ensure it provides value
-- Note: state column index removed as it's not used in WHERE filters (low-value)
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_pr_user_id ON "tracked_pr"("user_id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_pr_is_valid ON "tracked_pr"("is_valid_for_leaderboard");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_pr_user_valid ON "tracked_pr"("user_id", "is_valid_for_leaderboard");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_pr_created_at ON "tracked_pr"("created_at" DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_pr_repo ON "tracked_pr"("repo_owner", "repo_name");

-- TrackedIssue table indexes for dashboard queries
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_issue_user_id ON "tracked_issue"("user_id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_issue_state ON "tracked_issue"("state");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_issue_user_state ON "tracked_issue"("user_id", "state");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_issue_created_at ON "tracked_issue"("created_at" DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_issue_repo ON "tracked_issue"("repo_owner", "repo_name");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_issue_last_activity ON "tracked_issue"("latest_activity_at" DESC);

-- Account table indexes for auth lookups
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_account_user_id ON "account"("user_id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_account_provider_id ON "account"("provider_id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_account_user_provider ON "account"("user_id", "provider_id");

-- Session table indexes for auth
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_session_user_id ON "session"("user_id");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_session_expires_at ON "session"("expires_at");

-- Organization table indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_organization_user_id ON "organization"("user_id");

-- BountyIssue table indexes
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_bounty_issue_status ON "bounty_issue"("status");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_bounty_issue_created_by ON "bounty_issue"("created_by");
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_bounty_issue_claimed_by ON "bounty_issue"("claimed_by") WHERE "claimed_by" IS NOT NULL;
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_bounty_issue_repo ON "bounty_issue"("repo_owner", "repo_name");

-- Composite indexes for common query patterns
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_stats_composite ON "user_stats"("contribution_score" DESC, "last_synced_at" DESC);
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_tracked_pr_composite ON "tracked_pr"("user_id", "is_valid_for_leaderboard", "created_at" DESC);
