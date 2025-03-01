ALTER TABLE "multyxsite_game" RENAME TO "multyxsite_space";--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" RENAME COLUMN "game_id" TO "space_id";--> statement-breakpoint
ALTER TABLE "multyxsite_workspace" RENAME COLUMN "game_id" TO "space_id";--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" DROP CONSTRAINT "multyxsite_deployment_game_id_multyxsite_game_id_fk";
--> statement-breakpoint
ALTER TABLE "multyxsite_space" DROP CONSTRAINT "multyxsite_game_created_by_multyxsite_creator_id_fk";
--> statement-breakpoint
ALTER TABLE "multyxsite_workspace" DROP CONSTRAINT "multyxsite_workspace_game_id_multyxsite_game_id_fk";
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "multyxsite_deployment" ADD CONSTRAINT "multyxsite_deployment_space_id_multyxsite_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."multyxsite_space"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "multyxsite_space" ADD CONSTRAINT "multyxsite_space_created_by_multyxsite_creator_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."multyxsite_creator"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "multyxsite_workspace" ADD CONSTRAINT "multyxsite_workspace_space_id_multyxsite_space_id_fk" FOREIGN KEY ("space_id") REFERENCES "public"."multyxsite_space"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
