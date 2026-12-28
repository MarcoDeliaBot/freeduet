CREATE TABLE "learned_skill_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"skill_id" text NOT NULL,
	"number" integer NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"instructions" text NOT NULL,
	"fingerprint" text NOT NULL,
	"evidence" jsonb NOT NULL,
	"note_refs" jsonb NOT NULL,
	"state" text NOT NULL,
	"verdict" jsonb,
	"score" double precision,
	"previous_score" double precision,
	"check_engine" text,
	"check_model" text,
	"reason" text,
	"evidence_deleted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"checked_at" timestamp with time zone,
	CONSTRAINT "learned_skill_versions_number" UNIQUE("skill_id","number"),
	CONSTRAINT "learned_skill_versions_state" CHECK ("state" in ('proposed', 'active', 'superseded', 'refused', 'not_checked', 'did_not_pass', 'withdrawn'))
);
--> statement-breakpoint
CREATE TABLE "learned_skills" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_user_id" text NOT NULL,
	"scope" text NOT NULL,
	"member_bot_id" text,
	"slug" text NOT NULL,
	"kind" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "learned_skills_owner_slug" UNIQUE("owner_user_id","slug"),
	CONSTRAINT "learned_skills_slug" CHECK ("learned_skills"."slug" ~ '^learned-[a-z0-9-]+$'),
	CONSTRAINT "learned_skills_scope" CHECK (("learned_skills"."scope" = 'member' and "learned_skills"."member_bot_id" is not null) or ("learned_skills"."scope" = 'team' and "learned_skills"."member_bot_id" is null))
);
--> statement-breakpoint
ALTER TABLE "learned_skill_versions" ADD CONSTRAINT "learned_skill_versions_skill_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."learned_skills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learned_skills" ADD CONSTRAINT "learned_skills_owner_user_id_users_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "learned_skill_versions_one_active" ON "learned_skill_versions" USING btree ("skill_id") WHERE "learned_skill_versions"."state" = 'active';--> statement-breakpoint
-- D449 (docs/design/lessons-to-skills.md 4.7): a note that leaves the index takes its quoted words out of every version
-- that quotes it, and withdraws a waiting proposal that was made from it. An approved version stays, and is marked. It
-- is a trigger so that every way a note leaves (the person's delete of one or of all, a deleted member) does this in the
-- same statement.
CREATE FUNCTION learned_skills_forget_note() RETURNS trigger AS $$
DECLARE
	ref jsonb := jsonb_build_array(jsonb_build_object('member', OLD.member_bot_id, 'noteId', OLD.note_id));
BEGIN
	UPDATE learned_skill_versions v SET
		evidence = (
			SELECT coalesce(jsonb_agg(
				CASE WHEN each.item @> (ref -> 0) THEN each.item || '{"quote":"","deleted":true}'::jsonb ELSE each.item END
				ORDER BY each.position), '[]'::jsonb)
			FROM jsonb_array_elements(v.evidence) WITH ORDINALITY AS each(item, position)
		),
		evidence_deleted = v.evidence_deleted OR v.evidence @> ref,
		state = CASE WHEN v.state IN ('proposed', 'not_checked', 'did_not_pass') THEN 'withdrawn' ELSE v.state END
	FROM learned_skills s
	WHERE s.id = v.skill_id AND s.owner_user_id = OLD.owner_user_id AND v.note_refs @> ref;
	RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER note_index_forget_quotes
	AFTER DELETE ON note_index
	FOR EACH ROW EXECUTE FUNCTION learned_skills_forget_note();
--> statement-breakpoint
-- D449: a member that is deleted takes its own learned skills with it, on the same terms as its notes (migration 0088):
-- not a member the tenant package retires. A team skill stays; its quotes of that member's notes go with the notes.
CREATE FUNCTION learned_skills_forget_member() RETURNS trigger AS $$
BEGIN
	IF TG_OP = 'DELETE' THEN
		DELETE FROM learned_skills WHERE member_bot_id = OLD.agent_id;
	ELSIF NEW.deleted_at IS NOT NULL
		AND NOT EXISTS (SELECT 1 FROM agents WHERE id = NEW.agent_id AND package_id IS NOT NULL) THEN
		DELETE FROM learned_skills WHERE member_bot_id = NEW.agent_id;
	END IF;
	RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER agent_profiles_forget_learned_skills
	AFTER UPDATE OF deleted_at OR DELETE ON agent_profiles
	FOR EACH ROW EXECUTE FUNCTION learned_skills_forget_member();
