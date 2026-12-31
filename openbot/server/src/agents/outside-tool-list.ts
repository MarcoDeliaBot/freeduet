/**
 * D482. The list a person may set on an outside agent: which of the server's own built-in tools it may use.
 *
 * It only narrows. It is intersected with what the Bot may call today, so a name on it grants nothing. No list
 * (null) changes nothing. It is never applied to a Bot that agent-freeduet serves.
 */
import {
  OUTSIDE_TOOL_GROUPS,
  OUTSIDE_TOOL_NAMES,
} from "@openbot/shared/outside-tools";
import { servedByFreeDuet } from "../freeduet/outside-text-served";

/**
 * Marks a tool that a grant already covers (a connected app's). The list does not touch those. A symbol
 * property, so it stays on the tool when a wrapper spreads it.
 */
export const GRANT_COVERED: unique symbol = Symbol("freeduet.grant-covered");

/**
 * An outside agent: a Bot at an address that agent-freeduet does not serve. Pause holds its tool calls and it may
 * have a list. A member (served by agent-freeduet) and a built-in Bot (no address) are neither.
 */
export function isOutsideEndpoint(
  endpoint: string | null | undefined,
  environment: Record<string, string | undefined> = process.env,
): boolean {
  return (
    Boolean(endpoint) && !servedByFreeDuet(endpoint as string, environment)
  );
}

/**
 * D493. The list the server writes when a Bot becomes an outside agent: every built-in tool but the memory ones,
 * which the person ticks on the Bot's Setup page. Sorted, as the person's own saves are.
 */
export function defaultOutsideToolList(): string[] {
  const memory = new Set<string>([
    ...OUTSIDE_TOOL_GROUPS.memoryRead,
    ...OUTSIDE_TOOL_GROUPS.memoryWrite,
  ]);
  return OUTSIDE_TOOL_NAMES.filter((name) => !memory.has(name)).sort();
}

/** The names this Bot is held to, or null when it has no list or is not an outside agent. */
export function outsideToolList(
  agent: { endpoint: string | null; callbackTools?: readonly string[] | null },
  environment: Record<string, string | undefined> = process.env,
): ReadonlySet<string> | null {
  if (!agent.callbackTools) return null;
  if (agent.endpoint && servedByFreeDuet(agent.endpoint, environment))
    return null;
  return new Set(agent.callbackTools);
}

/** Whether a run of a Bot held to `list` is offered this tool. */
export function mayOffer(
  tool: { name: string; [GRANT_COVERED]?: true },
  list: ReadonlySet<string> | null,
): boolean {
  return list === null || tool[GRANT_COVERED] === true || list.has(tool.name);
}

/** The name the door checks: coordination also answers to `bot/<name>` (handoff-tool.ts, `call`). */
export function doorToolName(ref: string): string {
  return ref.replace(/^bot\/(?=(?:message_bot|ask_person)$)/, "");
}

/** A connected app's tool is written `<server>/<tool>`; the server's built-in tools are bare names. */
export function isAppToolRef(ref: string): boolean {
  const [server, ...rest] = ref.split("/");
  return Boolean(server) && rest.join("/") !== "";
}
