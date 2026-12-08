CREATE TABLE "paper_ledger" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_user_id" text NOT NULL,
	"member_bot_id" text NOT NULL,
	"status" text NOT NULL,
	"refusal" text,
	"instrument" text NOT NULL,
	"side" text NOT NULL,
	"quantity" double precision NOT NULL,
	"decided_at" timestamp with time zone NOT NULL,
	"observed_price" double precision,
	"observed_at" timestamp with time zone,
	"fill_price" double precision,
	"slippage_rate" double precision,
	"fee_rate" double precision,
	"fee" double precision,
	"notional" double precision,
	"decision_note" text DEFAULT '' NOT NULL,
	"inputs" jsonb DEFAULT '{"lines":[]}'::jsonb NOT NULL,
	"model" text,
	"engine" text,
	"answered_by_note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "paper_ledger" ADD CONSTRAINT "paper_ledger_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "paper_ledger_person_idx" ON "paper_ledger" USING btree ("owner_user_id","member_bot_id","decided_at");