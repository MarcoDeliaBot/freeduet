import type { Message } from "@ag-ui/core";

/**
 * What a transcript shows while a brand-new channel is still joining.
 *
 * NOT DECIDED ON `messages.length`: the runtime replaces its messages wholesale, so the seed would
 * be dropped on the first assistant token with the person's own turn already gone. A role rather
 * than an id, because the agent's copy and the restored copy each mint their own.
 */
export function transcriptMessages(
  messages: readonly Message[],
  seed: Message | null,
): readonly Message[] {
  if (seed === null) {
    return messages;
  }
  if (messages.some((message) => message.role === "user")) {
    return messages;
  }
  return [seed, ...messages];
}

/** The person's message, in the shape the transcript and the agent both take. */
export function seedMessage(text: string, id: string): Message {
  return { id, role: "user", content: text };
}

/**
 * The message a channel was created by, waiting for the screen that will send it.
 *
 * A module-level map rather than router state because `HistoryState` is an empty interface and
 * typing a value into it means augmenting `@tanstack/history`, which is not a dependency of this
 * app. It also earns something router state would not give: taking is destructive, so a component
 * that mounts twice cannot send the same message twice.
 *
 * Deliberately not persisted. A reload finds nothing here, which is correct, by then the message
 * is in the thread and arrives through the normal replay.
 *
 * It also holds whether the words came from the microphone (docs/design/voice.md, D7 and D8): a first
 * message sent with the one-press "Transcribe and send" on the compose screen is sent by the channel
 * that opens, so the mark has to cross the navigation with the text or the channel would send it as
 * typed. `voice` is true only for that press; everything else is false.
 *
 * And the `/` skills chosen with it, as their ids in the order they were chosen. Ids only: the
 * instruction text is read from the channel's own skill list when the message is sent, so no text of
 * an instruction is kept here or in the URL.
 */
const firstMessages = new Map<
  string,
  { text: string; voice: boolean; commandIds: string[] }
>();

export function stashFirstMessage(
  channelId: string,
  text: string,
  voice = false,
  commandIds: readonly string[] = [],
): void {
  firstMessages.set(channelId, { text, voice, commandIds: [...commandIds] });
}

/** The pending first message with its mark and skill ids, forgotten as it is read. Null for a channel opened any other way. */
export function takeFirstDraft(
  channelId: string,
): { text: string; voice: boolean; commandIds: string[] } | null {
  const first = firstMessages.get(channelId) ?? null;
  firstMessages.delete(channelId);
  return first;
}

/** Read the pending first message and forget it. Null for a channel opened any other way. */
export function takeFirstMessage(channelId: string): string | null {
  return takeFirstDraft(channelId)?.text ?? null;
}
