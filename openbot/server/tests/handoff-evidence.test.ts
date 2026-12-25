import { describe, expect, test } from "bun:test";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import {
  AbstractAgent,
  type BaseEvent,
  EventType,
  type RunAgentInput,
} from "@ag-ui/client";
import { offeredFileResult } from "@openbot/shared/member-file";
import { Observable } from "rxjs";
import { createHandoffDelivery } from "../src/agents/handoff-delivery";
import { CALLBACK_FAILURES } from "../src/agents/handoff-evidence";
import {
  createHandoffRunner,
  type HandoffWork,
} from "../src/agents/handoff-runner";
import { serverTurnAdmission } from "../src/agents/turn-admission";
import type { AuditStore } from "../src/audit";
import { createComputerGateway } from "../src/computer/gateway";
import { createHeadlessComputerTools } from "../src/computer/headless-tools";
import { createSharedComputerProvider } from "../src/computer/provider";
import type { WorkItem, WorkQueue } from "../src/work/queue";

/**
 * D426. What a hop's run shows happened is recorded by the server and given to the member that asked,
 * with the answer: the files, snapshots and tools, the citations it found and did not find, and the
 * actions whose outcome is unknown.
 *
 * Real: the delivery, the runner, the headless tools middleware, the computer tools and the gateway.
 * The member is a scripted AG-UI agent, one tool call per segment, then its words.
 */

const LINE = "the page is open and the report is saved";

const WORK: HandoffWork = {
  fromBotId: "freeduet",
  toBotId: "otto",
  actorId: "user-1",
  threadId: "thread-1",
  runId: "run-1",
  depth: 1,
  task: "Make the report",
  toName: "Otto",
  doneWhen: LINE,
};

/** A step of the script: a tool call, and for a tool the member's own engine runs, its result. */
type Step = { tool: string; args?: unknown; result?: string };

class ScriptedMember extends AbstractAgent {
  seen: string[] = [];
  constructor(
    private readonly steps: Step[],
    private readonly words: string,
  ) {
    super({});
  }
  run(input: RunAgentInput): Observable<BaseEvent> {
    const done = input.messages.filter(
      (message) => message.role === "tool",
    ).length;
    const asked = input.messages.find((message) => message.role === "user");
    this.seen.push(String(asked?.content ?? ""));
    const headless = this.steps.filter((step) => step.result === undefined);
    return new Observable((subscriber) => {
      const emit = (event: object) => subscriber.next(event as BaseEvent);
      emit({
        type: EventType.RUN_STARTED,
        threadId: input.threadId,
        runId: input.runId,
      });
      if (done === 0)
        this.steps.forEach((step, index) => {
          if (step.result === undefined) return;
          emit({
            type: EventType.TOOL_CALL_START,
            toolCallId: `own-${index}`,
            toolCallName: step.tool,
          });
          emit({ type: EventType.TOOL_CALL_END, toolCallId: `own-${index}` });
          emit({
            type: EventType.TOOL_CALL_RESULT,
            messageId: `result-${index}`,
            toolCallId: `own-${index}`,
            role: "tool",
            content: step.result,
          });
        });
      // Tool messages of the engine's own calls are counted apart from the computer's.
      const computerDone = input.messages.filter(
        (message) =>
          message.role === "tool" && message.toolCallId.startsWith("call-"),
      ).length;
      const next = headless[computerDone];
      if (next) {
        const id = `call-${computerDone}`;
        emit({
          type: EventType.TOOL_CALL_START,
          toolCallId: id,
          toolCallName: next.tool,
        });
        emit({
          type: EventType.TOOL_CALL_ARGS,
          toolCallId: id,
          delta: JSON.stringify(next.args ?? {}),
        });
        emit({ type: EventType.TOOL_CALL_END, toolCallId: id });
      } else {
        emit({
          type: EventType.TEXT_MESSAGE_START,
          messageId: "say",
          role: "assistant",
        });
        emit({
          type: EventType.TEXT_MESSAGE_CONTENT,
          messageId: "say",
          delta: this.words,
        });
        emit({ type: EventType.TEXT_MESSAGE_END, messageId: "say" });
      }
      emit({
        type: EventType.RUN_FINISHED,
        threadId: input.threadId,
        runId: input.runId,
      });
      subscriber.complete();
    });
  }
}

