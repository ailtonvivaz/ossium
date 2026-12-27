CREATE TABLE "notification" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" text NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
  "title" text NOT NULL,
  "message" text NOT NULL,
  "type" text DEFAULT 'info' NOT NULL,
  "link" text,
  "is_read" boolean DEFAULT false NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE INDEX "idx_notification_user_id" ON "notification" ("user_id");
CREATE INDEX "idx_notification_is_read" ON "notification" ("is_read");
