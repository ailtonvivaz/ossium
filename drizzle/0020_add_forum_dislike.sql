CREATE TABLE IF NOT EXISTS "forum_dislike" (
	"id" text PRIMARY KEY NOT NULL,
	"post_id" text NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "forum_dislike_post_id_forum_post_id_fk" FOREIGN KEY ("post_id") REFERENCES "forum_post"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "forum_dislike_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE cascade ON UPDATE no action
);
--> statement-breakpoint
