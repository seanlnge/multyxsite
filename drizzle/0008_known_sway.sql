ALTER TYPE "status" ADD VALUE 'failed';--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" DROP COLUMN IF EXISTS "players";