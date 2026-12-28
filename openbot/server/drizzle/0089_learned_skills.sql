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
	"evidence_unavailable" boolean DEFAULT false NOT NULL,
	"base_version_id" text,
	"activated_at" timestamp with time zone,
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
-- D449: whether one item of a version's evidence loses its quote: it names the note that changed, and either the note
-- went (no texts) or its new texts no longer hold the quoted words exactly.
CREATE FUNCTION learned_skills_quote_gone(item jsonb, ref jsonb, texts text[]) RETURNS boolean AS $$
	SELECT item @> ref AND (
		texts IS NULL OR (
			item ->> 'quote' <> ''
			AND NOT EXISTS (SELECT 1 FROM unnest(texts) AS note(body) WHERE strpos(note.body, item ->> 'quote') > 0)
		)
	)
$$ LANGUAGE sql IMMUTABLE;
--> statement-breakpoint
-- D449 (docs/design/lessons-to-skills.md 4.7): a note that leaves the index, or is written again without the quoted
-- words, takes them out of every version that quotes it, and withdraws a waiting proposal made from it. An approved
-- version stays, and is marked. It is a trigger so that every way a note goes or changes (the person's delete of one or
-- of all, a deleted member, a rewrite) does this in the same statement.
CREATE FUNCTION learned_skills_forget_note() RETURNS trigger AS $$
DECLARE
	ref jsonb := jsonb_build_object('member', OLD.member_bot_id, 'noteId', OLD.note_id);
	texts text[];
BEGIN
	IF TG_OP = 'UPDATE' THEN
		texts := ARRAY[NEW.asked, NEW.worked, NEW.corrected];
	END IF;
	UPDATE learned_skill_versions v SET
		evidence = (
			SELECT coalesce(jsonb_agg(
				CASE WHEN learned_skills_quote_gone(each.item, ref, texts)
					THEN each.item || '{"quote":"","unavailable":true}'::jsonb ELSE each.item END
				ORDER BY each.position), '[]'::jsonb)
			FROM jsonb_array_elements(v.evidence) WITH ORDINALITY AS each(item, position)
		),
		evidence_unavailable = v.evidence_unavailable OR v.evidence @> jsonb_build_array(ref),
		state = CASE WHEN v.state IN ('proposed', 'not_checked', 'did_not_pass') THEN 'withdrawn' ELSE v.state END
	FROM learned_skills s
	WHERE s.id = v.skill_id AND s.owner_user_id = OLD.owner_user_id
		AND v.note_refs @> jsonb_build_array(ref)
		AND (texts IS NULL OR EXISTS (
			SELECT 1 FROM jsonb_array_elements(v.evidence) AS quoted(item)
			WHERE learned_skills_quote_gone(quoted.item, ref, texts)
		));
	RETURN NULL;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER note_index_forget_quotes
	AFTER DELETE ON note_index
	FOR EACH ROW EXECUTE FUNCTION learned_skills_forget_note();
--> statement-breakpoint
CREATE TRIGGER note_index_recheck_quotes
	AFTER UPDATE OF asked, worked, corrected ON note_index
	FOR EACH ROW
	WHEN (OLD.asked IS DISTINCT FROM NEW.asked OR OLD.worked IS DISTINCT FROM NEW.worked OR OLD.corrected IS DISTINCT FROM NEW.corrected)
	EXECUTE FUNCTION learned_skills_forget_note();
--> statement-breakpoint
-- D449: which text was approved last is kept by the database, so that no route can forget it.
CREATE FUNCTION learned_skills_activated() RETURNS trigger AS $$
BEGIN
	IF NEW.state = 'active' AND (TG_OP = 'INSERT' OR OLD.state IS DISTINCT FROM 'active') THEN
		NEW.activated_at := clock_timestamp();
	END IF;
	RETURN NEW;
END;
$$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE TRIGGER learned_skill_versions_activated
	BEFORE INSERT OR UPDATE OF state ON learned_skill_versions
	FOR EACH ROW EXECUTE FUNCTION learned_skills_activated();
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
