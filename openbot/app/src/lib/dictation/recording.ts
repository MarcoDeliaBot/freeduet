import { englishT, type T } from "@/freeduet/i18n/provider";
import {
  DICTATION_TIMEOUT_MS,
  dictationExtension,
  dictationMediaType,
  MAX_DICTATION_BYTES,
} from "@openbot/shared/dictation";

export interface Recording {
  /** Shared with the visualizer; the recorder owns this stream's lifetime. */
  readonly stream?: MediaStream;
  finish(): Promise<Blob>;
  cancel(): void;
}

/** The recording held no words. Its message is meant to be shown as it is, or kept quiet when the person only wanted to type. */
export class NoSpeechError extends Error {
  override name = "NoSpeechError";
}

export function recordingSupported(): boolean {
  return (
    typeof MediaRecorder !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

/** The page cannot record at all. Its message is meant to be shown to the person as it is. */
export class RecordingUnsupportedError extends Error {
  override name = "RecordingUnsupportedError";
}

/**
 * One sentence on why this page has no microphone and what to do about it. A browser gives the
 * microphone only to https pages and to localhost, so a phone that opens http://<computer>:3010
 * has none; that is the case worth naming, the other being a browser too old to record.
 */
export function recordingUnsupportedMessage(t: T = englishT): string {
  if (typeof window !== "undefined" && window.isSecureContext === false) {
    return t("dictation.recording.secure");
  }
  return t("dictation.recording.noRecorder");
}

export async function startRecording(
  onError: (error: Error) => void,
  t: T = englishT,
): Promise<Recording> {
  if (!recordingSupported())
    throw new RecordingUnsupportedError(recordingUnsupportedMessage(t));
  const mimeType = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm"].find(
    (type) => MediaRecorder.isTypeSupported(type),
  );
  if (!mimeType) throw new Error(t("dictation.recording.noFormat"));
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const release = () => {
    for (const track of stream.getTracks()) track.stop();
  };
  let recorder: MediaRecorder;
  try {
    recorder = new MediaRecorder(stream, { mimeType });
  } catch (error) {
    release();
    throw error;
  }
  let chunks: Blob[] = [];
  let size = 0;
  let done: ReturnType<typeof Promise.withResolvers<Blob>> | undefined;
  const cancel = () => {
    recorder.ondataavailable = null;
    recorder.onstop = null;
    recorder.onerror = null;
    if (recorder.state !== "inactive") recorder.stop();
    release();
    chunks = [];
    done?.reject(new DOMException("Recording cancelled", "AbortError"));
  };
  recorder.ondataavailable = (event) => {
    size += event.data.size;
    if (size > MAX_DICTATION_BYTES) {
      cancel();
      onError(new Error(t("dictation.recording.tooLarge")));
      return;
    }
    if (event.data.size) chunks.push(event.data);
  };
  recorder.onerror = () => {
    cancel();
    onError(new Error(t("dictation.recording.stopped")));
  };
  recorder.onstop = () => {
    release();
    if (!done) {
      onError(new Error(t("dictation.recording.interrupted")));
      return;
    }
    done.resolve(
      new Blob(chunks, { type: dictationMediaType(recorder.mimeType) }),
    );
    chunks = [];
  };
  try {
    recorder.start(250);
  } catch (error) {
    cancel();
    throw error;
  }
  return {
    stream,
    cancel,
    finish() {
      if (done) return done.promise;
      done = Promise.withResolvers<Blob>();
      if (recorder.state === "inactive") {
        release();
        done.reject(
          new Error("Recording stopped before audio could be collected."),
        );
      } else {
        recorder.stop();
        release();
      }
      return done.promise;
    },
  };
}

/** The primary subtag of the browser's language: "it-IT" is "it". Undefined when there is none. */
export function interfaceLanguage(): string | undefined {
  const tag = typeof navigator === "undefined" ? undefined : navigator.language;
  if (typeof tag !== "string") return undefined;
  const primary = tag.split("-", 1)[0]?.trim().toLowerCase();
  return primary && /^[a-z]{2}$/.test(primary) ? primary : undefined;
}

/** The server's stable error codes (server/src/dictation/routes.ts) and the catalogue line each one shows. Any other code shows the generic line. */
const SERVER_ERROR_KEYS = {
  no_speech: "dictation.recording.noSpeech",
  no_recording: "dictation.recording.empty",
  unsupported_format: "dictation.recording.empty",
  too_large: "dictation.recording.tooLarge",
} as const;

export async function transcribeRecording(
  audio: Blob,
  signal: AbortSignal,
  t: T = englishT,
): Promise<string> {
  const type = dictationMediaType(audio.type);
  const extension = dictationExtension(type);
  if (!extension || !audio.size || audio.size > MAX_DICTATION_BYTES) {
    throw new Error(t("dictation.recording.empty"));
  }
  const body = new FormData();
  body.set("file", audio, `recording.${extension}`);
  // The app has no language setting of its own, so the browser's. A hint the server checks, and
  // uses only for the local service; with `TRANSCRIPTION_LANGUAGE` set it is ignored.
  const language = interfaceLanguage();
  if (language) body.set("language", language);
  const response = await fetch("/api/audio/transcriptions", {
    method: "POST",
    credentials: "include",
    headers: { "x-openbot-dictation": "1" },
    body,
    signal: AbortSignal.any([
      signal,
      AbortSignal.timeout(DICTATION_TIMEOUT_MS + 5_000),
    ]),
  });
  const result: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    // The server's English `error` text is never shown: its stable `code` picks the line in the app language.
    const code =
      result &&
      typeof result === "object" &&
      "code" in result &&
      typeof result.code === "string"
        ? result.code
        : undefined;
    const key =
      code !== undefined && Object.hasOwn(SERVER_ERROR_KEYS, code)
        ? SERVER_ERROR_KEYS[code as keyof typeof SERVER_ERROR_KEYS]
        : "dictation.recording.failed";
    if (code === "no_speech") throw new NoSpeechError(t(key));
    throw new Error(t(key));
  }
  if (
    !result ||
    typeof result !== "object" ||
    !("text" in result) ||
    typeof result.text !== "string" ||
    !result.text.trim()
  ) {
    throw new NoSpeechError(t("dictation.recording.noSpeech"));
  }
  return result.text.trim();
}
