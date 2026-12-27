-- Calendar and advertising were removed at the owner's request.
-- Back up these three tables before applying: this migration deletes their data.
-- No schema changes run as part of application builds or deployments.
DROP TABLE IF EXISTS "calendar_event_reminder";
--> statement-breakpoint
DROP TABLE IF EXISTS "calendar_event";
--> statement-breakpoint
DROP TABLE IF EXISTS "site_ad";
