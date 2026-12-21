import { isVoiceMessageId } from "@openbot/shared/voice-message";
import { useEffect, useRef } from "react";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import { speakableChunks } from "./chunks";
import { sofiaPlayer } from "./local-tts";
import { voicePlayer } from "./player";
import { useVoiceStatus } from "./use-voice-out";

type Item = { kind: string; id?: string; role?: string; text?: string };

/**
 * The reply to read aloud on its own: the newest assistant text, when the person's newest text message was
 * dictated (its id carries the voice mark, D7/D8) and nothing was read for it yet. Null otherwise.
 */
export function replyToReadAloud(
  items: readonly Item[],
  alreadyRead: ReadonlySet<string>,
): { id: string; text: string } | null {
  // Every assistant text after the person's newest one is the reply (a turn can say a line, use a tool, say more).
  const parts: string[] = [];
  let lastId: string | null = null;
  for (let index = items.length - 1; index >= 0; index--) {
    const item = items[index];
    if (item.kind !== "text") continue;
    if (item.role === "assistant") {
      if (item.text?.trim() && item.id) {
        parts.unshift(item.text);
        lastId ??= item.id;
      }
      continue;
    }
    return lastId && isVoiceMessageId(item.id) && !alreadyRead.has(lastId)
      ? { id: lastId, text: parts.join("\n\n") }
      : null;
  }
  return null;
}

/**
 * D321: when a turn ends (busy goes from true to false), a reply to a dictated message is read aloud.
 * Never on first load of a conversation, never twice for one reply, and never while the microphone is open
 * (the player refuses, `voicePlayer.setMicOpen`).
 */
export function useAutoRead(items: readonly Item[], busy: boolean) {
  const voice = useVoiceStatus();
  const { language } = useAppLanguage();
  const wasBusy = useRef(busy);
  const read = useRef(new Set<string>());
  useEffect(() => {
    const ended = wasBusy.current && !busy;
    wasBusy.current = busy;
    if (!ended || !voice.on) return;
    const reply = replyToReadAloud(items, read.current);
    if (!reply) return;
    read.current.add(reply.id);
    sofiaPlayer.stop(); // D410: never two voices at once
    void voicePlayer.play(
      reply.id,
      speakableChunks(reply.text, {
        languages: voice.languages,
        appLanguage: language,
      }),
    );
  }, [busy, items, voice, language]);
}
