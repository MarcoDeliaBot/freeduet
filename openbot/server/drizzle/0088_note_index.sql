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
-- D446: a member that is deleted leaves no note in the index: the person's own delete (and the undo of a
-- chat change that added the member), and a real delete of the row. NOT the tenant package retiring one of
-- its own members (a blank endpoint): that member comes back on a later start, with its notes. A package
-- member is the one with a package_id, and a person cannot delete it.
CREATE FUNCTION note_index_forget_member() RETURNS trigger AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		DELETE FROM note_index WHERE member_bot_id = OLD.agent_id;
	ELSIF NEW.deleted_at IS NOT NULL
		AND NOT EXISTS (SELECT 1 FROM agents WHERE id = NEW.agent_id AND package_id IS NOT NULL) THEN
		DELETE FROM note_index WHERE member_bot_id = NEW.agent_id;
	END IF;
	RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER agent_profiles_forget_notes
	AFTER UPDATE OF deleted_at OR DELETE ON agent_profiles
	FOR EACH ROW EXECUTE FUNCTION note_index_forget_member();
