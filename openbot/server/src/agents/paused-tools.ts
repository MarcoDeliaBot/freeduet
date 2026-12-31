/**
 * D482. A paused outside agent runs none of the server's tools, in-band ones included. A person's own typed message
 * is still answered while the Bot is paused (D227), so that turn needs this: the pause is asked again as each tool
 * is about to run. Members and built-in Bots are not wrapped (agent-resolver.ts).
 */
import {
  type AuditInitiator,
  type AuditStore,
  recordAuditEvent,
} from "../audit";
import { REFUSAL_MARKER } from "../plugins/tools";
import { isBotPaused } from "./lifecycle";

export const PAUSED_TOOL_REFUSAL = `${REFUSAL_MARKER} This Bot is paused, so it may not use any tool until the person resumes it.`;

/** The row a refusal of a paused outside agent, and of an unlisted tool, leaves: names only, never arguments. */
export async function recordToolRefusal(
  auditStore: AuditStore | undefined,
  input: {
    actorId: string;
    botId: string;
    tool: string;
    refusal: string;
    initiator?: AuditInitiator | undefined;
  },
): Promise<void> {
  if (!auditStore) return;
  const tool = input.tool.slice(0, 120);
  try {
    await recordAuditEvent(auditStore, {
      eventType: "mcp.call_rejected",
      targetType: "mcp_tool",
      targetId: tool,
      ...(input.initiator ? { initiator: input.initiator } : {}),
      payload: {
        actor: input.actorId,
        bot: input.botId,
        tool,
        refusal: input.refusal,
      },
    });
  } catch (error) {
    // The call is refused either way; a trail that cannot be written is said in the log.
    console.error(
      JSON.stringify({
        type: "tool-refusal-audit-failed",
        refusal: input.refusal,
        error: error instanceof Error ? error.name : "unknown",
      }),
    );
  }
}

/** The same tools, each asking the pause before it runs. */
export function refusingWhilePaused<
  T extends { name: string; execute: (args: unknown) => Promise<string> },
>(
  tools: readonly T[],
  who: {
    actorId: string;
    botId: string;
    initiator?: AuditInitiator | undefined;
    auditStore?: AuditStore | undefined;
  },
): T[] {
  return tools.map((tool) => ({
    ...tool,
    execute: async (args: unknown) => {
      if (await isBotPaused(who.actorId, who.botId)) {
        await recordToolRefusal(who.auditStore, {
          ...who,
          tool: tool.name,
          refusal: "bot_paused",
        });
        return PAUSED_TOOL_REFUSAL;
      }
      return tool.execute(args);
    },
  }));
}
