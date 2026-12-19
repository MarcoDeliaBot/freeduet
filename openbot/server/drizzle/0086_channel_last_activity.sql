ALTER TABLE "channels" ADD COLUMN "last_activity_at" timestamp with time zone;--> statement-breakpoint
UPDATE "channels" SET "last_activity_at" = "last_message_at" WHERE "last_message_at" IS NOT NULL;
