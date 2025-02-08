ALTER TABLE "multyxsite_deployment" RENAME COLUMN "instance_id" TO "build_id";--> statement-breakpoint
ALTER TABLE "multyxsite_account" ALTER COLUMN "user_id" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_account" ALTER COLUMN "type" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_account" ALTER COLUMN "provider" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_account" ALTER COLUMN "provider_account_id" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_account" ALTER COLUMN "token_type" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_account" ALTER COLUMN "scope" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_account" ALTER COLUMN "session_state" SET DATA TYPE varchar(256);--> statement-breakpoint
/* 
    Unfortunately in current drizzle-kit version we can't automatically get name for primary key.
    We are working on making it available!

    Meanwhile you can:
        1. Check pk name in your database, by running
            SELECT constraint_name FROM information_schema.table_constraints
            WHERE table_schema = 'public'
                AND table_name = 'multyxsite_deployment'
                AND constraint_type = 'PRIMARY KEY';
        2. Uncomment code below and paste pk name manually
        
    Hope to release this update as soon as possible
*/

-- ALTER TABLE "multyxsite_deployment" DROP CONSTRAINT "<constraint_name>";--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD PRIMARY KEY ("game_id");--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ALTER COLUMN "game_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ALTER COLUMN "created_by" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_game" ALTER COLUMN "created_by" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_session" ALTER COLUMN "session_token" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_session" ALTER COLUMN "user_id" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_user" ALTER COLUMN "id" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_user" ALTER COLUMN "name" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_user" ALTER COLUMN "email" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_user" ALTER COLUMN "image" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_user" ALTER COLUMN "display_name" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_verification_token" ALTER COLUMN "identifier" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_verification_token" ALTER COLUMN "token" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_workspace" ALTER COLUMN "created_by" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "status" "status" NOT NULL;--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "players" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "ip_address" varchar(128);--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "region" varchar(32) NOT NULL;--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "deployment_arn" varchar(512);--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" DROP COLUMN IF EXISTS "public_ip";--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" DROP COLUMN IF EXISTS "running";--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" DROP COLUMN IF EXISTS "public";--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" DROP COLUMN IF EXISTS "instanceType";