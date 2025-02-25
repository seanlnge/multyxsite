CREATE TABLE IF NOT EXISTS "multyxsite_creator" (
	"id" varchar(256),
	"setup" boolean DEFAULT false,
	"join_date" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "multyxsite_user" ADD COLUMN "creator_id" varchar(256);--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "multyxsite_creator" ADD CONSTRAINT "multyxsite_creator_id_multyxsite_user_id_fk" FOREIGN KEY ("id") REFERENCES "public"."multyxsite_user"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
