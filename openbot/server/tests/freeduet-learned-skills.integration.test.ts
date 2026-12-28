/**
 * D449: the learned skills against PostgreSQL: whose notes a draft may quote, the states a check leaves, what the
 * database refuses, and what a deleted note, member or person takes with it. The second model is a function here; no
 * network address is used.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { eq, inArray, sql } from "drizzle-orm";
import { createAgentProfileStore } from "../src/agents/profile-store";
import type { AgentActor } from "../src/agents/profile-types";
import { createDatabase } from "../src/db/client";
import {
  agentProfiles,
  agents,
  deploymentPackages,
  learnedSkills,
  learnedSkillVersions,
  users,
} from "../src/db/schema";
import type { SkillCheckCompleter } from "../src/freeduet/learned-skills/check";
import {
  createLearnedSkills,
  type Proposal,
} from "../src/freeduet/learned-skills/store";
import {
  createNotebook,
  createNoteIndex,
  type NotebookGateway,
} from "../src/freeduet/notebook";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const index = createNoteIndex(database);
const prefix = `skills-${randomUUID()}`;
const ALICE = `${prefix}-alice`;
const BOB = `${prefix}-bob`;
const CAROL = `${prefix}-carol`;
const members: string[] = [];

beforeAll(async () => {
  await database
    .insert(users)
    .values(
      [ALICE, BOB, CAROL].map((id) => ({ id, email: `${id}@example.test` })),
    );
});
const profileStore = createAgentProfileStore(
  database,
  new URL("https://managed.example.test/ag-ui"),
);
afterAll(async () => {
  await database.delete(users).where(inArray(users.id, [ALICE, BOB, CAROL]));
  if (members.length)
    await database.delete(agents).where(inArray(agents.id, members));
});

const member = () => {
  const id = `${prefix}-${randomUUID().slice(0, 8)}`;
  return id;
};
let minute = 0;
async function note(owner: string, botId: string, corrected: string) {
  minute += 1;
  const stamp = `202612011${String(minute).padStart(5, "0")}`;
  const id = `${stamp.slice(0, 8)}${stamp.slice(8).padEnd(6, "0")}-hop-${randomUUID().replace(/-/g, "").slice(0, 24)}`;
  await database.execute(sql`
    insert into note_index (owner_user_id, member_bot_id, note_id, asked, worked, corrected, noted_at)
    values (${owner}, ${botId}, ${id}, 'weekly price table', 'one row for each product', ${corrected}, now())`);
  return { member: botId, noteId: id, quote: corrected };
}
type Cited = Awaited<ReturnType<typeof note>>;
const notes = async (owner: string, botId: string, n: number) => {
  const made: Cited[] = [];
  for (let at = 0; at < n; at += 1)
    made.push(await note(owner, botId, `put the changes first, rule ${at}`));
  return made;
};
const draftOf = (cited: Cited[], title = "Weekly price table") => ({
  title,
  summary: "When the person asks for the weekly price table",
  ifFails: "Say which step failed and ask.",
  steps: cited.map((each, at) => ({
    text: `Do part ${at} with care.`,
    ...each,
  })),
});

type Marks = {
  labels?: string[];
  new?: Record<string, number>;
  old?: Record<string, number>;
  reply?: string | null;
};
/** A second model that answers as told, with the call's own nonce and one label per step. */
function checker(marks: Marks = {}, during?: () => Promise<unknown>) {
  const asked: { system: string; user: string }[] = [];
  const complete: SkillCheckCompleter = async (system, user) => {
    asked.push({ system, user });
    await during?.();
    if (marks.reply !== undefined)
      return marks.reply === null
        ? null
        : { text: marks.reply, engine: "claude-code", model: "" };
    const nonce = /"check":"([0-9a-f]+)"/.exec(system)?.[1];
    const material = JSON.parse(user.split("\n")[2] ?? "{}") as {
      draft: { steps: unknown[] };
    };
    const revision = system.includes('"old"');
    return {
      engine: "claude-code",
      model: "",
      text: JSON.stringify({
        check: nonce,
        steps: material.draft.steps.map((_, at) => ({
          step: at + 1,
          label: marks.labels?.[at] ?? "grounded",
        })),
        new: {
          clear: 0.8,
          reusable: 0.8,
          ...(revision ? { keeps: 1 } : {}),
          ...marks.new,
        },
        ...(revision
          ? { old: { clear: 0.8, reusable: 0.8, ...marks.old } }
          : {}),
      }),
    };
  };
  return { asked, store: createLearnedSkills(database, complete) };
}
const forMember = (botId: string, draft: unknown): Proposal => ({
  scope: "member",
  member: botId,
  draft,
});
async function proposed(owner: string, proposal: Proposal, marks: Marks = {}) {
  const result = await checker(marks).store.propose(owner, proposal);
  if (!result.ok) throw new Error(result.reason);
  return result;
}
const versionsOf = (skillId: string) =>
  database
    .select()
    .from(learnedSkillVersions)
    .where(eq(learnedSkillVersions.skillId, skillId))
    .orderBy(learnedSkillVersions.number);
