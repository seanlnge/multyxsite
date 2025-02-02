CREATE TABLE IF NOT EXISTS "multyxsite_deployment" (
	"instance_id" varchar(256) NOT NULL,
	"game_id" integer,
	"created_by" varchar(255) NOT NULL,
	"public_ip" varchar(256),
	"running" boolean NOT NULL,
	"public" boolean,
	"instanceType" varchar(256) NOT NULL,
	"s3bucket" varchar(256) NOT NULL,
	"s3key" varchar(256) NOT NULL,
	"start_time" timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
	"created_at" timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
	"updated_at" timestamp with time zone
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "multyxsite_deployment" ADD CONSTRAINT "multyxsite_deployment_game_id_multyxsite_game_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."multyxsite_game"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "multyxsite_deployment" ADD CONSTRAINT "multyxsite_deployment_created_by_multyxsite_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."multyxsite_user"("id") ON DELETE no action ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "multyxsite_user" DROP COLUMN IF EXISTS "user_created";--> statement-breakpoint
ALTER TABLE "multyxsite_user" ADD CONSTRAINT "multyxsite_user_email_unique" UNIQUE("email");