-- Leaderboard Performance Indexes
-- Run with: pnpm db:migrate

-- Index on contribution_score for sorting (most important - used in ORDER BY)
CREATE INDEX IF NOT EXISTS idx_user_stats_contribution_score_desc ON user_stats (contribution_score DESC);

-- Index on merged_prs for 'prs' sort option
CREATE INDEX IF NOT EXISTS idx_user_stats_merged_prs_desc ON user_stats (merged_prs DESC);

-- Index on closed_issues for 'issues' sort option
CREATE INDEX IF NOT EXISTS idx_user_stats_closed_issues_desc ON user_stats (closed_issues DESC);

-- Index on total_commits for 'commits' sort option
CREATE INDEX IF NOT EXISTS idx_user_stats_total_commits_desc ON user_stats (total_commits DESC);

-- Index on last_synced_at for 'recent' sort option
CREATE INDEX IF NOT EXISTS idx_user_stats_last_synced_at_desc ON user_stats (last_synced_at DESC NULLS LAST);

-- Composite index for common leaderboard queries (filtering + sorting)
CREATE INDEX IF NOT EXISTS idx_user_stats_score_user_id ON user_stats (contribution_score DESC, user_id);

-- Index on github_username for search (ILIKE prefix search benefit)
CREATE INDEX IF NOT EXISTS idx_user_stats_github_username ON user_stats (github_username);

-- Index on user.location for country filter (used in WHERE clause)
CREATE INDEX IF NOT EXISTS idx_user_location ON user (location) WHERE location IS NOT NULL;

-- Composite index for user + userStats join optimization
CREATE INDEX IF NOT EXISTS idx_user_stats_user_id ON user_stats (user_id);

-- Covering index for the main leaderboard query (all selected fields)
-- This allows index-only scans for the most common query pattern
CREATE INDEX IF NOT EXISTS idx_user_stats_leaderboard_covering 
ON user_stats (contribution_score DESC) 
INCLUDE (user_id, github_username, total_prs, merged_prs, open_prs, closed_prs, 
          total_issues, closed_issues, open_issues, total_additions, total_deletions, 
          total_commits, last_synced_at);

-- Analyze tables to update statistics
ANALYZE user_stats;
ANALYZE user;