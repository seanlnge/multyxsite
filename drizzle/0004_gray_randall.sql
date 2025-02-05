CREATE TABLE IF NOT EXISTS "multyxsite_workspace" (
	"game_id" integer NOT NULL,
	"created_by" varchar(255) NOT NULL,
	"server_files" json NOT NULL,
	"client_files" json NOT NULL
);
--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD PRIMARY KEY ("instance_id");--> statement-breakpoint
ALTER TABLE "multyxsite_game" ADD COLUMN "github_repo" varchar(1024);--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "multyxsite_workspace" ADD CONSTRAINT "multyxsite_workspace_game_id_multyxsite_game_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."multyxsite_game"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "multyxsite_workspace" ADD CONSTRAINT "multyxsite_workspace_created_by_multyxsite_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."multyxsite_user"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