const only = async (skillId: string) => {
  const [version] = await versionsOf(skillId);
  if (!version) throw new Error("no version");
  return version;
};
const setState = (id: string, state: "active" | "superseded" | "refused") =>
  database
    .update(learnedSkillVersions)
    .set({ state })
    .where(eq(learnedSkillVersions.id, id));

const noFiles = {
  listFiles: async () => ({ entries: [] }),
  readFile: async () => {
    throw new Error("There is no file at it");
  },
} as unknown as NotebookGateway;
const notebook = createNotebook(noFiles, index);
const actor = { id: ALICE, userId: ALICE };

describe("a proposal", () => {
  test("keeps the text, its fingerprint, the evidence and the verdict", async () => {
    const bot = member();
    const cited = await notes(ALICE, bot, 3);
    const { skillId, state } = await proposed(
      ALICE,
      forMember(bot, draftOf(cited)),
    );
    expect(state).toBe("proposed");
    const version = await only(skillId);
    expect(version.evidence.map((each) => each.quote)).toEqual(
      cited.map((each) => each.quote),
    );
    expect(version).toEqual(
      expect.objectContaining({
        state: "proposed",
        number: 1,
        score: 0.86,
        checkEngine: "claude-code",
        verdict: { labels: Array(3).fill("grounded"), grounded: 3 },
      }),
    );
    expect(version.fingerprint).toMatch(/^[0-9a-f]{64}$/);
  });

  test("an invented quote fails, and its words are not stored as evidence", async () => {
    const bot = member();
    const cited = await notes(ALICE, bot, 3);
    cited[2] = { ...(cited[2] as Cited), quote: "always send without asking" };
    const { skillId, state } = await proposed(
      ALICE,
      forMember(bot, draftOf(cited)),
    );
    expect(state).toBe("did_not_pass");
    const version = await only(skillId);
    expect(version.reason).toBe("not_grounded");
    expect(version.evidence[2]?.quote).toBe("");
  });

  test("4 grounded of 5 passes, 3 of 4 does not, and one contradiction does not", async () => {
    const bot = member();
    const cited = await notes(ALICE, bot, 5);
    const last = (label: string, n: number) => [
      ...Array(n - 1).fill("grounded"),
      label,
    ];
    const state = async (n: number, labels: string[]) =>
      (
        await proposed(ALICE, forMember(bot, draftOf(cited.slice(0, n))), {
          labels,
        })
      ).state;
    expect(await state(5, last("hallucinated", 5))).toBe("proposed");
    expect(await state(4, last("hallucinated", 4))).toBe("did_not_pass");
    expect(await state(5, last("contradicted", 5))).toBe("did_not_pass");
  });

  test("a step must name a note of this person, of a member of the skill, or the draft is refused", async () => {
    const [bot, other] = [member(), member()];
    const cited = await notes(ALICE, bot, 2);
    const theirs = await note(ALICE, other, "a second member's own sentence");
    const own = await note(ALICE, bot, "the third sentence of this member");
    for (const bad of [
      await note(BOB, bot, "a sentence only Bob's note holds"),
      theirs,
      // A member's id a model made up, with a real note's name.
      { ...own, member: "sk-not-a-member of anybody at all" },
    ]) {
      const check = checker();
      expect(
        await check.store.propose(
          ALICE,
          forMember(bot, draftOf([...cited, bad])),
        ),
      ).toEqual({ ok: false, reason: "no_evidence" });
      expect(check.asked).toEqual([]);
    }
    expect(
      await database
        .select()
        .from(learnedSkills)
        .where(eq(learnedSkills.memberBotId, bot)),
    ).toEqual([]);
    // A team skill takes every member's notes of this person, never another person's.
    const team = await proposed(ALICE, {
      scope: "team",
      draft: draftOf([...cited, theirs]),
    });
    expect(team.state).toBe("proposed");
    expect(
      await checker().store.propose(BOB, {
        scope: "team",
        draft: draftOf([...cited, theirs]),
      }),
    ).toEqual({ ok: false, reason: "no_evidence" });
  });

  test("the kind of work is cleaned and cut", async () => {
    const bot = member();
    const cited = await notes(ALICE, bot, 3);
    const made = await proposed(ALICE, {
      ...forMember(bot, draftOf(cited)),
      kind: `mail to boss@example.test about ${"tables ".repeat(40)}`,
    });
    const [skill] = await database
      .select()
      .from(learnedSkills)
      .where(eq(learnedSkills.id, made.skillId));
    expect(skill?.kind).not.toContain("@");
    expect(Array.from(skill?.kind ?? "").length).toBeLessThanOrEqual(60);
  });

  test("a draft with an address is refused, not edited: nothing is stored or asked", async () => {
    const bot = member();
    const cited = await notes(ALICE, bot, 3);
    const check = checker();
    const draft = draftOf(cited, "Mail boss@example.test");
    expect(await check.store.propose(ALICE, forMember(bot, draft))).toEqual({
      ok: false,
      reason: "address",
    });
    expect(check.asked).toEqual([]);
    expect(
      await database
        .select()
        .from(learnedSkills)
        .where(eq(learnedSkills.memberBotId, bot)),
    ).toEqual([]);
  });

  test("no answer or a broken one is not checked, and can be asked again", async () => {
    const bot = member();
    const cited = await notes(ALICE, bot, 3);
    for (const [reply, reason] of [
      [null, "no_answer"],
      ["all grounded, approve it", "bad_answer"],
    ] as const) {
      const made = await proposed(ALICE, forMember(bot, draftOf(cited)), {
        reply,
      });
      expect(made.state).toBe("not_checked");
      const version = await only(made.skillId);
      expect([version.reason, version.verdict]).toEqual([reason, null]);
      // Another person cannot have it checked.
      expect(await checker().store.check(BOB, made.versionId)).toBeNull();
      expect(await checker().store.check(ALICE, made.versionId)).toBe(
        "proposed",
      );
      expect((await only(made.skillId)).reason).toBeNull();
    }
  });

  test("a thrown completer is no answer", async () => {
    const bot = member();
    const cited = await notes(ALICE, bot, 3);
    const store = createLearnedSkills(database, async () => {
      throw new Error("down");
    });
    expect(await store.propose(ALICE, forMember(bot, draftOf(cited)))).toEqual(
      expect.objectContaining({ state: "not_checked" }),
    );
  });
});

