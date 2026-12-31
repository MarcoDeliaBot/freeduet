CREATE TABLE "removed_skill_grants" (
	"agent_id" text NOT NULL,
	"skill_slug" text NOT NULL,
	"removed_by" text NOT NULL,
	"removed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "removed_skill_grants_agent_id_skill_slug_pk" PRIMARY KEY("agent_id","skill_slug")
);
--> statement-breakpoint
ALTER TABLE "removed_skill_grants" ADD CONSTRAINT "removed_skill_grants_agent_id_agents_id_fk" FOREIGN KEY ("agent_id") REFERENCES "public"."agents"("id") ON DELETE cascade ON UPDATE no action;