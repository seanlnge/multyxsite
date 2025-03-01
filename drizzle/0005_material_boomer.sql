ALTER TYPE "vcpu" ADD VALUE '4096';--> statement-breakpoint
ALTER TABLE "multyxsite_deployment" ALTER COLUMN "gbram" SET DATA TYPE varchar(16);