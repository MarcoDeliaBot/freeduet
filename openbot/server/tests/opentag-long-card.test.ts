/**
 * D357: a chat card cannot show a script longer than 2000 characters whole, so the channel offers no
 * Allow for it: no card is sent, and an allow answer is refused by the server. A short card is as before.
 */
import { expect, test } from "bun:test";
import { TOO_LONG_TO_REVIEW_REASON } from "../src/approvals/policy";
import { interruptIdForApproval } from "../src/delivery/opentag";
import {
  handleOpenTagRun,
  type OpenTagAgentDeps,
} from "../src/delivery/opentag-agent";

const SECRET = "long-card-secret";
const USER = "slack:T1:U1";
const THREAD = "long-card-thread";
const ID = "11111111-2222-3333-4444-555555555555";

function setup(args: unknown, reason?: string) {
  const decided: string[] = [];
  const binding = {
    id: "b",
    ownerUserId: "owner",
    channelId: "c",
    agentId: "bot",
    threadId: THREAD,
  };
  const deps = {
    opentag: { authenticates: (h: string | null) => h === `Bearer ${SECRET}` },
    router: {
      converse: async () => ({
        kind: "replied",
        binding,
        inboxId: "i",
        replyText: "",
        extras: { approvals: [ID], questions: [] },
      }),
      notify: async () => undefined,
    },
    store: {
      findBinding: async () => binding,
      botIdentity: async () => ({ name: "Bot" }),
    },
    scopeFor: async () => ({ ...binding }),
    approvals: {
      store: {
        get: async () => ({
          status: "pending",
          action: {
            botId: "bot",
            toolRef: "computer_write_file",
            effect: "write",
            threadId: THREAD,
            args,
            policy: { source: "always_ask", ...(reason ? { reason } : {}) },
          },
        }),
      },
      decide: async (_o: string, id: string, d: string) => {
        decided.push(`${id}:${d}`);
      },
      answerQuestion: async () => undefined,
      inbox: async () => ({ questions: [] }),
    },
  } as unknown as OpenTagAgentDeps;
  return { deps, decided };
}

const run = (extra: Record<string, unknown>) =>
  new Request("http://openbot.test/opentag", {
    method: "POST",
    headers: {
      authorization: `Bearer ${SECRET}`,
      "content-type": "application/json",
    },
    body: JSON.stringify({
      threadId: THREAD,
      runId: crypto.randomUUID(),
      messages: [],
      context: [
        {
          description: "openbot.sender",
          value: JSON.stringify({
            user: USER,
            conversation: { id: "D1", kind: "im" },
            mentioned: false,
          }),
        },
      ],
      tools: [],
      ...extra,
    }),
  });
const message = (text: string) => ({
  messages: [{ id: crypto.randomUUID(), role: "user", content: text }],
});
const answerWith = (confirmed: boolean) => ({
  forwardedProps: {
    command: {
      resume: { [interruptIdForApproval(ID)]: { confirmed, by: USER } },
    },
  },
});

const long = { path: "scripts/a.py", contents: "a".repeat(7000) };

test("a 7,000-character script gets no card in a channel and says so", async () => {
  const { deps } = setup(long, TOO_LONG_TO_REVIEW_REASON);
  const text = await (await handleOpenTagRun(deps, run(message("go")))).text();
  expect(text).not.toContain("confirm_write");
  expect(text).toContain("characters long");
  expect(text).toContain("OpenBot");
});

test("an allow answer to it from the channel is refused; a refusal still goes through", async () => {
  const { deps, decided } = setup(long, TOO_LONG_TO_REVIEW_REASON);
  const allowed = await (
    await handleOpenTagRun(deps, run(answerWith(true)))
  ).text();
  expect(allowed).toContain("Nothing was decided");
  expect(decided).toEqual([]);
  const refused = await (
    await handleOpenTagRun(deps, run(answerWith(false)))
  ).text();
  expect(refused).toContain("Denied");
  expect(decided).toEqual([`${ID}:deny`]);
});

test("a short card is unchanged: it has the card and an allow works", async () => {
  const { deps, decided } = setup({ path: "a.py", contents: "print(1)" });
  const text = await (await handleOpenTagRun(deps, run(message("go")))).text();
  expect(text).toContain("confirm_write");
  const ok = await (await handleOpenTagRun(deps, run(answerWith(true)))).text();
  expect(ok).toContain("Allowed once");
  expect(decided).toEqual([`${ID}:allow_once`]);
});