/** A computer that carries a click out and drops the answer; everything else answers. */
async function computer() {
  const clicks: string[] = [];
  const server = createServer((request, response) => {
    const route = (request.url ?? "").split("?")[0] ?? "";
    request.resume();
    request.on("end", () => {
      if (route === "/click") {
        clicks.push(route);
        request.socket.destroy();
        return;
      }
      response.writeHead(200, { "content-type": "application/json" });
      response.end(
        JSON.stringify(
          route === "/snapshot"
            ? {
                snapshotId: 4,
                url: "https://example.com/report",
                title: "Report",
                truncated: false,
                elements: [{ ref: "e1", role: "button", name: "Save" }],
              }
            : route === "/exec"
              ? { exitCode: 1, stdout: "", stderr: "no", timedOut: false }
              : { url: "https://example.com/report", title: "R", text: "t" },
        ),
      );
    });
  });
  await new Promise<void>((resolve) =>
    server.listen(0, "127.0.0.1", () => resolve()),
  );
  return {
    clicks,
    base: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}

/** Runs one forward hop and returns the relay the asking member would be given. */
async function relayOf(input: {
  steps: Step[];
  words: string;
  work?: HandoffWork;
  attempts?: number;
}) {
  const machine = await computer();
  const auditStore: AuditStore = { insert: async () => undefined };
  const gateway = createComputerGateway({
    provider: createSharedComputerProvider({ baseUrl: machine.base }),
    auditStore,
    policy: () => ({ mode: "enforce", deny: [], allow: ["true"] }),
  });
  const member = new ScriptedMember(input.steps, input.words);
  const delivery = createHandoffDelivery({
    admission: serverTurnAdmission,
    agentFor: async () => member,
    history: async () => [],
    newRunId: () => "run-2",
    mintThreadId: () => "scratch",
    lock: {
      acquire: async () => ({ runId: "platform-run" }),
      renew: async () => undefined,
      release: async () => undefined,
    },
    toolsForTurn: async () =>
      createHeadlessComputerTools({
        gateway,
        botId: "otto",
        actor: { id: "user-1" },
      }),
    runner: {
      run: ({ agent, input: request }) =>
        new Observable<BaseEvent>((subscriber) => {
          const asked = request as RunAgentInput;
          agent
            .runAgent({ runId: asked.runId, tools: asked.tools })
            .then(() => subscriber.complete())
            .catch((error: unknown) => subscriber.error(error));
        }),
    },
  });
  const offered: Record<string, unknown>[] = [];
  const queue = {
    claim: async () =>
      [
        {
          kind: "bot.message",
          key: "run-1:abc",
          payload: input.work ?? WORK,
          attempts: input.attempts ?? 1,
        },
      ] as unknown as WorkItem[],
    renew: async () => true,
    finish: async () => true,
    release: async () => true,
    offer: async (item: { payload?: Record<string, unknown> }) => {
      offered.push(item.payload ?? {});
      return "queued";
    },
  } as unknown as WorkQueue;
  const report = await createHandoffRunner({
    queue,
    owner: "replica-a",
    sign: () => "signed",
    auditStore,
    delivery,
  }).sweep();
  machine.close();
  expect(report.skipped).toEqual([]);
  return {
    task: String(offered[0]?.task ?? ""),
    asked: member.seen[0] ?? "",
    clicks: machine.clicks,
  };
}

const offer = (path: string): Step => ({
  tool: "mcp__freeduet__offer_file",
  result: offeredFileResult(
    {
      botId: "otto",
      path,
      name: path.split("/").pop() ?? path,
      bytes: 10,
    },
    "ok",
  ),
});

const NOT_DONE = /Do not say the job is done if a part of it has no evidence/;

describe("the evidence record of a hop (D426)", () => {
  test("the member is asked in the hop's framing to cite its evidence", async () => {
    const { asked } = await relayOf({ steps: [], words: "Done." });
    expect(asked).toContain("`Evidence: <the part> = <citation>`");
    expect(asked).toContain("`file <path you offered with offer_file");
  });

  test("a file that was never offered is named as not found", async () => {
    const { task } = await relayOf({
      steps: [offer("out/draft.html")],
      words:
        "Saved.\nEvidence: the report is saved = file out/report.pdf\nEvidence: the page is open = none",
    });
    expect(task).toContain("Server's evidence record for this job");
    expect(task).toContain('files offered: "out/draft.html"');
    expect(task).toContain("- Cited by the member and found: none.");
    expect(task).toContain(
      '- Cited by the member but not found: "the report is saved" = file "out/report.pdf".',
    );
    expect(task).toContain(
      '- Parts the member says it has no evidence for: "the page is open".',
    );
    expect(task).toContain("- Actions with an uncertain outcome: 0.");
    expect(task).toMatch(NOT_DONE);
  });

  test("an action whose answer was lost is counted, and was sent once", async () => {
    const { task, clicks } = await relayOf({
      steps: [
        { tool: "computer_snapshot" },
        { tool: "computer_click", args: { ref: "e1", snapshotId: 4 } },
      ],
      words:
        "Clicked Save.\nEvidence: the report is saved = tool computer_click",
    });
    expect(clicks).toHaveLength(1);
    expect(task).toContain("- Actions with an uncertain outcome: 1.");
    // A click that may not have happened is not evidence of anything.
    expect(task).toContain(
      '- Cited by the member but not found: "the report is saved" = tool "computer_click".',
    );
    expect(task).toMatch(NOT_DONE);
  });

  test("full evidence is shown as found: a file, a snapshot and a tool", async () => {
    const { task } = await relayOf({
      steps: [offer("out/report.pdf"), { tool: "computer_snapshot" }],
      words: [
        "All done.",
        "- Evidence: the report is saved = file `out/report.pdf`",
        "- Evidence: the page is open = snapshot 4",
        "- Evidence: the page was read = tool computer_snapshot",
      ].join("\n"),
    });
    expect(task).toContain('files offered: "out/report.pdf"; snapshots: 4');
    expect(task).toContain(
      '- Cited by the member and found: "the report is saved" = file "out/report.pdf", "the page is open" = snapshot "4", "the page was read" = tool "computer_snapshot".',
    );
    expect(task).toContain("- Cited by the member but not found: none.");
    expect(task).toContain("- Actions with an uncertain outcome: 0.");
    // The record comes after the member's words and before what the asker is told to do with them.
    expect(task.indexOf("All done.")).toBeLessThan(
      task.indexOf("Server's evidence record"),
    );
    expect(task.indexOf("Server's evidence record")).toBeLessThan(
      task.indexOf("Give the person the outcome."),
    );
  });

  test("a failed command and a note to oneself are not evidence; nothing cited is said", async () => {
    const { task } = await relayOf({
      steps: [
        { tool: "computer_run_command", args: { command: "false" } },
        { tool: "update_whiteboard", result: '{"ok":true}' },
        { tool: "gmail__send", result: "Refused. Not allowed." },
      ],
      words: "I did it, trust me.",
    });
    expect(task).toContain("tools that answered: none.");
    expect(task).toContain("- The member cited nothing.");
    expect(task).toMatch(NOT_DONE);
  });

  for (const [what, content] of [
    ["a tool that threw", "That tool could not be called: socket hang up"],
    ["a tool that threw with no words", "That tool could not be called."],
    [
      "a callback that failed",
      "The tool callback could not be completed: OpenBot's answer was not JSON.",
    ],
    [
      "a callback with no result",
      "The tool callback returned no readable result.",
    ],
  ] as const) {
    test(`the server's text for ${what} is not evidence`, async () => {
      const { task } = await relayOf({
        steps: [{ tool: "gmail__send", result: content }],
        words: "Sent.\nEvidence: the report is saved = tool gmail__send",
      });
      expect(task).toContain("tools that answered: none.");
      expect(task).toContain(
        '- Cited by the member but not found: "the report is saved" = tool "gmail__send".',
      );
    });
  }

  test("guard: the callback's words are still the ones callback.py sends", async () => {
    const source = await Bun.file(
      new URL(
        "../../agent-freeduet/freeduet/bridge/callback.py",
        import.meta.url,
      ),
    ).text();
    for (const prefix of CALLBACK_FAILURES) expect(source).toContain(prefix);
  });

  test("a reading in which every page failed is not evidence", async () => {
    const pages = [
      { url: "https://a.example", error: "Not read." },
      { url: "https://b.example", error: "Not read." },
    ];
    const none = await relayOf({
      steps: [
        {
          tool: "computer_read_pages",
          result: JSON.stringify({ ok: true, pages }),
        },
      ],
      words: "Read.",
    });
    expect(none.task).toContain("tools that answered: none.");

    const one = await relayOf({
      steps: [
        {
          tool: "computer_read_pages",
          result: JSON.stringify({
            ok: true,
            pages: [...pages, { url: "https://c.example", text: "words" }],
          }),
        },
      ],
      words: "Read.",
    });
    expect(one.task).toContain("tools that answered: computer_read_pages.");
  });

  test("a follow-up to itself or a connection card is not evidence", async () => {
    const { task } = await relayOf({
      steps: ["mcp__freeduet__schedule_follow_up", "show_app_access"].map(
        (tool) => ({ tool, result: '{"ok":true}' }),
      ),
      words: "Set.\nEvidence: the report is saved = tool schedule_follow_up",
    });
    expect(task).toContain("tools that answered: none.");
    expect(task).toContain(
      '- Cited by the member but not found: "the report is saved" = tool "schedule_follow_up".',
    );
  });

  test("a queued hand-off, question or task is not evidence", async () => {
    const { task } = await relayOf({
      steps: [
        "mcp__freeduet__message_bot",
        "ask_person",
        "offer_task",
        "start_task",
        "add_tasks",
        "suggest_replies",
      ].map((tool) => ({ tool, result: '{"ok":true}' })),
      words: "Asked.",
    });
    expect(task).toContain("tools that answered: none.");
  });

  test("a second attempt with no line: the record says only what was called", async () => {
    const { doneWhen: _line, ...plain } = WORK;
    const { task } = await relayOf({
      work: plain,
      steps: [{ tool: "computer_snapshot" }],
      words: "ok",
      attempts: 2,
    });
    expect(task).toContain(
      'No "done when" line was given for this job, so nothing was checked against one.',
    );
    expect(task).toContain("tools that answered: computer_snapshot.");
    expect(task).toContain(
      "- Not in this record: what an earlier attempt at this job did",
    );
    // Nothing was asked of the member, so nothing is said about what it cited, and no proof is claimed.
    expect(task).not.toContain("cited");
    expect(task).not.toContain("Cited");
    expect(task).not.toContain("says it has no evidence");
    expect(task).not.toContain("confirms");
    expect(task).not.toMatch(NOT_DONE);
    expect(task).toContain(
      "This record lists what was called. It does not show that the job is done.",
    );
    expect(task).not.toContain("meets the line you wrote");
  });

  test("a second attempt says the first is not in the record", async () => {
    const { task } = await relayOf({ steps: [], words: "ok", attempts: 2 });
    expect(task).toContain(
      "- Not in this record: what an earlier attempt at this job did",
    );
  });

  test("with no line, an uncertain action is still reported", async () => {
    const { doneWhen: _line, ...plain } = WORK;
    const { task } = await relayOf({
      work: plain,
      steps: [
        { tool: "computer_snapshot" },
        { tool: "computer_click", args: { ref: "e1", snapshotId: 4 } },
      ],
      words: "Clicked.",
    });
    expect(task).toContain("- Actions with an uncertain outcome: 1.");
    expect(task).toContain('No "done when" line was given for this job');
    expect(task).toContain(
      "Do not say an action with an uncertain outcome is done, and do not say the job is done while one of them is uncertain: say what is not known and offer to check.",
    );
    expect(task).not.toContain("meets the line you wrote");
  });

  test("guard: with no line and nothing uncertain the relay has no record", async () => {
    const { doneWhen: _line, ...plain } = WORK;
    const { task, asked } = await relayOf({
      work: plain,
      steps: [],
      words: "Here are five points.",
    });
    expect(asked).not.toContain("Evidence:");
    expect(task).toBe(
      "You asked Otto to help with this: Make the report\n\nIt answered:\n\nHere are five points.\n\nGive the person the outcome. Keep what matters, drop the pleasantries, and say it came from Otto.",
    );
  });
});
