/**
 * D460: the real computer gateway and the real `computer_run_command` tool of a server-run turn, over a
 * computer that answers only `/exec`. What a test hands in is the run's initiator, as the server holds it.
 */
import type {
  AuditEventInput,
  AuditInitiator,
  AuditStore,
} from "../../src/audit";
import { createComputerGateway } from "../../src/computer/gateway";
import { createHeadlessComputerTools } from "../../src/computer/headless-tools";
import type { ActionPolicy } from "../../src/computer/policy";
import type { ComputerProvider } from "../../src/computer/provider";

/** The maintainer's example: nobody's shell for a routine. */
export const NO_ROUTINE_SHELL: ActionPolicy = {
  mode: "enforce",
  deny: ['initiator.kind == "routine" && intent == "run_command"'],
  allow: ["true"],
};

export function hopRuleGateway(
  policy: () => ActionPolicy,
  auditStore?: AuditStore,
) {
  const rows: AuditEventInput[] = [];
  const commands: string[] = [];
  const provider: ComputerProvider = {
    name: "test",
    isolation: "per-bot",
    locate: async () => "http://agent-computer:4100",
    status: async (botId) => ({ botId, state: "ready" }),
    stop: async () => ({ wasRunning: false }),
    reset: async () => ({ cleared: false }),
    list: async () => [],
  };
  const gateway = createComputerGateway({
    provider,
    fetchImpl: (async (url: string) => {
      if (new URL(url).pathname !== "/exec")
        return Response.json({ error: "unknown" }, { status: 404 });
      commands.push("run");
      return Response.json({
        command: "ls",
        exitCode: 0,
        output: "",
        truncated: false,
        timedOut: false,
      });
    }) as unknown as typeof fetch,
    auditStore: auditStore ?? {
      insert: async (event) => void rows.push(event),
    },
    policy,
  });
  /** Runs a command as a turn with this initiator would: true when it reached the computer. */
  async function runs(
    initiator: AuditInitiator | undefined,
    botId = "bot-1",
  ): Promise<boolean> {
    const tool = createHeadlessComputerTools({
      gateway,
      botId,
      actor: { id: "person-1", ...(initiator ? { initiator } : {}) },
    }).find(
      (candidate) => candidate.definition.name === "computer_run_command",
    );
    if (!tool) throw new Error("no command tool");
    const before = commands.length;
    await Promise.resolve(
      tool.execute(
        { command: "ls" },
        { toolCallId: "c", signal: new AbortController().signal },
      ),
    ).catch(() => undefined);
    return commands.length > before;
  }
  return { gateway, rows, commands, runs };
}
