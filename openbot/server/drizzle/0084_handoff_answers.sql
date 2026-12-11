CREATE TABLE "handoff_answers" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_user_id" text NOT NULL,
	"thread_id" text NOT NULL,
	"hop_key" text NOT NULL,
	"asker_bot_id" text NOT NULL,
	"member_bot_id" text NOT NULL,
	"answer" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "handoff_answers" ADD CONSTRAINT "handoff_answers_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "handoff_answers_thread_idx" ON "handoff_answers" USING btree ("owner_user_id","thread_id");--> statement-breakpoint
CREATE UNIQUE INDEX "handoff_answers_once" ON "handoff_answers" USING btree ("owner_user_id","thread_id","hop_key");