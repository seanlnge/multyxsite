ALTER TABLE "multyxsite_workspace" ADD PRIMARY KEY ("game_id");--> statement-breakpoint
ALTER TABLE "multyxsite_workspace" ALTER COLUMN "server_files" SET DATA TYPE jsonb;--> statement-breakpoint
ALTER TABLE "multyxsite_workspace" ALTER COLUMN "client_files" SET DATA TYPE jsonb;