CREATE TABLE "removed_handoff_grants" (
	"agent_id" text NOT NULL,
	"ref" text NOT NULL,
	"removed_by" text NOT NULL,
	"removed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "removed_handoff_grants_agent_id_ref_pk" PRIMARY KEY("agent_id","ref")
);
