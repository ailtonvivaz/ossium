-- GitHub comment ids exceed Postgres integer range; store as text.
ALTER TABLE "bot_activity_log"
  ALTER COLUMN "github_comment_id" TYPE text
  USING CASE
    WHEN "github_comment_id" IS NULL THEN NULL
    ELSE "github_comment_id"::text
  END;
