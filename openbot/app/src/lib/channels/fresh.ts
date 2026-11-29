import { ongoingChannel } from "./ongoing";
import type { ChannelSummary } from "./queries";

/**
 * A new conversation with a member (D240, ROADMAP row 99). It is the blank composer the app already
 * has, `/channel/new` with the member named: nothing is made until the first message is sent, which
 * is "saved only at its first message" (D124). Once it holds a message it is the member's newest
 * conversation, so Chat and the team column open it, and the one before it is listed under Archived
 * as an earlier conversation, where it opens and reads as before. Nothing the member remembers is
 * deleted: memories, lessons, routines and files belong to the member, not to a conversation.
 */
export function freshConversation(agentId: string) {
  return { to: "/channel/new", search: { agent: agentId } } as const;
}

/**
 * What the person is told on the blank conversation, before they send the first message:
 * `none` when the member has no earlier conversation (nothing moves), `kept` when the earlier one
 * moves to Archived, and `working` when the member is still working in it, which then finishes
 * there. Nothing is cancelled and nobody is asked: the work already running is not touched.
 */
export function earlierConversationState(
  channels: readonly ChannelSummary[] | undefined,
  agentId: string,
): "none" | "kept" | "working" {
  const earlier = ongoingChannel(channels, agentId);
  if (!earlier || earlier.lastMessageAt === null) return "none";
  return earlier.busy === true ? "working" : "kept";
}
