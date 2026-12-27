-- Custom issue timelines: user-curated repo lists for scrolling open issues.
-- Free: 1 timeline · Premium: 5 · Max 7 repos per timeline.

CREATE TABLE IF NOT EXISTS "custom_timeline" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE cascade,
  "name" text NOT NULL,
  "description" text,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "custom_timeline_user_name_uidx"
  ON "custom_timeline" ("user_id", "name");

CREATE TABLE IF NOT EXISTS "custom_timeline_repo" (
  "id" text PRIMARY KEY NOT NULL,
  "timeline_id" text NOT NULL REFERENCES "custom_timeline"("id") ON DELETE cascade,
  "repo_full_name" text NOT NULL,
  "repo_owner" text NOT NULL,
  "repo_name" text NOT NULL,
  "description" text,
  "language" text,
  "stargazers_count" integer,
  "logo_url" text,
  "html_url" text,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS "custom_timeline_repo_timeline_repo_uidx"
  ON "custom_timeline_repo" ("timeline_id", "repo_full_name");
