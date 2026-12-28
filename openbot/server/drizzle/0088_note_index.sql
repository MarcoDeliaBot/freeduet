CREATE TABLE "note_index" (
	"owner_user_id" text NOT NULL,
	"member_bot_id" text NOT NULL,
	"note_id" text NOT NULL,
	"asked" text NOT NULL,
	"worked" text NOT NULL,
	"corrected" text NOT NULL,
	"noted_at" timestamp with time zone NOT NULL,
	"kind" text,
	CONSTRAINT "note_index_owner_user_id_member_bot_id_note_id_pk" PRIMARY KEY("owner_user_id","member_bot_id","note_id")
);
--> statement-breakpoint
ALTER TABLE "note_index" ADD CONSTRAINT "note_index_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "note_index_member_idx" ON "note_index" USING btree ("member_bot_id");--> statement-breakpoint
-- D446: a member that is deleted leaves no note in the index. A trigger, so that every path that marks a
-- profile deleted (the person's delete, the package retiring a member, the undo of a chat change) does it
-- in its own transaction.
CREATE FUNCTION note_index_forget_member() RETURNS trigger AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		DELETE FROM note_index WHERE member_bot_id = OLD.agent_id;
	ELSIF NEW.deleted_at IS NOT NULL THEN
		DELETE FROM note_index WHERE member_bot_id = NEW.agent_id;
	END IF;
	RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER agent_profiles_forget_notes
	AFTER UPDATE OF deleted_at OR DELETE ON agent_profiles
	FOR EACH ROW EXECUTE FUNCTION note_index_forget_member();
