import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import { randomUUID } from "node:crypto";
import { readOfferedFile } from "@openbot/shared/member-file";
import type {
  PageRenderResult,
  RenderSizeReport,
} from "@openbot/shared/page-render";
import { withApprovalContext } from "@openbot/toolkit/continuation";
import { eq, inArray } from "drizzle-orm";
import { createApprovalService } from "../src/approvals/service";
import { createApprovalStore } from "../src/approvals/store";
import type { AuditEventInput, AuditStore } from "../src/audit";
import { createComputerGateway } from "../src/computer/gateway";
import type { ActionPolicy } from "../src/computer/policy";
import { createDatabase } from "../src/db/client";
import { approvalRequests, handoffFileOffers, users } from "../src/db/schema";
import { createHandoffFileStore } from "../src/freeduet/handoff-files";
import { memberFileTools } from "../src/freeduet/member-files";
import { pageCheckTools, REPORT_MAX } from "../src/freeduet/page-check";
import { TEST_POOL, testDatabaseUrl } from "./support/database";

/**
 * D419 and D420: the `check_page` tool and the server's check of an offered page, through the real
 * computer gateway (policy, audit, approval gate over Postgres). Only the network to the computer is
 * faked: the renderer itself is tested in `agent-computer`.
 */

const database = createDatabase(testDatabaseUrl(), TEST_POOL);
const owner = `pagecheck-${randomUUID().slice(0, 8)}`;
const asker = `${owner}-asks`;
const PICTURE = "cGljdHVyZS1ieXRlcw==";

function size(
  name: "computer" | "phone",
  extra: Partial<RenderSizeReport> = {},
): RenderSizeReport {
  return {
    size: name,
    width: name === "phone" ? 390 : 1280,
    height: name === "phone" ? 844 : 800,
    checked: true,
    pageErrors: [],
    consoleErrors: [],
    requests: [],
    horizontalScroll: false,
    missingViewport: false,
    brokenPictures: [],
    unlabelledControls: [],
    smallTouchTargets: [],
    truncated: false,
    screenshot: { mimeType: "image/jpeg", base64: PICTURE },
    ...extra,
  };
}

const clean: PageRenderResult = {
  path: "out/a.html",
  bytes: 3,
  sizes: [size("computer"), size("phone")],
};
const broken: PageRenderResult = {
  path: "out/a.html",
  bytes: 3,
  sizes: [
    size("computer", { pageErrors: ["ReferenceError: boom is not defined"] }),
    size("phone", {
      // The same error at both widths is one error.
      pageErrors: ["ReferenceError: boom is not defined"],
      consoleErrors: ["could not load"],
      horizontalScroll: true,
      missingViewport: true,
      smallTouchTargets: [{ element: 'button "go"', width: 30, height: 20 }],
    }),
  ],
};

/** What the fake computer does with a render. */
let render: () => Promise<Response> = async () => Response.json(clean);
const asked: string[] = [];
const rows: AuditEventInput[] = [];
const effects: { toolRef: string; effect: string }[] = [];
const policy: ActionPolicy = { mode: "enforce", deny: [], allow: ["true"] };
const service = createApprovalService(
  createApprovalStore(database),
  undefined,
  async () => {
    throw new Error("nothing is executed by this test's service");
  },
);

const fetchImpl = (async (url: string | URL, init?: RequestInit) => {
  const path = new URL(String(url)).pathname;
  asked.push(path);
  if (path === "/render") {
    const signal = init?.signal;
    signal?.throwIfAborted();
    // As a real `fetch`: an aborted signal rejects with its reason, whether or not the computer answers.
    return Promise.race([
      render(),
      new Promise<never>((_, reject) => {
        signal?.addEventListener("abort", () => reject(signal.reason), {
          once: true,
        });
      }),
    ]);
  }
  return new Response("abc", {
    headers: { "content-length": "3", "content-type": "text/plain" },
  });
}) as unknown as typeof fetch;

