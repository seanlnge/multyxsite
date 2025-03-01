DO $$ BEGIN
 CREATE TYPE "public"."gbram" AS ENUM('512', '1024', '2048', '4096', '8192', '16384');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
DO $$ BEGIN
 CREATE TYPE "public"."vcpu" AS ENUM('256', '512', '1024', '2048');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
ALTER TABLE "multyxsite_creator" ADD COLUMN "deploy_tokens" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "vcpu" "vcpu" NOT NULL;--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "gbram" "gbram" NOT NULL;