import type { Attachment } from "@copilotkit/react-core/v2";

/**
 * A fix message written on the preview page, waiting for the conversation that will send it (D415).
 *
 * The same shape as the first message of a new conversation (`transcript-messages.ts`): kept in
 * memory, taken once, so it cannot go twice, and forgotten by a reload. The conversation sends it as
 * the person's own message, through the same `say` as the reply box.
 */
export type Outgoing = {
  text: string;
  attachments: Attachment[];
  /** Called when the message has gone, so the preview page forgets the words it kept. */
  sent: () => void;
};

const waiting = new Map<string, Outgoing>();

export function stashOutgoing(channelId: string, outgoing: Outgoing): void {
  waiting.set(channelId, outgoing);
}

export function takeOutgoing(channelId: string): Outgoing | null {
  const found = waiting.get(channelId) ?? null;
  waiting.delete(channelId);
  return found;
}
