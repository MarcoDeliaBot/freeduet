/**
 * D460: a deny rule about what started a chain also holds for its hand-offs. The real computer gateway and
 * its command tool, the real signed run assertion, the real audit store and the real dry run.
 */
import { afterAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import type { BaseEvent } from "@ag-ui/client";
import { of } from "rxjs";
import {
  mintRunAssertion,
  readRunAssertion,
} from "../src/agents/callback-token";
import { createHandoffDelivery } from "../src/agents/handoff-delivery";
import { serverTurnAdmission } from "../src/agents/turn-admission";
import {
  type AuditInitiator,
  createAuditReader,
  createAuditStore,
  handoffInitiator,
} from "../src/audit";
import type { ActionPolicy } from "../src/computer/policy";
import {
  dryRunAgainstHistory,
  REPLAYABLE_EVENT_TYPES,
} from "../src/computer/policy-dry-run";
import { createDatabase } from "../src/db/client";
import { TEST_POOL, testDatabaseUrl } from "./support/database";
import { hopRuleGateway, NO_ROUTINE_SHELL } from "./support/hop-rules";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
afterAll(async () => {
  await database.$client.close();
});

const KEY = `${"A".repeat(43)}=`;
const PERSON = { kind: "person" } as const;
const ROUTINE = { kind: "routine", id: "r1" } as const;
const TRIGGER = { kind: "responsibility", id: "g1" } as const;
const REMOTE = { kind: "remote" } as const;

/** The initiator as the hop's run gets it back from the assertion the server signed. */
function signed(initiator: AuditInitiator): AuditInitiator {
  const read = readRunAssertion(
    mintRunAssertion(
      {
        botId: "kai",
        actorId: "person-1",
        runId: "run",
        threadId: "thread",
        initiator,
        depth: 1,
      },
      KEY,
    ),
    KEY,
  );
  if (!read?.initiator) throw new Error("not signed");
  return read.initiator;
}
const hop = (root: AuditInitiator) => signed(handoffInitiator("iris", root));
const nested = (root: AuditInitiator) =>
  signed(handoffInitiator("kai", handoffInitiator("iris", root)));

const rule = (deny: string, allow = ["true"]): ActionPolicy => ({
  mode: "enforce",
  deny: [deny],
  allow,
});

async function runsUnder(policy: ActionPolicy, initiator: AuditInitiator) {
  return hopRuleGateway(() => policy).runs(initiator);
}

describe("a deny rule about the root holds for its hand-offs", () => {
  test("a routine's hop, and the hop of that hop, run no command", async () => {
    const { runs, rows } = hopRuleGateway(() => NO_ROUTINE_SHELL);
    expect(await runs(ROUTINE)).toBe(false);
    expect(await runs(hop(ROUTINE))).toBe(false);
    expect(await runs(nested(ROUTINE))).toBe(false);
    // The row keeps the run's own initiator and names the rule.
    expect(rows[1]).toMatchObject({
      eventType: "computer.action_refused",
      initiator: { kind: "handoff", id: "iris" },
      payload: { decision: { rule: NO_ROUTINE_SHELL.deny[0] } },
    });
  });

  test("the real delivery of a routine's hop, and of its hop's hop, builds a computer the rule refuses", async () => {
    const { runs } = hopRuleGateway(() => NO_ROUTINE_SHELL);
    const ran: boolean[] = [];
    const delivery = createHandoffDelivery({
      admission: serverTurnAdmission,
      toolsForTurn: async ({ initiator }) => {
        ran.push(await runs(initiator));
        return [];
      },
      agentFor: async () => ({ threadId: "", setMessages: () => {} }) as never,
      history: async () => [],
      newRunId: () => "run-2",
      mintThreadId: () => "scratch",
      lock: {
        acquire: async () => ({ runId: "run-2" }),
        renew: async () => {},
        release: async () => {},
      },
      runner: {
        run: () => of({ type: "RUN_FINISHED" } as BaseEvent),
      },
    });
    for (const initiator of [
      ROUTINE,
      handoffInitiator("iris", ROUTINE),
      PERSON,
    ])
      await delivery.deliver({
        work: {
          fromBotId: "iris",
          toBotId: "kai",
          actorId: "person-1",
          threadId: "thread",
          runId: "run",
          depth: 1,
          task: "list the files",
          initiator,
        },
        message: "m",
        shown: "s",
        assertion: "signed",
      });
    expect(ran).toEqual([false, false, true]);
  });

  test("a trigger's and a remote session's hops", async () => {
    for (const root of [TRIGGER, REMOTE]) {
      const policy = rule(
        `initiator.kind == "${root.kind}" && intent == "run_command"`,
      );
      expect(await runsUnder(policy, hop(root))).toBe(false);
      expect(await runsUnder(policy, nested(root))).toBe(false);
    }
  });

  test("a rule naming the root's id, or the hop's own", async () => {
    expect(await runsUnder(rule('initiator.id == "r1"'), hop(ROUTINE))).toBe(
      false,
    );
    expect(await runsUnder(rule('initiator.id == "iris"'), hop(ROUTINE))).toBe(
      false,
    );
    expect(await runsUnder(rule('initiator.id == "r2"'), hop(ROUTINE))).toBe(
      true,
    );
  });

  test("a hop the person started is not refused by a rule about routines or about the person", async () => {
    expect(await runsUnder(NO_ROUTINE_SHELL, hop(PERSON))).toBe(true);
    expect(await runsUnder(NO_ROUTINE_SHELL, nested(PERSON))).toBe(true);
    expect(
      await runsUnder(rule('initiator.kind == "person"'), hop(PERSON)),
    ).toBe(true);
    // A hop with no recorded root (a colleague's question in the person's chain).
    expect(
      await runsUnder(NO_ROUTINE_SHELL, { kind: "handoff", id: "kai" }),
    ).toBe(true);
  });

  test("negated rules: what a hop refused before stays refused, and only an unattended root is added", async () => {
    const notPerson = rule('initiator.kind != "person"');
    expect(await runsUnder(notPerson, hop(PERSON))).toBe(false);
    expect(await runsUnder(notPerson, hop(ROUTINE))).toBe(false);
    const notHandoff = rule('!(initiator.kind == "handoff")');
    expect(await runsUnder(notHandoff, hop(PERSON))).toBe(true);
    expect(await runsUnder(notHandoff, hop(ROUTINE))).toBe(false);
    const notRoutine = rule('initiator.kind != "routine"');
    expect(await runsUnder(notRoutine, ROUTINE)).toBe(true);
    expect(await runsUnder(notRoutine, hop(ROUTINE))).toBe(false);
  });

  test("an allow rule is read for the run as it is: a root's rule grants its hops nothing", async () => {
    const onlyRoutines: ActionPolicy = {
      mode: "enforce",
      deny: [],
      allow: ['initiator.kind == "routine"'],
    };
    expect(await runsUnder(onlyRoutines, ROUTINE)).toBe(true);
    expect(await runsUnder(onlyRoutines, hop(ROUTINE))).toBe(false);
    const onlyHops = {
      ...onlyRoutines,
      allow: ['initiator.kind == "handoff"'],
    };
    expect(await runsUnder(onlyHops, hop(ROUTINE))).toBe(true);
    const butRoutines = {
      ...onlyRoutines,
      allow: ['initiator.kind != "routine"'],
    };
    expect(await runsUnder(butRoutines, hop(ROUTINE))).toBe(true);
  });

  test("a rule that cannot be evaluated for the root refuses", async () => {
    // True or false for the hop, a throw for the routine.
    const policy = rule(
      'initiator.kind == "routine" && initiator.missing == "x"',
    );
    expect(await runsUnder(policy, hop(PERSON))).toBe(true);
    expect(await runsUnder(policy, hop(ROUTINE))).toBe(false);
  });

  test("a rule cannot name the second reading itself", async () => {
    // Unbound, so an allow rule written on it permits nothing.
    const policy: ActionPolicy = {
      mode: "enforce",
      deny: [],
      allow: ["initiatorRoot == null"],
    };
    expect(await runsUnder(policy, hop(PERSON))).toBe(false);
  });
});

describe("the dry run answers what the gate answered", () => {
  test("replayed over the rows the gateway wrote", async () => {
    const bot = `d460-${randomUUID()}`;
    const open: ActionPolicy = { mode: "enforce", deny: [], allow: ["true"] };
    const recorded = hopRuleGateway(() => open, createAuditStore(database));
    const initiators = [
      ROUTINE,
      hop(ROUTINE),
      nested(ROUTINE),
      hop(TRIGGER),
      hop(PERSON),
    ];
    for (const initiator of initiators)
      expect(await recorded.runs(initiator, bot)).toBe(true);
    const { events } = await createAuditReader(database).list({
      limit: 50,
      targetId: bot,
      eventType: REPLAYABLE_EVENT_TYPES.join(","),
    });
    expect(events).toHaveLength(initiators.length);

    for (const policy of [
      NO_ROUTINE_SHELL,
      rule('initiator.kind == "responsibility"'),
      rule('!(initiator.kind == "handoff")'),
      rule('initiator.id == "g1"'),
    ]) {
      const live: boolean[] = [];
      for (const initiator of initiators)
        live.push(await runsUnder(policy, initiator));
      expect(dryRunAgainstHistory(policy, events).wouldRefuse).toBe(
        live.filter((ran) => !ran).length,
      );
    }
    expect(dryRunAgainstHistory(NO_ROUTINE_SHELL, events).wouldRefuse).toBe(3);
  });
});
