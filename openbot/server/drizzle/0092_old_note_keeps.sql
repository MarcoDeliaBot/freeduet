CREATE TABLE "old_note_keeps" (
	"owner_user_id" text NOT NULL,
	"member_bot_id" text NOT NULL,
	"note_id" text NOT NULL,
	"version" text NOT NULL,
	"kept_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "old_note_keeps_owner_user_id_member_bot_id_note_id_pk" PRIMARY KEY("owner_user_id","member_bot_id","note_id")
);
--> statement-breakpoint
ALTER TABLE "old_note_keeps" ADD CONSTRAINT "old_note_keeps_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
-- D480: a note that leaves the index takes its "kept" mark with it, however it left (the person's delete, a
-- deleted member), so no hash of a deleted note's text stays behind.
CREATE FUNCTION old_note_keeps_forget_note() RETURNS trigger AS $$
BEGIN
	DELETE FROM old_note_keeps
	WHERE owner_user_id = OLD.owner_user_id AND member_bot_id = OLD.member_bot_id AND note_id = OLD.note_id;
	RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER note_index_forget_keep
	AFTER DELETE ON note_index
	FOR EACH ROW EXECUTE FUNCTION old_note_keeps_forget_note();