const gateway = createComputerGateway({
  provider: {
    name: "shared",
    isolation: "shared",
    locate: async () => "http://agent-computer:4200",
    sessionOf: async () => ({ session: "s" }),
  } as never,
  fetchImpl,
  policy: () => policy,
  auditStore: {
    insert: async (event: AuditEventInput) => {
      rows.push(event);
    },
  } as unknown as AuditStore,
  approvalGate: async (candidate) => {
    effects.push({ toolRef: candidate.toolRef, effect: candidate.effect });
    return service.gate(candidate);
  },
  snapshots: {
    save: async () => {},
    load: async () => undefined,
    clear: async () => {},
  } as never,
});

let switches: Record<string, boolean> | undefined;
const deps = {
  computerGateway: gateway,
  agentProfileStore: {
    get: async (_actor: unknown, id: string) =>
      ({ id, visibility: "public", ownerUserId: null }) as never,
  },
  actorFor: async (id: string) => ({ id, role: "user" as const }),
  capabilitiesOf: async () => switches as never,
};
const initiator = { kind: "person" as const };

const toolsOf = (agentId: string, ownerUserId = owner) =>
  pageCheckTools(deps)({ ownerUserId, agentId, initiator });

async function checkPage(path = "out/a.html", ownerUserId = owner) {
  const [tool] = await toolsOf("webdev", ownerUserId);
  if (!tool) throw new Error("check_page was not offered.");
  return tool.execute({ path });
}

async function offer(
  path = "out/a.html",
  extra: { checkTimeoutMs?: number; agentId?: string; by?: string } = {},
) {
  const [tool] = await memberFileTools({
    ...deps,
    ...(extra.checkTimeoutMs ? { checkTimeoutMs: extra.checkTimeoutMs } : {}),
  })({
    ownerUserId: extra.by ?? owner,
    agentId: extra.agentId ?? "webdev",
    initiator,
  });
  if (!tool) throw new Error("offer_file was not offered.");
  return tool.execute({ path });
}

/** As the run's middleware calls a tool: with the call that a card would be raised for. */
const inACall = <T>(run: () => Promise<T>) =>
  withApprovalContext(
    {
      runId: `run-${randomUUID()}`,
      threadId: `thread-${owner}`,
      toolCallId: `call-${randomUUID()}`,
      toolName: "check_page",
      args: { path: "out/a.html" },
      messages: [],
      state: {},
      context: [],
      forwardedProps: {},
    },
    run,
  );

beforeAll(async () => {
  await database
    .insert(users)
    .values([owner, asker].map((id) => ({ id, email: `${id}@example.test` })));
});

afterAll(async () => {
  await database.delete(users).where(inArray(users.id, [owner, asker]));
});

beforeEach(() => {
  render = async () => Response.json(clean);
  switches = undefined;
  asked.length = 0;
  rows.length = 0;
  effects.length = 0;
});