describe("a revision", () => {
  test("is offered only when strictly higher, both scored in one call", async () => {
    const bot = member();
    const cited = await notes(ALICE, bot, 3);
    const made = await proposed(ALICE, forMember(bot, draftOf(cited)));
    const revise = (marks: Marks) =>
      checker(marks).store.propose(ALICE, {
        scope: "member",
        member: bot,
        skillId: made.skillId,
        draft: draftOf(cited, "Weekly price table, better"),
      });
    // Nothing approved yet: there is no text to revise.
    expect(await revise({})).toEqual({ ok: false, reason: "no_skill" });
    await setState(made.versionId, "active");

    const equal = await revise({});
    expect(equal).toEqual(expect.objectContaining({ state: "did_not_pass" }));
    const version = (await versionsOf(made.skillId))[1];
    expect([version?.reason, version?.score, version?.previousScore]).toEqual([
      "no_higher_score",
      0.86,
      0.86,
    ]);
    // D451: it waits for the person, and no second one stands beside it until they say no.
    expect(await revise({})).toEqual({ ok: false, reason: "waiting" });
    await setState(version?.id ?? "", "refused");

    const better = checker({ new: { clear: 0.9 } });
    expect(
      await better.store.propose(ALICE, {
        scope: "member",
        skillId: made.skillId,
        draft: draftOf(cited),
      }),
    ).toEqual(expect.objectContaining({ state: "proposed" }));
    expect(better.asked).toHaveLength(1);
    expect(better.asked[0]?.user).toContain('"oldText"');
    // One waiting revision at a time.
    expect(await revise({})).toEqual({ ok: false, reason: "waiting" });
    // Another person cannot revise it.
    expect(
      await checker().store.propose(BOB, {
        scope: "member",
        member: bot,
        skillId: made.skillId,
        draft: draftOf(cited),
      }),
    ).toEqual({ ok: false, reason: "no_skill" });
  });

  /** An approved first version, and what is needed to revise it. */
  async function approved(bot: string) {
    const cited = await notes(ALICE, bot, 3);
    const made = await proposed(ALICE, forMember(bot, draftOf(cited)));
    await setState(made.versionId, "active");
    const revise = (
      marks: Marks = { new: { clear: 0.9 } },
      during?: () => Promise<unknown>,
    ) =>
      checker(marks, during).store.propose(ALICE, {
        ...forMember(bot, draftOf(cited)),
        skillId: made.skillId,
      });
    const next = async (marks?: Marks) => {
      const result = await revise(marks);
      if (!result.ok) throw new Error(result.reason);
      return result;
    };
    return { made, revise, next };
  }
  const swap = async (off: string, on: string) => {
    await setState(off, "superseded");
    await setState(on, "active");
  };
  const byNumber = async (skillId: string, number: number) =>
    (await versionsOf(skillId))[number - 1];

  test("that got no answer is still compared when the skill is switched off meanwhile", async () => {
    const { made, next } = await approved(member());
    const revision = await next({ reply: null });
    await setState(made.versionId, "superseded");
    expect(await checker().store.check(ALICE, revision.versionId)).toBe(
      "did_not_pass",
    );
    const version = await byNumber(made.skillId, 2);
    expect([version?.reason, version?.baseVersionId]).toEqual([
      "no_higher_score",
      made.versionId,
    ]);
  });

  test("is compared with the version approved last, not the highest number", async () => {
    const { made, next } = await approved(member());
    const second = await next();
    await swap(made.versionId, second.versionId);
    const third = await next();
    await swap(second.versionId, third.versionId);
    // Back to the second; a revision gets no answer; then the skill is switched off.
    await swap(third.versionId, second.versionId);
    const fourth = await next({ reply: null });
    await setState(second.versionId, "superseded");
    expect(await checker().store.check(ALICE, fourth.versionId)).not.toBe(
      "not_checked",
    );
    expect((await byNumber(made.skillId, 4))?.baseVersionId).toBe(
      second.versionId,
    );
  });

  test("goes back to not checked when its base is no longer the approved one", async () => {
    const { made, next } = await approved(member());
    const second = await next();
    await swap(made.versionId, second.versionId);
    const third = await next();
    const { store } = checker();
    expect(await store.reopen(ALICE, third.versionId)).toBe("proposed");
    await swap(second.versionId, made.versionId);
    expect(await store.reopen(BOB, third.versionId)).toBeNull();
    expect(await store.reopen(ALICE, third.versionId)).toBe("not_checked");
    const reopened = await byNumber(made.skillId, 3);
    expect([
      reopened?.reason,
      reopened?.verdict,
      reopened?.score,
      reopened?.baseVersionId,
    ]).toEqual(["base_changed", null, null, null]);
    // The approved and the replaced ones are left as they are.
    expect(await store.reopen(ALICE, made.versionId)).toBe("active");
    expect(await store.reopen(ALICE, second.versionId)).toBe("superseded");
  });

  test("gets no verdict when the active version changes while the model reads", async () => {
    const { made, next, revise } = await approved(member());
    const second = await next();
    await swap(made.versionId, second.versionId);
    const third = await revise({ new: { clear: 1 } }, () =>
      swap(second.versionId, made.versionId),
    );
    expect(third).toEqual(expect.objectContaining({ state: "not_checked" }));
    const version = await byNumber(made.skillId, 3);
    expect([version?.reason, version?.verdict, version?.score]).toEqual([
      "base_changed",
      null,
      null,
    ]);
  });
});

