CREATE TABLE "issue_watch_rule" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "name" text NOT NULL,
  "type" text NOT NULL,
  "github_orgs" text,
  "org_operator" text DEFAULT 'OR' NOT NULL,
  "technologies" text,
  "tech_operator" text DEFAULT 'OR' NOT NULL,
  "labels" text,
  "label_operator" text DEFAULT 'AND' NOT NULL,
  "exclude_labels" text,
  "min_stars" integer,
  "notify_in_app" boolean DEFAULT true NOT NULL,
  "notify_email" boolean DEFAULT false NOT NULL,
  "digest_frequency" text DEFAULT 'instant' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "last_checked_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE "issue_alert" (
  "id" text PRIMARY KEY NOT NULL,
  "watch_rule_id" text NOT NULL REFERENCES "issue_watch_rule"("id") ON DELETE CASCADE,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "repo_owner" text NOT NULL,
  "repo_name" text NOT NULL,
  "issue_number" integer NOT NULL,
  "issue_title" text NOT NULL,
  "issue_url" text NOT NULL,
  "issue_body" text,
  "labels" text,
  "repo_stars" integer,
  "repo_language" text,
  "is_read" boolean DEFAULT false NOT NULL,
  "is_bookmarked" boolean DEFAULT false NOT NULL,
  "notified_at" timestamp,
  "email_sent" boolean DEFAULT false NOT NULL,
  "issue_created_at" timestamp NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX "idx_issue_alert_user_id" ON "issue_alert"("user_id");
CREATE INDEX "idx_issue_alert_is_read" ON "issue_alert"("is_read");
CREATE INDEX "idx_issue_watch_rule_user_id" ON "issue_watch_rule"("user_id");
CREATE INDEX "idx_issue_watch_rule_is_active" ON "issue_watch_rule"("is_active");