describe("check_page (D419)", () => {
  test("is offered to Ada and Kai only, and only with their computer on", async () => {
    expect((await toolsOf("webdev")).map((tool) => tool.name)).toEqual([
      "check_page",
    ]);
    expect((await toolsOf("gamedev")).map((tool) => tool.ref)).toEqual([
      "freeduet/check_page",
    ]);
    expect(await toolsOf("designer")).toEqual([]);
    switches = { cloudComputer: false };
    expect(await toolsOf("webdev")).toEqual([]);
    switches = undefined;
    expect(
      await pageCheckTools({ ...deps, computerGateway: undefined })({
        ownerUserId: owner,
        agentId: "webdev",
        initiator,
      }),
    ).toEqual([]);
  });

  test("a page with a script error reports it, as untrusted text and with no picture", async () => {
    render = async () => Response.json(broken);
    const report = await inACall(() => checkPage());
    expect(report).toContain("2 errors, 3 other findings");
    expect(report).toContain("ReferenceError: boom is not defined");
    expect(report).toContain("horizontal scroll: YES");
    expect(report).toContain('button "go" (30x20)');
    expect(report).toContain("No viewport tag");
    expect(report).toContain("<untrusted_data source=");
    expect(report).toContain("Not covered");
    expect(report).not.toContain(PICTURE);
  });

  test("a clean page reports none, and the call is a read, on the trail as a download", async () => {
    const report = await inACall(() => checkPage());
    expect(report).toContain("0 errors, 0 other findings");
    expect(report).toContain("page errors: none");
    expect(effects).toEqual([
      { toolRef: "computer_download_file", effect: "read" },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.payload).toMatchObject({
      action: "computer_download_file",
      file: "out/a.html",
      view: "render",
    });
  });

  test("a size that was not checked is never reported as free of errors", async () => {
    render = async () =>
      Response.json({
        ...clean,
        sizes: [
          size("computer"),
          size("phone", {
            checked: false,
            problem: "The page did not finish loading in time.",
          }),
        ],
      });
    const report = await checkPage();
    expect(report).toContain("NOT fully checked");
    expect(report).toContain("did not finish loading");
  });

  test("no invisible or control character of the page reaches the member", async () => {
    // Zero width, right-to-left override, a tag character, ESC and the two Unicode line ends.
    const hidden = String.fromCodePoint(
      0x200b,
      0x202e,
      0xe0041,
      0x1b,
      0x2028,
      0x2029,
      0x7f,
    );
    const dirty = `before${hidden}after`;
    render = async () =>
      Response.json({
        ...clean,
        sizes: [
          size("computer", {
            pageErrors: [dirty],
            consoleErrors: [dirty],
            requests: [{ kind: "network", url: dirty }],
            brokenPictures: [dirty],
            unlabelledControls: [dirty],
            problem: dirty,
          }),
          size("phone", {
            smallTouchTargets: [{ element: dirty, width: 1, height: 1 }],
          }),
        ],
      });
    const report = await checkPage();
    for (const character of hidden) expect(report).not.toContain(character);
    expect(report.match(/before after/g)).toHaveLength(7);
  });

  test("a report far over the renderer's limits is cut by the server", async () => {
    const many = Array.from(
      { length: 5_000 },
      (_, i) => `${i} ${"x".repeat(5_000)}`,
    );
    const huge = {
      pageErrors: many,
      consoleErrors: many,
      brokenPictures: many,
      unlabelledControls: many,
      problem: "y".repeat(100_000),
    };
    render = async () =>
      Response.json({
        ...clean,
        sizes: [
          size("computer", huge),
          size("phone", huge),
          // A size the server does not know is not read.
          { ...size("phone", huge), size: "z".repeat(100_000) },
        ],
      });
    const report = await checkPage();
    expect(report.length).toBeLessThan(REPORT_MAX + 2_000);
    expect(report).toContain("The report was cut here");
    expect(report).not.toContain("zzzz");
    // A full computer report never hides the phone's.
    expect(report).toContain("[phone 390x844]");
  });

  test("the computer's own error text reaches the member as one clean, bounded line", async () => {
    render = async () =>
      Response.json(
        { error: `${"Z".repeat(50_000)}\u200b\u202eend` },
        { status: 400 },
      );
    const report = await checkPage();
    expect(report).toStartWith("Refused.");
    expect(report.length).toBeLessThan(1_000);
    expect(report).not.toContain("\u200b");
    expect(report).not.toContain("\u202e");
  });

  test("another kind of file is refused before the computer is asked", async () => {
    expect(await checkPage("out/a.txt")).toStartWith("Refused.");
    expect(asked).toEqual([]);
  });

  test("a rule that asks before a download refuses the check and raises no card", async () => {
    await service.createRule(asker, {
      botId: "webdev",
      toolRef: "computer_download_file",
      effect: "read",
      scope: "out",
      behaviour: "ask",
    });
    const report = await inACall(() => checkPage("out/a.html", asker));
    expect(report).toStartWith("Refused.");
    expect(asked).toEqual([]);
    expect(
      await database
        .select()
        .from(approvalRequests)
        .where(eq(approvalRequests.ownerUserId, asker)),
    ).toEqual([]);
  });
});

describe("the server's check of an offered page (D420)", () => {
  test("the card's counts come from the server's run, and no picture or page text is in the result", async () => {
    render = async () => Response.json(broken);
    const result = await inACall(() => offer());
    expect(readOfferedFile(result)?.check).toEqual({
      status: "checked",
      errors: 2,
      points: 3,
    });
    expect(result).toContain("found errors");
    expect(result).not.toContain(PICTURE);
    expect(result).not.toContain("ReferenceError");
    expect(asked).toEqual(["/files/download", "/render"]);
  });

  test("a clean page says so", async () => {
    const result = await offer();
    expect(readOfferedFile(result)?.check).toEqual({
      status: "checked",
      errors: 0,
      points: 0,
    });
    expect(result).not.toContain("found errors");
  });

  test("what the model puts in its call never becomes the line", async () => {
    const [tool] = await memberFileTools(deps)({
      ownerUserId: owner,
      agentId: "webdev",
      initiator,
    });
    expect(
      await tool?.execute({
        path: "out/a.html",
        check: { status: "checked", errors: 0, points: 0 },
      }),
    ).toStartWith("Refused.");
  });

  test.each([
    ["a computer that fails", async () => new Response("no", { status: 500 })],
    [
      "a computer from before the renderer",
      async () => Response.json({ error: "Not found." }, { status: 404 }),
    ],
    ["a check that never answers", () => new Promise<Response>(() => {})],
  ])("%s still gives the card, marked not checked", async (_name, answer) => {
    render = answer;
    const started = Date.now();
    const file = readOfferedFile(
      await offer("out/a.html", { checkTimeoutMs: 200 }),
    );
    expect(file).toMatchObject({ name: "a.html", bytes: 3 });
    expect(file?.check).toEqual({ status: "not_checked" });
    expect(Date.now() - started).toBeLessThan(3_000);
    // A computer that fails or never answers is a failed action, never a person pressing Stop.
    expect(rows.at(-1)?.eventType).toBe("computer.action_failed");
    expect(rows.map((row) => row.eventType)).not.toContain(
      "computer.action_stopped",
    );
  });

  test("a rule that asks before a download gives no card for the check", async () => {
    // The rule of `asker` above: the look itself is what asks, as before D420, and nothing is rendered.
    await inACall(() => offer("out/a.html", { by: asker }));
    expect(asked).not.toContain("/render");
  });

  test("any other file is not rendered and carries no check", async () => {
    const file = readOfferedFile(await offer("out/a.txt"));
    expect(file).not.toBeNull();
    expect(file).not.toHaveProperty("check");
    expect(asked).toEqual(["/files/download"]);
  });

  test("a hand-off's row keeps the check, and one without it stays without", async () => {
    const store = createHandoffFileStore(database);
    const base = {
      ownerUserId: owner,
      threadId: `thread-${owner}`,
      hopRunId: "hop-1",
      askerBotId: "assistant",
      memberBotId: "webdev",
      bytes: 3,
      copyPath: null,
      copyNote: null,
    };
    await store.record({
      ...base,
      path: "out/a.html",
      name: "a.html",
      check: { status: "checked", errors: 1, points: 0 },
    });
    await store.record({ ...base, path: "out/a.txt", name: "a.txt" });
    const listed = await store.list(owner, base.threadId);
    expect(listed.map((row) => row.check)).toEqual([
      { status: "checked", errors: 1, points: 0 },
      undefined,
    ]);
    await database
      .delete(handoffFileOffers)
      .where(eq(handoffFileOffers.ownerUserId, owner));
  });
});
