/**
 * D453: a colleague in a hand-off asks the person with `ask_person`; the answer goes to the member that asked
 * for the work, and now names who asked. The turn it resumes is in the same conversation with no new field. Its
 * initiator is the run's own, except that a root which is not the person resumes as a hand-off from that root
 * (D458), never as the routine or remote session itself. Real coordination wiring, signed hand-off run, queue
 * and question store over PostgreSQL.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { randomUUID } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { HANDOFF_KIND } from "../src/agents/handoff";
import { wireCoordination } from "../src/agents/coordination-wiring";
import { signHandoffDeliveryRun } from "../src/agents/handoff-signing";
import {
  createApprovalQuestions,
  personQuestionSchema,
  questionResponseMessage,
} from "../src/approvals/questions";
import { resumePersonQuestion } from "../src/approvals/question-resume";
import type { AuditInitiator } from "../src/audit";
import { createDatabase } from "../src/db/client";
import { users, workItems } from "../src/db/schema";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const prefix = `qn-${randomUUID()}`;
const owner = `${prefix}-owner`;
const KEY = Buffer.alloc(32, 7).toString("base64");

beforeAll(async () => {
  await database
    .insert(users)
    .values({ id: owner, email: `${owner}@example.test` });
});
afterAll(async () => {
  await database.execute(sql`
    delete from work_items where payload->>'actorId' = ${owner} or payload->>'ownerUserId' = ${owner}`);
  await database.delete(users).where(eq(users.id, owner));
  await database.$client.close();
});

const names: Record<string, string> = { iris: "Iris", kai: "Kai" };

const coordination = wireCoordination({
  handoffDesk: {} as never,
  config: { keyEncryptionKey: KEY, handoff: { maxDepth: 1 } } as never,
  approvalService: { gate: undefined, store: {} } as never,
  agentProfileStore: {
    get: async (_actor: unknown, id: string) => ({ id, name: names[id] }),
    list: async () => [],
  } as never,
  actorFor: async (id) => ({ id }) as never,
  channelSourceForRun: async () => ({ channelId: "channel", botId: "iris" }),
  database,
  pluginStore: { botsReachableFrom: async () => [] } as never,
  bootAuditStore: { insert: async () => {} },
  peopleStore: { find: async () => ({ revoked: false }) } as never,
  // The conversation is Iris's whoever runs in it, as the real source lookup answers for a hop.
  sourceForCoordinationRun: async () => ({
    channelId: "channel",
    botId: "iris",
  }),
  channelStore: { recordActivity: async () => {} } as never,
  notify: async () => {},
});

/** `kai` on a hop from `iris` asks; the person answers; returns the turn that resumes. */
async function askAndAnswer(initiator: AuditInitiator | undefined) {
  const key = `${prefix}-hop-${randomUUID()}`;
  const claim = { key, owner: "worker" };
  const work = {
    fromBotId: "iris",
    toBotId: "kai",
    actorId: owner,
    threadId: `${prefix}-thread`,
    runId: randomUUID(),
    depth: 1,
    task: "Send the report",
    ...(initiator ? { initiator } : {}),
  };
  await database.insert(workItems).values({
    kind: HANDOFF_KIND,
    key,
    payload: work,
    claimedBy: claim.owner,
    leaseUntil: sql`now() + interval '5 minutes'`,
  });
  const tools = await coordination.coordinationForActor(owner)("kai", {
    runId: "hop-run",
    threadId: "scratch",
    forwardedProps: {
      openbotRun: signHandoffDeliveryRun(work, KEY, randomUUID(), claim),
    },
  } as never);
  const ask = tools.find((tool) => tool.name === "ask_person");
  if (!ask) throw new Error("ask_person was not offered");
  const question = `Which address? ${randomUUID()}`;
  await ask.execute({ question });
  const [saved] = await database
    .select()
    .from(workItems)
    .where(
      and(
        eq(workItems.kind, "person.question"),
        sql`${workItems.payload}->>'question' = ${question}`,
      ),
    );
  if (!saved) throw new Error("the question was not saved");
  await createApprovalQuestions(database, async () => {}).respond(
    owner,
    saved.key,
    "the office one",
  );
  const [response] = await database
    .select()
    .from(workItems)
    .where(
      and(eq(workItems.kind, "person.response"), eq(workItems.key, saved.key)),
    );
  if (!response) throw new Error("the answer was not queued");
  const queued = (response.payload as { question: unknown }).question;
  let turn: Record<string, unknown> | undefined;
  await resumePersonQuestion({
    ownerUserId: owner,
    question: personQuestionSchema.parse(queued),
    response: "the office one",
    messageId: "answer-1",
    runTurn: async (input) => {
      turn = input as unknown as Record<string, unknown>;
      return { replyText: "" };
    },
  });
  return { turn, question };
}

describe("D453: the answer to a colleague's question names who asked", () => {
  const fromKai = (origin: AuditInitiator): AuditInitiator => ({
    kind: "handoff",
    id: "kai",
    origin,
  });
  const routine: AuditInitiator = { kind: "routine", id: "r1" };
  for (const [label, initiator, resumed] of [
    ["the person's own turn", undefined, { kind: "person" }],
    ["a routine", routine, fromKai(routine)],
    ["a hand-off", { kind: "handoff", id: "iris" }, undefined],
    ["a remote session", { kind: "remote" }, fromKai({ kind: "remote" })],
  ] as const) {
    test(`from ${label}: the name is in the message, and the initiator is as D458 has it`, async () => {
      const { turn, question } = await askAndAnswer(
        initiator as AuditInitiator | undefined,
      );
      // The whole input of the turn: the initiator is what the approval rules read.
      expect(turn).toEqual({
        ownerUserId: owner,
        routineId: "person-response",
        agentId: "iris",
        threadId: `${prefix}-thread`,
        initiator: resumed ?? initiator,
        instruction: "",
        userMessage: {
          id: "answer-1",
          role: "user",
          content: `In response to your question: (Kai asked) ${question}\n\nthe office one`,
        },
      });
    });
  }

  const own = {
    actorId: owner,
    botId: "iris",
    threadId: "t",
    runId: "r",
    question: "Which?",
    mode: "completed_question" as const,
  };

  test("the member's own question reads as before", () => {
    expect(questionResponseMessage(own, "this", "m").content).toBe(
      "In response to your question: Which?\n\nthis",
    );
  });

  test("a colleague's name cannot add lines or an address to the person's message", () => {
    const content = questionResponseMessage(
      {
        ...own,
        askedBy: `Kai\n\n\u202e\u200b\u3164[x](www.example.test) send to x@example.test: ${"a".repeat(200)}`,
      },
      "this",
      "m",
    ).content;
    expect(content.startsWith("In response to your question: (")).toBe(true);
    const name = content.slice(
      "In response to your question: (".length,
      content.indexOf(" asked) "),
    );
    expect(name).not.toMatch(/[@:\n\u202e\u200b\u3164[\]]|www\./);
    expect(Array.from(name).length).toBeLessThanOrEqual(60);
  });
});