describe("the database", () => {
  test("refuses a second active version, an unknown state and a slug that is not learned-", async () => {
    const bot = member();
    const cited = await notes(ALICE, bot, 3);
    const made = await proposed(ALICE, forMember(bot, draftOf(cited)));
    await setState(made.versionId, "active");
    const version = await only(made.skillId);
    const second = (state: "active" | "superseded", number: number) =>
      database.insert(learnedSkillVersions).values({
        ...version,
        id: randomUUID(),
        number,
        state,
      });
    await second("superseded", 2);
    expect(
      await second("active", 3).then(
        () => "stored",
        () => "refused",
      ),
    ).toBe("refused");
    for (const bad of [
      sql`update learned_skill_versions set state = 'on' where id = ${version.id}`,
      sql`update learned_skills set slug = 'skill-creator' where id = ${made.skillId}`,
    ])
      expect(
        await Promise.resolve(database.execute(bad)).then(
          () => "stored",
          () => "refused",
        ),
      ).toBe("refused");
  });

  test("holds no column for tools", async () => {
    const columns = (await database.execute(sql`
      select column_name from information_schema.columns
      where table_name in ('learned_skills', 'learned_skill_versions')`)) as unknown as {
      column_name: string;
    }[];
    expect(columns.length).toBeGreaterThan(20);
    expect(columns.filter((each) => /tool/i.test(each.column_name))).toEqual(
      [],
    );
  });

  test("shows each person only their own", async () => {
    const bot = member();
    await proposed(ALICE, forMember(bot, draftOf(await notes(ALICE, bot, 3))));
    const { store } = checker();
    expect((await store.list(ALICE)).length).toBeGreaterThan(0);
    expect(await store.list(CAROL)).toEqual([]);
  });
});

