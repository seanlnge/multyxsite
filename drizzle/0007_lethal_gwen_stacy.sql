ALTER TYPE "vcpu" ADD VALUE '0.125';--> statement-breakpoint
ALTER TYPE "vcpu" ADD VALUE '0.25';--> statement-breakpoint
ALTER TYPE "vcpu" ADD VALUE '0.5';--> statement-breakpoint
ALTER TYPE "vcpu" ADD VALUE '1';--> statement-breakpoint
ALTER TYPE "vcpu" ADD VALUE '2';--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "termination_minutes" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "max_players" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ADD COLUMN "force_sign_in" boolean NOT NULL;