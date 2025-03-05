ALTER TABLE "multyxsite_deployment" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ALTER COLUMN "updated_at" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "multyxsite_workspace" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;