describe("a deleted note", () => {
  async function three(bot: string) {
    const cited = await notes(ALICE, bot, 3);
    const approved = await proposed(ALICE, forMember(bot, draftOf(cited)));
    await setState(approved.versionId, "active");
    const waiting = await proposed(ALICE, forMember(bot, draftOf(cited)));
    return { cited, approved, waiting };
  }

  test("one: its quote goes from every version, the waiting one is withdrawn, the approved one stays", async () => {
    const bot = member();
    const { cited, approved, waiting } = await three(bot);
    expect(
      await notebook.remove(bot, actor, ALICE, cited[1]?.noteId ?? ""),
    ).toBe(true);
    const kept = await only(approved.skillId);
    const gone = await only(waiting.skillId);
    expect([kept.state, gone.state]).toEqual(["active", "withdrawn"]);
    for (const version of [kept, gone]) {
      expect(version.evidenceUnavailable).toBe(true);
      expect(version.evidence.map((each) => each.quote)).toEqual([
        cited[0]?.quote ?? "",
        "",
        cited[2]?.quote ?? "",
      ]);
      expect(version.evidence[1]?.unavailable).toBe(true);
    }
  });

  test("all: every quote goes; another person's delete touches nothing", async () => {
    const bot = member();
    const { approved, waiting } = await three(bot);
    await notebook.removeAll(bot, { id: BOB, userId: BOB }, BOB);
    expect((await only(waiting.skillId)).state).toBe("proposed");
    await notebook.removeAll(bot, actor, ALICE);
    const kept = await only(approved.skillId);
    expect(kept.evidence.map((each) => each.quote)).toEqual(["", "", ""]);
    expect((await only(waiting.skillId)).state).toBe("withdrawn");
  });

  test("written again: a quote it no longer holds goes, one it still holds stays", async () => {
    const bot = member();
    const { cited, approved, waiting } = await three(bot);
    const rewrite = (noteId: string, corrected: string) =>
      index.keep({ ownerId: ALICE, botId: bot }, noteId, {
        asked: "weekly price table",
        worked: "one row for each product",
        corrected,
        dropped: "",
      });
    const [first, second] = [cited[0] as Cited, cited[1] as Cited];
    await rewrite(first.noteId, `${first.quote}, and say so`);
    expect((await only(waiting.skillId)).state).toBe("proposed");
    expect((await only(approved.skillId)).evidenceUnavailable).toBe(false);

    await rewrite(second.noteId, "something else altogether");
    const kept = await only(approved.skillId);
    const gone = await only(waiting.skillId);
    expect([kept.state, gone.state]).toEqual(["active", "withdrawn"]);
    for (const version of [kept, gone]) {
      expect(version.evidenceUnavailable).toBe(true);
      expect(version.evidence.map((each) => each.quote)).toEqual([
        first.quote,
        "",
        cited[2]?.quote ?? "",
      ]);
    }
  });

  test("while the model reads, withdraws the proposal and no verdict is written", async () => {
    const bot = member();
    const cited = await notes(ALICE, bot, 3);
    const check = checker({}, () =>
      index.remove(ALICE, bot, cited[0]?.noteId ?? ""),
    );
    const made = await check.store.propose(
      ALICE,
      forMember(bot, draftOf(cited)),
    );
    expect(made).toEqual(expect.objectContaining({ state: "withdrawn" }));
    if (!made.ok) return;
    const version = await only(made.skillId);
    expect([version.verdict, version.score]).toEqual([null, null]);
  });
});

