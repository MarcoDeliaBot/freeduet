-- D479: delete a conversation for good.
--
-- `freeduet_forgotten_threads` holds the ids (never any text) of threads that were deleted for good, for two
-- reasons: a browser tab left open must not write the conversation back under the same id, and the files
-- agent-freeduet keeps by thread are removed after the database transaction, again and again until it says so.
--
-- `freeduet_hop_threads` ties the thread a member works in for another member to the conversation that asked,
-- so that deleting the conversation finds it.

CREATE TABLE "freeduet_forgotten_threads" (
	"thread_id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"forgotten_at" timestamp with time zone DEFAULT now() NOT NULL,
	"files_removed_at" timestamp with time zone
);
--> statement-breakpoint

CREATE INDEX "freeduet_forgotten_threads_pending_idx" ON "freeduet_forgotten_threads" ("forgotten_at") WHERE "files_removed_at" IS NULL;
--> statement-breakpoint

CREATE TABLE "freeduet_hop_threads" (
	"thread_id" text PRIMARY KEY NOT NULL,
	"asked_thread_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint

CREATE INDEX "freeduet_hop_threads_asked_idx" ON "freeduet_hop_threads" ("asked_thread_id");
