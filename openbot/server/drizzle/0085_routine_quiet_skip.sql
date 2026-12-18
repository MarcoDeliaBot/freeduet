ALTER TYPE "public"."routine_run_status" ADD VALUE 'skipped_quiet';--> statement-breakpoint
ALTER TABLE "routines" ADD COLUMN "skip_when_quiet" boolean DEFAULT false NOT NULL;