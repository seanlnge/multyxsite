DO $$ BEGIN
 CREATE TYPE "public"."status" AS ENUM('building', 'deploying', 'running', 'stopped');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
