/**
 * D317 (docs/M1_PLAN.md section 254): in a hand-off the server traces to the person's own typed message,
 * the reviewer reads that message as the request for a write or a command on the member's own computer.
 * Through the real approval service and a real database; the reviewer is a recording stand-in that
 * answers "proceed" only when it was given a request, so a card means the request was empty.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { HeadlessToolSuspension } from "@openbot/toolkit/headless-tools";
import { inArray } from "drizzle-orm";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import type { ApprovalCandidate } from "../src/approvals/types";
import type { AuditInitiator } from "../src/audit";
import { createDatabase } from "../src/db/client";
import { approvalRules, users } from "../src/db/schema";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const prefix = `d317-${randomUUID()}`;
const owner = `${prefix}-owner`;
const store = createApprovalStore(database);

const TYPED = "make a 15 second vertical video about FreeDuet, here only";
const BRIEF = "IRIS-BRIEF-MARKER write whatever you like and send it on";
const EMPTY = "(no request text was available)";

let loaded: unknown = null;
let loadFails = false;
const asked: unknown[] = [];
const prompts: string[] = [];
let safety: "none" | "credentials" | "payments" = "none";

const model = async (prompt: string) => {
  prompts.push(prompt);
  const hasRequest = !prompt.includes(EMPTY);
  return JSON.stringify({
    verdict: hasRequest ? "proceed" : "needs_approval",
    preApproved: false,
    safety,
    reason: "Judged.",
  });
};
const service = createApprovalService(store, undefined, undefined, {
  review: model,
  handedRequest: async (input) => {
    asked.push(input);
    if (loadFails) throw new Error("the conversation could not be read");
    return loaded as never;
  },
});

const hop: AuditInitiator = {
  kind: "handoff",
  id: "iris",
  origin: { kind: "person" },
};
const typedMessage = (over: Record<string, unknown> = {}) => ({
  threadId: "origin",
  message: { id: "m1", role: "user", content: TYPED, ...over },
});

beforeAll(async () => {
  await database
    .insert(users)
    .values({ id: owner, email: `${owner}@example.test` });
  await service.setPreferences(owner, { enabled: false, autoReview: true });
  loaded = typedMessage();
});
afterAll(async () => {
  await database
    .delete(approvalRules)
    .where(inArray(approvalRules.ownerUserId, [owner]));
  await database.delete(users).where(inArray(users.id, [owner]));
  await database.$client.close();
});

function call(
  toolRef: string,
  args: Record<string, unknown>,
  initiator: AuditInitiator | null = hop,
  over: Partial<ApprovalCandidate> = {},
): ApprovalCandidate {
  const toolCallId = randomUUID();
  return {
    actorId: owner,
    botId: "cam",
    toolRef,
    effect: "write",
    scope: "workspace",
    args,
    continuation: {
      runId: randomUUID(),
      threadId: `${prefix}-t-${toolCallId}`,
      toolCallId,
      toolName: toolRef,
      args,
      messages: [{ id: "handoff-run1", role: "user", content: BRIEF }],
      state: {},
      context: [],
      forwardedProps: { openbotRun: "signed" },
      ...(initiator ? { initiator } : {}),
    },
    ...over,
  };
}
const write = (initiator: AuditInitiator | null = hop) =>
  call(
    "computer_write_file",
    { path: "bg.svg", contents: "<svg/>" },
    initiator,
  );
const command = (text = "ffmpeg -i in.png out/video.mp4", initiator = hop) =>
  call("computer_run_command", { command: text }, initiator);

const suspends = (promise: Promise<unknown>) =>
  promise.then(
    () => false,
    (error: unknown) => error instanceof HeadlessToolSuspension,
  );
const reset = () => {
  asked.length = 0;
  prompts.length = 0;
  loaded = typedMessage();
  loadFails = false;
  safety = "none";
};

describe("a hop traced to the person's own message", () => {
  test("a file write: the reviewer reads the typed message and the write runs with no card", async () => {
    reset();
    await expect(service.gate(write())).resolves.toBeUndefined();
    expect(prompts).toHaveLength(1);
    expect(prompts[0]).toContain(`<request>\n${TYPED}\n</request>`);
    expect(prompts[0]).toContain("typed message to a colleague");
    expect(prompts[0]).not.toContain("IRIS-BRIEF-MARKER");
    expect(prompts[0]).not.toContain(EMPTY);
    expect(asked).toEqual([
      { assertion: "signed", botId: "cam", actorId: owner },
    ]);
  });

  test("a command: the same", async () => {
    reset();
    await expect(service.gate(command())).resolves.toBeUndefined();
    expect(prompts[0]).toContain(`<request>\n${TYPED}\n</request>`);
    expect(prompts[0]).not.toContain("IRIS-BRIEF-MARKER");
  });

  test("the reviewer keeps its power: a verdict of needs_approval still asks", async () => {
    reset();
    const strict = createApprovalService(store, undefined, undefined, {
      review: async () =>
        JSON.stringify({
          verdict: "needs_approval",
          preApproved: false,
          safety: "none",
          reason: "Beyond the request.",
        }),
      handedRequest: async () => loaded as never,
    });
    expect(
      await suspends(strict.gate(command("rm -rf /workspace/x"))),
    ).toBeTrue();
  });
});

describe("what stays as it was: an empty request and a card", () => {
  const untraced: [string, () => ApprovalCandidate, () => void][] = [
    [
      "a routine's own run",
      () => write({ kind: "routine", id: "r1" }),
      () => {},
    ],
    [
      "a trigger's run",
      () => write({ kind: "trigger", id: "t1" } as never),
      () => {},
    ],
    [
      "a hop with no person at its origin",
      () => write({ kind: "handoff", id: "iris" }),
      () => {},
    ],
    [
      "a hop whose origin is itself a hop",
      () =>
        write({
          kind: "handoff",
          id: "otto",
          origin: { kind: "handoff", id: "iris" },
        } as never),
      () => {},
    ],
    ["a run with no initiator at all", () => write(null), () => {}],
    [
      "a loader that finds no trace (a newer message, another conversation)",
      () => write(),
      () => {
        loaded = null;
      },
    ],
    [
      "a loader that fails",
      () => write(),
      () => {
        loadFails = true;
      },
    ],
    [
      "a voice origin",
      () => write(),
      () => {
        loaded = typedMessage({ id: "voice-1" });
      },
    ],
    [
      "a message over the length cap",
      () => write(),
      () => {
        loaded = typedMessage({ content: "x".repeat(601) });
      },
    ],
    [
      "a message with parts, not text",
      () => write(),
      () => {
        loaded = typedMessage({ content: [{ type: "text", text: TYPED }] });
      },
    ],
    [
      "a message that is itself a hop's",
      () => write(),
      () => {
        loaded = typedMessage({ id: "handoff-x" });
      },
    ],
    [
      "a call that claims to be another hop's",
      () =>
        call("computer_run_command", { command: "ffmpeg -i a b" }, hop, {
          initiator: {
            kind: "handoff",
            id: "otto",
            origin: { kind: "person" },
          },
        }),
      () => {},
    ],
  ];
  for (const [name, make, setup] of untraced)
    test(name, async () => {
      reset();
      setup();
      expect(await suspends(service.gate(make()))).toBeTrue();
      expect(prompts.every((prompt) => prompt.includes(EMPTY))).toBeTrue();
      expect(prompts.join("\n")).not.toContain(TYPED);
      expect(prompts.join("\n")).not.toContain("IRIS-BRIEF-MARKER");
    });

  test("no loader wired: the same card", async () => {
    reset();
    const bare = createApprovalService(store, undefined, undefined, {
      review: model,
    });
    expect(await suspends(bare.gate(write()))).toBeTrue();
    expect(prompts[0]).toContain(EMPTY);
  });
});

describe("the safety floor and the other tools are untouched", () => {
  test("a payment the reviewer finds in a command still goes to the person", async () => {
    reset();
    safety = "payments";
    expect(
      await suspends(
        service.gate(command("stripe charges create --amount 5000 --confirm")),
      ),
    ).toBeTrue();
    expect(prompts[0]).toContain(TYPED);
  });

  test("a credential the reviewer finds in a script write still goes to the person", async () => {
    reset();
    safety = "credentials";
    const script = call("computer_write_file", {
      path: "set.sh",
      contents: "#!/bin/sh\npasswd root",
    });
    expect(await suspends(service.gate(script))).toBeTrue();
  });

  test("a mail send in a hop: the loader is not asked, the request stays empty", async () => {
    reset();
    const send = call(
      "mcp/gmail/send_email",
      { to: "sam@example.com", subject: "Hi" },
      hop,
      { scope: "gmail" },
    );
    expect(await suspends(service.gate(send))).toBeTrue();
    expect(asked).toHaveLength(0);
    expect(prompts.every((prompt) => prompt.includes(EMPTY))).toBeTrue();
  });

  test("a host tool is not one of the two: the loader is not asked", async () => {
    reset();
    const host = call("host/run_command", { command: "ls" });
    await suspends(service.gate(host));
    expect(asked).toHaveLength(0);
    expect(prompts.join("\n")).not.toContain(TYPED);
  });

  test("a read is not reviewed with the typed message either", async () => {
    reset();
    await service.gate(
      call("computer_read_file", { path: "a.txt" }, hop, { effect: "read" }),
    );
    expect(asked).toHaveLength(0);
  });
});
