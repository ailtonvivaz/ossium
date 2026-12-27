-- User bookmarks for OSS repositories (Top OSS / repo detail)
CREATE TABLE IF NOT EXISTS "oss_repo_bookmark" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
  "repo_full_name" text NOT NULL,
  "repo_owner" text NOT NULL,
  "repo_name" text NOT NULL,
  "description" text,
  "language" text,
  "stargazers_count" integer,
  "logo_url" text,
  "html_url" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "oss_repo_bookmark_user_repo_uidx"
  ON "oss_repo_bookmark" ("user_id", "repo_full_name");
