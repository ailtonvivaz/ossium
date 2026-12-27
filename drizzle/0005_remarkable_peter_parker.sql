ALTER TABLE "bounty_issue" DROP CONSTRAINT "bounty_issue_organization_id_organization_id_fk";
--> statement-breakpoint
ALTER TABLE "bounty_issue" ADD COLUMN "organization_website" text;--> statement-breakpoint
ALTER TABLE "bounty_issue" DROP COLUMN "organization_id";