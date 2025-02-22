ALTER TABLE "multyxsite_user" ALTER COLUMN "email_verified" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "multyxsite_user" ADD COLUMN "join_date" timestamp with time zone DEFAULT now();