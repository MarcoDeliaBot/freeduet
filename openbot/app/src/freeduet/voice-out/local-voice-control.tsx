import { IconPlayerStopFilled, IconVolume } from "@tabler/icons-react";
import { useT } from "@/freeduet/i18n/provider";
import { useAppLanguage } from "@/freeduet/i18n/provider";
import { speakableChunks } from "./chunks";
import { sofiaPlayer } from "./local-tts";
import { voicePlayer } from "./player";
import { useVoicePlayerState, useVoiceStatus } from "./use-voice-out";

/**
 * "Listen" under a member's finished reply (D321), drawn only when the server says a local voice is on.
 * It plays the reply's chunks in order; a second press stops. The same control shows Stop while the reply
 * is read automatically after a dictated message.
 *
 * The two words are new keys that the catalogues do not have yet: `t()` answers an empty string for an id
 * it does not know, and the English here is what shows until the catalogues hold them.
 */
export const LISTEN_KEY = "chat.listen";
export const STOP_LISTENING_KEY = "chat.stopListening";

export function LocalVoiceControl({
  reply,
  playKey,
}: {
  reply: string;
  /** The message id, so the control of the reply being read shows Stop. */
  playKey: string;
}) {
  const t = useT();
  const { language } = useAppLanguage();
  const voice = useVoiceStatus();
  const state = useVoicePlayerState();
  if (!voice.on) return null;
  const reading = state.key === playKey && state.status !== "idle";
  const word = (id: string, fallback: string) =>
    (t as unknown as (id: string) => string)(id) || fallback;
  const label = reading
    ? word(STOP_LISTENING_KEY, "Stop listening")
    : word(LISTEN_KEY, "Listen");
  return (
    <button
      aria-label={label}
      aria-pressed={reading}
      className="inline-flex size-9 items-center justify-center rounded-full text-duet-ink-3 hover:bg-duet-card hover:text-duet-ink"
      data-testid="listen-control"
      onClick={() => {
        if (reading) {
          voicePlayer.stop();
          return;
        }
        sofiaPlayer.stop(); // D410: never two voices at once
        void voicePlayer.play(
          playKey,
          speakableChunks(reply, {
            languages: voice.languages,
            appLanguage: language,
          }),
        );
      }}
      title={label}
      type="button"
    >
      {reading ? (
        <IconPlayerStopFilled aria-hidden size={16} />
      ) : (
        <IconVolume aria-hidden size={18} />
      )}
    </button>
  );
}
