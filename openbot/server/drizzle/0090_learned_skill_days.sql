CREATE TABLE "learned_skill_days" (
	"owner_user_id" text PRIMARY KEY NOT NULL,
	"day" text,
	"run_id" text,
	"shown" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"named" jsonb,
	"candidate_day" text,
	"refusals" integer DEFAULT 0 NOT NULL,
	"retry_day" text,
	"retry_version_id" text
);
--> statement-breakpoint
CREATE TABLE "learned_skill_kinds" (
	"owner_user_id" text NOT NULL,
	"kind_hash" text NOT NULL,
	"held_since" timestamp with time zone,
	"named_at" timestamp with time zone,
	CONSTRAINT "learned_skill_kinds_owner_user_id_kind_hash_pk" PRIMARY KEY("owner_user_id","kind_hash")
);
--> statement-breakpoint
ALTER TABLE "learned_skill_days" ADD CONSTRAINT "learned_skill_days_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learned_skill_kinds" ADD CONSTRAINT "learned_skill_kinds_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;