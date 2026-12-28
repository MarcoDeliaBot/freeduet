import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  doublePrecision,
  foreignKey,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { users } from "./core";
import { jsonb } from "./json";

/**
 * D449: the skills made from a person's notes (docs/design/lessons-to-skills.md 4). Not the `skills` table, which keeps
 * no earlier text and can be seen by others who use a member.
 *
 * A skill is ONE person's. There is NO column for tools, in either table: a learned skill declares none. A version has
 * no owner of its own; it is its skill's, so the two cannot disagree. At most one version of a skill is active.
 * Migration 0089 also holds three triggers: a note that goes, or is written again without the quoted words, takes its
 * quote out of every version (4.7); a version that becomes active gets the time; a deleted member takes its own skills.
 */
export const learnedSkills = pgTable(
  "learned_skills",
  {
    id: text("id").primaryKey(),
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    /** `member`: made from one member's notes, for that member. `team`: from several, for all of them. */
    scope: text("scope", { enum: ["member", "team"] }).notNull(),
    memberBotId: text("member_bot_id"),
    slug: text("slug").notNull(),
    /** The kind of work the notes were about, as S6 will name it. */
    kind: text("kind"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("learned_skills_owner_slug").on(table.ownerUserId, table.slug),
    check("learned_skills_slug", sql`${table.slug} ~ '^learned-[a-z0-9-]+$'`),
    check(
      "learned_skills_scope",
      sql`(${table.scope} = 'member' and ${table.memberBotId} is not null) or (${table.scope} = 'team' and ${table.memberBotId} is null)`,
    ),
  ],
);

/**
 * The states of 4.5, and `withdrawn`: a waiting proposal whose evidence note the person deleted (4.7), which is neither
 * the person's "no" (`refused`) nor a replaced version.
 */
export const LEARNED_SKILL_STATES = [
  "proposed",
  "active",
  "superseded",
  "refused",
  "not_checked",
  "did_not_pass",
  "withdrawn",
] as const;

/** A note by the member that wrote it and its name in `note_index`. */
export type NoteRef = { member: string; noteId: string };
/** One step's evidence. `quote` is empty when it was not an exact part of the note, or when the note was deleted. */
export type Evidence = NoteRef & {
  step: number;
  quote: string;
  /** The evidence note is no longer available: it went, or no longer holds these words. */
  unavailable?: boolean;
};
export type StepLabel = "grounded" | "hallucinated" | "contradicted";
export type Verdict = {
  labels: StepLabel[];
  /** The steps counted as grounded: labelled so, with a quote that holds. */
  grounded: number;
};

export const learnedSkillVersions = pgTable(
  "learned_skill_versions",
  {
    id: text("id").primaryKey(),
    skillId: text("skill_id").notNull(),
    number: integer("number").notNull(),
    title: text("title").notNull(),
    /** The "when to use" line. */
    summary: text("summary").notNull(),
    instructions: text("instructions").notNull(),
    /** SHA-256 of the exact title, summary and instructions (`fingerprint`, checks.ts). */
    fingerprint: text("fingerprint").notNull(),
    /** For each step: the note it names and the quoted words, empty when the quote failed or the note was deleted. */
    evidence: jsonb("evidence").$type<Evidence[]>().notNull(),
    /** Every note the draft was made from, as `{member, noteId}`. */
    noteRefs: jsonb("note_refs").$type<NoteRef[]>().notNull(),
    state: text("state", { enum: LEARNED_SKILL_STATES }).notNull(),
    /** What the second model answered, and the share the server computed. Labels and numbers only, no text. */
    verdict: jsonb("verdict").$type<Verdict>(),
    score: doublePrecision("score"),
    previousScore: doublePrecision("previous_score"),
    checkEngine: text("check_engine"),
    checkModel: text("check_model"),
    /** Why it is not proposed, as a fixed word (check.ts). */
    reason: text("reason"),
    evidenceUnavailable: boolean("evidence_unavailable")
      .notNull()
      .default(false),
    /** The approved version a revision was compared with; null for a first version. */
    baseVersionId: text("base_version_id"),
    /** When this version last became active (a trigger sets it): which text was approved last. */
    activatedAt: timestamp("activated_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    checkedAt: timestamp("checked_at", { withTimezone: true }),
  },
  (table) => [
    foreignKey({
      name: "learned_skill_versions_skill_fk",
      columns: [table.skillId],
      foreignColumns: [learnedSkills.id],
    }).onDelete("cascade"),
    unique("learned_skill_versions_number").on(table.skillId, table.number),
    uniqueIndex("learned_skill_versions_one_active")
      .on(table.skillId)
      .where(sql`${table.state} = 'active'`),
    check(
      "learned_skill_versions_state",
      sql.raw(
        `"state" in (${LEARNED_SKILL_STATES.map((state) => `'${state}'`).join(", ")})`,
      ),
    ),
  ],
);

/**
 * D454: what S6 keeps about one person's day (design 4.2): when the note was added, to which run, which notes it
 * showed and which kind the server named. No text of a note. `candidateDay` is the day's one draft, `retryDay` the
 * day's one new try of a draft that got no answer.
 */
export const learnedSkillDays = pgTable("learned_skill_days", {
  ownerUserId: text("owner_user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  /** UTC day (YYYY-MM-DD) of the last note, and the run it went to. */
  day: text("day"),
  runId: text("run_id"),
  shown: jsonb("shown").$type<NoteRef[]>().notNull().default([]),
  named: jsonb("named").$type<NamedKind>(),
  candidateDay: text("candidate_day"),
  /** Drafts the code refused today. */
  refusals: integer("refusals").notNull().default(0),
  retryDay: text("retry_day"),
  retryVersionId: text("retry_version_id"),
});

/** The kind the server named in a turn, with the notes it gave for it. */
export type NamedKind = {
  kind: string;
  skillId: string | null;
  scope: "member" | "team";
  member: string | null;
  refs: NoteRef[];
};

/**
 * D454: a mark about one kind of work of one person. THIS TABLE holds the kind only as its SHA-256. The name itself
 * stays in plain words in `note_index.kind` on every sorted note, also after the skill is deleted, and Iris's
 * conversation keeps her draft. `heldSince`: the kind is named again only after three notes written since (a deleted skill, or a
 * revision that changed nothing). `namedAt`: so that one kind does not stand in the way of the others.
 */
export const learnedSkillKinds = pgTable(
  "learned_skill_kinds",
  {
    ownerUserId: text("owner_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kindHash: text("kind_hash").notNull(),
    heldSince: timestamp("held_since", { withTimezone: true }),
    namedAt: timestamp("named_at", { withTimezone: true }),
  },
  (table) => [primaryKey({ columns: [table.ownerUserId, table.kindHash] })],
);
