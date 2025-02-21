ALTER TABLE "multyxsite_game" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "multyxsite_game" ALTER COLUMN "updated_at" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "multyxsite_user" ALTER COLUMN "display_name" SET NOT NULL;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "display_name_index" ON "multyxsite_user" USING btree ("display_name");--> statement-breakpoint
ALTER TABLE "multyxsite_user" DROP COLUMN IF EXISTS "name";--> statement-breakpoint
ALTER TABLE "multyxsite_user" ADD CONSTRAINT "multyxsite_user_display_name_unique" UNIQUE("display_name");