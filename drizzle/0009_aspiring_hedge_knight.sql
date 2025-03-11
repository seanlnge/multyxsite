DO $$ BEGIN
 CREATE TYPE "public"."checkout_status" AS ENUM('open', 'complete', 'canceled');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "multyxsite_checkout_session" (
	"checkout_id" varchar(128) PRIMARY KEY NOT NULL,
	"status" "checkout_status" NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "multyxsite_checkout_session_checkout_id_unique" UNIQUE("checkout_id")
);
--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" RENAME COLUMN "client_file_nonce" TO "client_folder_hash";--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ALTER COLUMN "client_folder_hash" SET DATA TYPE varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_creator" ADD COLUMN "description" varchar(2048) DEFAULT 'Hello! Welcome to Multyx. This is my description.';--> statement-breakpoint
ALTER TABLE "multyxsite_creator" ADD COLUMN "github" varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_creator" ADD COLUMN "linkedin" varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_creator" ADD COLUMN "instagram" varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_creator" ADD COLUMN "twitter" varchar(256);--> statement-breakpoint
ALTER TABLE "multyxsite_creator" ADD COLUMN "website" varchar(1024);--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "server_folder_hash" varchar(256) NOT NULL;