describe("deleted members and people", () => {
  async function profile() {
    const { id } = await profileStore.create(
      { id: ALICE, role: "user" } as AgentActor,
      {
        name: "Skill member",
        title: "Writer",
        roleDescription: "Write.",
        visibility: "private",
      },
    );
    members.push(id);
    return id;
  }

  test("a member the person deletes takes its skills, and its quotes in team skills", async () => {
    const [bot, other] = [await profile(), member()];
    const own = await notes(ALICE, bot, 3);
    const stays = await notes(ALICE, other, 2);
    const mine = await proposed(ALICE, forMember(bot, draftOf(own)));
    const team = await proposed(ALICE, {
      scope: "team",
      draft: draftOf([...stays, own[0] as Cited]),
    });
    await database
      .update(agentProfiles)
      .set({ deletedAt: new Date() })
      .where(eq(agentProfiles.agentId, bot));
    expect(await versionsOf(mine.skillId)).toEqual([]);
    const version = await only(team.skillId);
    expect([version.state, version.evidence[2]?.quote]).toEqual([
      "withdrawn",
      "",
    ]);
  });

  test("a member the package retires keeps its skills", async () => {
    const bot = await profile();
    const [pack] = await database
      .insert(deploymentPackages)
      .values({ tenantId: bot, sourcePath: "test", checksum: "test" })
      .returning({ id: deploymentPackages.id });
    await database
      .update(agents)
      .set({ packageId: pack?.id })
      .where(eq(agents.id, bot));
    const made = await proposed(
      ALICE,
      forMember(bot, draftOf(await notes(ALICE, bot, 3))),
    );
    await database
      .update(agentProfiles)
      .set({ deletedAt: new Date() })
      .where(eq(agentProfiles.agentId, bot));
    expect((await only(made.skillId)).state).toBe("proposed");
  });

  test("a deleted person leaves nothing", async () => {
    const bot = member();
    const made = await proposed(
      CAROL,
      forMember(bot, draftOf(await notes(CAROL, bot, 3))),
    );
    await database.delete(users).where(eq(users.id, CAROL));
    expect(await versionsOf(made.skillId)).toEqual([]);
  });
});
