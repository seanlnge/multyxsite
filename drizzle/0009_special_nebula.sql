ALTER TABLE "multyxsite_game" ADD COLUMN "description" varchar(4096);--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" DROP COLUMN IF EXISTS "ip_address";--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" DROP COLUMN IF EXISTS "build_id";--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" DROP COLUMN IF EXISTS "deployment_arn";