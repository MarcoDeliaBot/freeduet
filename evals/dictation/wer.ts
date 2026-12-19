/**
 * The proofs of FreeDuet's dictation, run on the maintainer's computer against whatever service the
 * product is set up to use (docs/M1_PLAN.md D25). They are not part of CI: the audio is a public
 * dataset that is downloaded on first use into a folder git ignores, and the service is a real model.
 *
 *   bun --env-file=openbot/.env evals/dictation/wer.ts [options]
 *
 *   (no option)      7a  word error rate on --n Italian clips (default 100)
 *   --formats        7b  five clips as WAV, as webm/opus and as mp4/aac: each compressed form must not
 *                        be worse than the WAV by more than 2 WER points. Needs ffmpeg on the PATH, or Docker and the built whisper image (it has one).
 *   --silence        7c  5 s and 30 s of digital silence and of low room noise: every transcript must
 *                        be empty, or the check fails; and speech must survive: 2 s of a clip then 10 s of
 *                        silence, one clip with a 3 s pause in its middle (no more than 2 points worse than
 *                        alone), two clips with 5 s of silence between them (half of each sentence back)
 *   --wer            run 7a too when --formats or --silence is given
 *   --n <count>      clips for 7a (default 100; the test split has more than 800)
 *   --model-label X  names the report: evals/dictation/reports/<date>-X.{json,md}
 *   --language xx    send this language with every request (a two-letter code), over
 *                    TRANSCRIPTION_LANGUAGE; without either the service detects it, which takes about
 *                    twice as long on the local one
 *   --keep-audio <dir>  write the files 7c generates (WAV) to this folder, to listen to them
 *   --max-wer <pct>  fail when the 7a word error rate is above this percentage
 *
 * Every request goes through createTranscriptionProvider(transcriptionConfig(process.env)), the code
 * the server uses, with the file name and media type the server gives it, so a result here is a result
 * of the product and not of a script of its own. The exit code is 0 only when every proof that ran passed.
 */
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DICTATION_TIMEOUT_MS,
  dictationExtension,
  dictationMediaType,
  MAX_DICTATION_BYTES,
} from "../../openbot/shared/dictation";
import {
  type TranscriptionConfig,
  transcriptionConfig,
} from "../../openbot/server/src/dictation/config";
import {
  createTranscriptionProvider,
  type TranscriptionProvider,
} from "../../openbot/server/src/dictation/provider";
import { DICTATION_LANGUAGES } from "../../openbot/server/src/dictation/languages";
import { type Clip, loadClips } from "./fleurs";
import {
  corpusWordErrorRate,
  median,
  NORMALISATION_SUMMARY,
  normalizeText,
  percentile,
  pcm16Wav,
  readWav,
  roomNoiseSamples,
  type WordErrors,
  wordErrorRate,
} from "./metrics";

export const DEFAULT_CLIPS = 100;
/** 7b: the most a compressed form may be worse than the WAV, in WER (0.02 is two points). */
export const FORMAT_TOLERANCE = 0.02;
const FORMAT_CLIPS = 5;
const WORST_LINES = 10;
const SAMPLE_RATE = 16000;

/** Sends one recording the way the server does and returns the text, or throws. */
export type Transcribe = (
  audio: Uint8Array,
  declaredType: string,
) => Promise<string>;

/** Turns a 16 kHz WAV into the other forms a browser sends. */
export type Convert = (
  wav: Uint8Array,
  format: "webm" | "mp4",
) => Promise<Uint8Array>;

/**
 * What routes.ts does between the browser and the adapter: the media type is normalised, the file is
 * called recording.<extension>, and a recording over the limit is refused.
 */
export function productTranscribe(provider: TranscriptionProvider): Transcribe {
  return (audio, declaredType) => {
    const mediaType = dictationMediaType(declaredType);
    const extension = dictationExtension(mediaType);
    if (!extension) {
      throw new Error(`${declaredType} is not a format the product accepts.`);
    }
    if (audio.byteLength > MAX_DICTATION_BYTES) {
      throw new Error("This recording is over the product's 10 MiB limit.");
    }
    return provider.transcribe(
      new File([new Uint8Array(audio)], `recording.${extension}`, {
        type: mediaType,
      }),
      AbortSignal.timeout(DICTATION_TIMEOUT_MS),
    );
  };
}

async function timed(
  action: () => Promise<string>,
): Promise<{ text: string; seconds: number; error?: string }> {
  const start = performance.now();
  try {
    const text = await action();
    return { text, seconds: (performance.now() - start) / 1000 };
  } catch (error) {
    return {
      text: "",
      seconds: (performance.now() - start) / 1000,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

// ---------------------------------------------------------------------------------------- 7a

export type Line = {
  id: string;
  reference: string;
  hypothesis: string;
  errors: number;
  refWords: number;
  wer: number;
  /** Seconds the request took. */
  seconds: number;
  audioSeconds: number;
  /** Set when the request itself failed: the line then counts as nothing heard. */
  failure?: string;
};

export type WerResult = {
  clips: number;
  failed: number;
  refWords: number;
  substitutions: number;
  deletions: number;
  insertions: number;
  wer: number;
  medianSeconds: number;
  /** Median length of the clips that were answered, to read the time per request against. */
  medianAudioSeconds: number;
  p95Seconds: number;
  audioSeconds: number;
  /** Seconds of waiting per second of audio: below 1 is faster than speaking. */
  realTimeFactor: number;
  worst: Line[];
};

export async function measureWer(
  clips: readonly Clip[],
  transcribe: Transcribe,
  readAudio: (clip: Clip) => Promise<Uint8Array> = async (clip) =>
    Bun.file(clip.path).bytes(),
  progress: (done: number, total: number) => void = () => {},
): Promise<WerResult> {
  const lines: Line[] = [];
  const counts: WordErrors[] = [];
  for (const [index, clip] of clips.entries()) {
    const answer = await timed(async () =>
      transcribe(await readAudio(clip), "audio/wav"),
    );
    const result = wordErrorRate(clip.reference, answer.text);
    counts.push(result);
    lines.push({
      id: clip.id,
      reference: clip.reference,
      hypothesis: answer.text,
      errors: result.errors,
      refWords: result.refWords,
      wer: result.wer,
      seconds: answer.seconds,
      audioSeconds: clip.seconds,
      ...(answer.error ? { failure: answer.error } : {}),
    });
    progress(index + 1, clips.length);
  }
  // A failed request has no time that means anything.
  const times = lines
    .filter((line) => !line.failure)
    .map((line) => line.seconds);
  const audioSeconds = lines.reduce((sum, line) => sum + line.audioSeconds, 0);
  const waited = times.reduce((sum, seconds) => sum + seconds, 0);
  const answered = lines
    .filter((line) => !line.failure)
    .reduce((sum, line) => sum + line.audioSeconds, 0);
  return {
    clips: clips.length,
    failed: lines.filter((line) => line.failure).length,
    refWords: counts.reduce((sum, c) => sum + c.refWords, 0),
    substitutions: counts.reduce((sum, c) => sum + c.substitutions, 0),
    deletions: counts.reduce((sum, c) => sum + c.deletions, 0),
    insertions: counts.reduce((sum, c) => sum + c.insertions, 0),
    wer: corpusWordErrorRate(counts),
    medianSeconds: median(times),
    medianAudioSeconds: median(
      lines.filter((line) => !line.failure).map((line) => line.audioSeconds),
    ),
    p95Seconds: percentile(times, 95),
    audioSeconds,
    realTimeFactor: answered === 0 ? 0 : waited / answered,
    worst: [...lines]
      .sort((a, b) => b.errors - a.errors || b.wer - a.wer)
      .slice(0, WORST_LINES),
  };
}

// ---------------------------------------------------------------------------------------- 7b

export type FormatName = "wav" | "webm" | "mp4";

export type FormatsResult = {
  clips: number;
  tolerance: number;
  /** Corpus WER over the same clips, per form. */
  wer: Record<FormatName, number>;
  /** WER of the form minus the WER of the WAV: positive is worse. */
  difference: Record<"webm" | "mp4", number>;
  failed: number;
  passed: boolean;
  problems: string[];
};

const DECLARED_TYPE: Record<FormatName, string> = {
  wav: "audio/wav",
  // What MediaRecorder reports in Chrome and Firefox, and in Safari for mp4.
  webm: "audio/webm;codecs=opus",
  mp4: "audio/mp4",
};

export async function measureFormats(
  clips: readonly Clip[],
  transcribe: Transcribe,
  convert: Convert,
  readAudio: (clip: Clip) => Promise<Uint8Array> = async (clip) =>
    Bun.file(clip.path).bytes(),
): Promise<FormatsResult> {
  const counts: Record<FormatName, WordErrors[]> = {
    wav: [],
    webm: [],
    mp4: [],
  };
  let failed = 0;
  const problems: string[] = [];
  for (const clip of clips) {
    const wav = await readAudio(clip);
    const forms: Record<FormatName, Uint8Array> = {
      wav,
      webm: await convert(wav, "webm"),
      mp4: await convert(wav, "mp4"),
    };
    for (const name of ["wav", "webm", "mp4"] as const) {
      const answer = await timed(async () =>
        transcribe(forms[name], DECLARED_TYPE[name]),
      );
      if (answer.error) {
        failed++;
        problems.push(`${clip.id} as ${name}: ${answer.error}`);
      }
      counts[name].push(wordErrorRate(clip.reference, answer.text));
    }
  }
  const wer = {
    wav: corpusWordErrorRate(counts.wav),
    webm: corpusWordErrorRate(counts.webm),
    mp4: corpusWordErrorRate(counts.mp4),
  };
  const difference = { webm: wer.webm - wer.wav, mp4: wer.mp4 - wer.wav };
  for (const name of ["webm", "mp4"] as const) {
    // Rounded to a tenth of a point first, so 2.0 points exactly is not failed by a float's last digit.
    if (Math.round(difference[name] * 1000) / 1000 > FORMAT_TOLERANCE) {
      problems.push(
        `${name} is ${(difference[name] * 100).toFixed(1)} WER points worse than wav; the most allowed is ${FORMAT_TOLERANCE * 100}.`,
      );
    }
  }
  return {
    clips: clips.length,
    tolerance: FORMAT_TOLERANCE,
    wer,
    difference,
    failed,
    passed: problems.length === 0,
    problems,
  };
}

const DEFAULT_WHISPER_IMAGE = "freeduet-whisper:latest";

/**
 * The command that turns input.wav in `directory` into output.<format>. The ffmpeg on the PATH comes
 * first. Without one, the ffmpeg inside the built whisper image does it: no network, no capabilities,
 * the caller's own user (so the folder it writes to stays ours), and nothing mounted but `directory`.
 */
export function ffmpegInvocation(options: {
  ffmpeg?: string | null;
  docker?: string | null;
  image?: string;
  directory: string;
  format: "webm" | "mp4";
  user?: string;
}): string[] {
  const { ffmpeg, docker, directory, format } = options;
  const encode =
    format === "webm"
      ? ["-c:a", "libopus", "-b:a", "32k", "-ar", "48000"]
      : [
          "-c:a",
          "aac",
          "-b:a",
          "64k",
          "-ar",
          "48000",
          "-movflags",
          "frag_keyframe+empty_moov",
        ];
  const run = (root: string) => [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-i",
    `${root}/input.wav`,
    "-ac",
    "1",
    ...encode,
    `${root}/output.${format}`,
  ];
  if (ffmpeg) return [ffmpeg, ...run(directory)];
  if (docker) {
    return [
      docker,
      "run",
      "--rm",
      "--network",
      "none",
      "--cap-drop",
      "ALL",
      "--security-opt",
      "no-new-privileges",
      ...(options.user ? ["--user", options.user] : []),
      "-v",
      `${directory}:/work`,
      "--entrypoint",
      "ffmpeg",
      options.image ?? DEFAULT_WHISPER_IMAGE,
      ...run("/work"),
    ];
  }
  throw new Error(
    "ffmpeg is needed for --formats and is on neither the PATH nor in Docker. Install it (winget install ffmpeg, brew install ffmpeg, apt install ffmpeg), or build the whisper image (it has one) and run again.",
  );
}

/** ffmpeg as the browsers' MediaRecorder encodes: opus in webm, AAC in a fragmented mp4. */
export const ffmpegConvert: Convert = async (wav, format) => {
  const user =
    process.getuid && process.getgid
      ? `${process.getuid()}:${process.getgid()}`
      : undefined;
  const directory = mkdtempSync(join(tmpdir(), "freeduet-dictation-"));
  try {
    const command = ffmpegInvocation({
      ffmpeg: Bun.which("ffmpeg"),
      docker: Bun.which("docker"),
      image: process.env.WHISPER_IMAGE?.trim() || DEFAULT_WHISPER_IMAGE,
      directory,
      format,
      ...(user ? { user } : {}),
    });
    await Bun.write(join(directory, "input.wav"), wav);
    const child = Bun.spawn(command, { stdout: "ignore", stderr: "pipe" });
    const [message, code] = await Promise.all([
      new Response(child.stderr).text(),
      child.exited,
    ]);
    if (code !== 0) {
      throw new Error(
        `ffmpeg could not make the ${format}: ${message.trim().slice(0, 300)}`,
      );
    }
    return await Bun.file(join(directory, `output.${format}`)).bytes();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
};

// ---------------------------------------------------------------------------------------- 7c

export type SilenceCase = {
  name: string;
  seconds: number;
  noise: boolean;
};

export const SILENCE_CASES: readonly SilenceCase[] = [
  { name: "digital silence, 5 s", seconds: 5, noise: false },
  { name: "digital silence, 30 s", seconds: 30, noise: false },
  { name: "low room noise, 5 s", seconds: 5, noise: true },
  { name: "low room noise, 30 s", seconds: 30, noise: true },
];

export type SilenceResult = {
  cases: {
    name: string;
    transcript: string;
    failure?: string;
    /** Reported, never a reason to fail the run. */
    measured?: true;
  }[];
  passed: boolean;
  problems: string[];
};

export function silenceWav(seconds: number, noise: boolean): Uint8Array {
  const length = seconds * SAMPLE_RATE;
  return pcm16Wav(
    noise ? roomNoiseSamples(length) : new Int16Array(length),
    SAMPLE_RATE,
  );
}

const wavSamples = (wav: Uint8Array): Int16Array => readWav(wav).samples;

/** WAV files and stretches of digital silence (a number of seconds), one after the other. */
export function spliceWav(parts: readonly (Uint8Array | number)[]): Uint8Array {
  const pieces = parts.map((part) =>
    typeof part === "number"
      ? new Int16Array(Math.round(part * SAMPLE_RATE))
      : wavSamples(part),
  );
  const all = new Int16Array(
    pieces.reduce((sum, piece) => sum + piece.length, 0),
  );
  let at = 0;
  for (const piece of pieces) {
    all.set(piece, at);
    at += piece.length;
  }
  return pcm16Wav(all, SAMPLE_RATE);
}

/** Window length of the speech-onset finder. */
export const ONSET_WINDOW_MS = 20;
/** A window is speech when its RMS is above this share of the clip's own peak (about -26 dB). */
export const ONSET_RELATIVE_THRESHOLD = 0.05;
/** A fragment starts this long before the onset, so the first sound is not clipped. */
export const ONSET_LEAD_MS = 100;

const onsetWindow = (samples: Int16Array, index: number, size: number) => {
  let sum = 0;
  const end = Math.min(samples.length, index + size);
  for (let at = index; at < end; at++) sum += (samples[at] as number) ** 2;
  return Math.sqrt(sum / Math.max(1, end - index));
};

/**
 * Where speech starts in a clip. The rule: cut the clip in 20 ms windows; the onset is the first window
 * whose RMS is above 5% of the clip's peak sample. Returns the sample the window starts at and the
 * threshold (in sample units), or undefined for a clip with no sound.
 */
export function findOnset(
  samples: Int16Array,
): { index: number; threshold: number } | undefined {
  let peak = 0;
  for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
  if (peak === 0) return undefined;
  const threshold = ONSET_RELATIVE_THRESHOLD * peak;
  const size = Math.round((SAMPLE_RATE * ONSET_WINDOW_MS) / 1000);
  for (let index = 0; index < samples.length; index += size) {
    if (onsetWindow(samples, index, size) > threshold)
      return { index, threshold };
  }
  return undefined;
}

/**
 * `seconds` of a clip starting 100 ms before its speech onset, and how many seconds of that are
 * voiced (windows above the clip's threshold). Undefined when the clip has no onset or is too short.
 */
export function fragmentFromOnset(
  samples: Int16Array,
  seconds: number,
): { samples: Int16Array; voicedSeconds: number } | undefined {
  const onset = findOnset(samples);
  if (!onset) return undefined;
  const start = Math.max(
    0,
    onset.index - Math.round((SAMPLE_RATE * ONSET_LEAD_MS) / 1000),
  );
  const fragment = samples.slice(
    start,
    start + Math.round(seconds * SAMPLE_RATE),
  );
  if (fragment.length < Math.round(seconds * SAMPLE_RATE)) return undefined;
  const size = Math.round((SAMPLE_RATE * ONSET_WINDOW_MS) / 1000);
  let voiced = 0;
  for (let index = 0; index < fragment.length; index += size) {
    if (onsetWindow(fragment, index, size) > onset.threshold) voiced++;
  }
  return {
    samples: fragment,
    voicedSeconds: (voiced * ONSET_WINDOW_MS) / 1000,
  };
}

/**
 * `speechSeconds` of speech from the clip's onset, then `silenceSeconds` of digital silence. Undefined
 * when fewer than `minVoicedSeconds` of the fragment are voiced: the caller picks another clip.
 */
export function speechFromOnsetThenSilenceWav(
  wav: Uint8Array,
  speechSeconds: number,
  silenceSeconds: number,
  minVoicedSeconds = 0,
): Uint8Array | undefined {
  const fragment = fragmentFromOnset(wavSamples(wav), speechSeconds);
  if (!fragment || fragment.voicedSeconds < minVoicedSeconds) return undefined;
  return spliceWav([pcm16Wav(fragment.samples, SAMPLE_RATE), silenceSeconds]);
}

/** A WAV with `seconds` of digital silence inserted at its middle. */
export function pauseInMiddleWav(wav: Uint8Array, seconds = 3): Uint8Array {
  const samples = wavSamples(wav);
  const half = Math.floor(samples.length / 2);
  return spliceWav([
    pcm16Wav(samples.slice(0, half), SAMPLE_RATE),
    seconds,
    pcm16Wav(samples.slice(half), SAMPLE_RATE),
  ]);
}

export type SpeechClip = { wav: Uint8Array; reference: string };

/** Share of the sentence's different words that appear among the words heard. */
export function coverage(reference: string, heard: string): number {
  const words = new Set(normalizeText(reference).split(" ").filter(Boolean));
  const said = new Set(normalizeText(heard).split(" ").filter(Boolean));
  if (words.size === 0) return 0;
  return [...words].filter((word) => said.has(word)).length / words.size;
}

/** At least this share of each sentence must come back in the two-clips case. */
export const MIN_COVERAGE = 0.5;

export async function measureSilence(
  transcribe: Transcribe,
  cases: readonly SilenceCase[] = SILENCE_CASES,
  /** FLEURS clips for the cases where speech must survive. Two are needed for all of them. */
  clips: readonly SpeechClip[] = [],
  /** Called with the name and bytes of every file sent, so a person can listen to them. */
  keep: (name: string, audio: Uint8Array) => Promise<void> | void = () => {},
): Promise<SilenceResult> {
  const results: SilenceResult["cases"] = [];
  const problems: string[] = [];
  const run = async (name: string, audio: Uint8Array, measuredOnly = false) => {
    await keep(name, audio);
    const answer = await timed(async () => transcribe(audio, "audio/wav"));
    results.push({
      name,
      transcript: answer.text,
      ...(answer.error ? { failure: answer.error } : {}),
      ...(measuredOnly ? { measured: true as const } : {}),
    });
    if (answer.error) {
      if (!measuredOnly)
        problems.push(`${name}: the request failed (${answer.error})`);
      return undefined;
    }
    return answer.text;
  };
  for (const item of cases) {
    const heard = await run(item.name, silenceWav(item.seconds, item.noise));
    if (heard !== undefined && heard.trim() !== "") {
      problems.push(`${item.name}: heard ${JSON.stringify(heard)}`);
    }
  }
  const [first, second] = clips;
  if (first) {
    const name = "2 s of speech from its onset, then 10 s of silence";
    // The first clip that has at least 1 s of speech in its first 2 s from the onset.
    const source = clips.find(
      (clip) => speechFromOnsetThenSilenceWav(clip.wav, 2, 10, 1) !== undefined,
    );
    if (!source) {
      problems.push(
        `${name}: none of the ${clips.length} clips has 1 s of speech in 2 s from its onset, so the case could not be built`,
      );
    } else {
      const heard = await run(
        name,
        speechFromOnsetThenSilenceWav(source.wav, 2, 10, 1) as Uint8Array,
      );
      if (heard !== undefined) {
        const said = normalizeText(heard).split(" ").filter(Boolean);
        const known = new Set(normalizeText(source.reference).split(" "));
        if (said.length === 0) {
          problems.push(`${name}: the speech was dropped, nothing came back`);
        } else if (!said.some((word) => known.has(word))) {
          problems.push(
            `${name}: none of the words heard are in the sentence (heard ${JSON.stringify(heard)})`,
          );
        }
      }
      // Measured only: whether one short word survives. Reported, never failing.
      const word = speechFromOnsetThenSilenceWav(source.wav, 0.6, 3);
      if (word) {
        await run(
          "a short word: 0.6 s from the speech onset, then 3 s of silence (measured only)",
          word,
          true,
        );
      }
    }
    const alone = await timed(async () => transcribe(first.wav, "audio/wav"));
    const pausedName = "one whole clip with a 3 s pause in its middle";
    const paused = await run(pausedName, pauseInMiddleWav(first.wav));
    if (alone.error) {
      problems.push(`${pausedName}: the clip alone failed (${alone.error})`);
    } else if (paused !== undefined) {
      const before = wordErrorRate(first.reference, alone.text).wer;
      const after = wordErrorRate(first.reference, paused).wer;
      if (Math.round((after - before) * 1000) / 1000 > FORMAT_TOLERANCE) {
        problems.push(
          `${pausedName}: ${(after * 100).toFixed(1)}% against ${(before * 100).toFixed(1)}% for the clip alone; the most allowed is ${FORMAT_TOLERANCE * 100} points worse`,
        );
      }
    }
  }
  if (first && second) {
    const name = "two whole clips, 5 s of silence between, 3 s after";
    const heard = await run(name, spliceWav([first.wav, 5, second.wav, 3]));
    if (heard !== undefined) {
      for (const [index, clip] of [first, second].entries()) {
        const share = coverage(clip.reference, heard);
        if (share < MIN_COVERAGE) {
          problems.push(
            `${name}: only ${(share * 100).toFixed(0)}% of the words of sentence ${index + 1} came back (heard ${JSON.stringify(heard)})`,
          );
        }
      }
    }
  }
  return { cases: results, passed: problems.length === 0, problems };
}

// -------------------------------------------------------------------------------------- report

export type Report = {
  date: string;
  label: string;
  service: {
    provider: string;
    /** Whether the service is on this computer. The address itself is not written: it can be a secret. */
    endpoint: "this computer" | "elsewhere";
    model: string;
    language: string | null;
    promptSet: boolean;
    joinSegments: boolean;
  };
  dataset: string;
  wer?: WerResult;
  formats?: FormatsResult;
  silence?: SilenceResult;
  passed: boolean;
  problems: string[];
};

export function describeService(
  config: TranscriptionConfig,
): Report["service"] {
  const host = new URL(config.baseUrl).hostname;
  const local = ["127.0.0.1", "localhost", "[::1]", "::1"].includes(host);
  return {
    provider: config.provider,
    endpoint: local ? "this computer" : "elsewhere",
    model: config.model,
    language: config.language ?? null,
    promptSet: Boolean(config.prompt),
    joinSegments: Boolean(config.joinSegments),
  };
}

/** A case name as a file name: "2 s of speech, then 10 s of silence" is "2-s-of-speech-then-10-s-of-silence". */
export function fileSafe(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function reportName(
  date: string,
  label: string,
  modes: { wer: boolean; formats: boolean; silence: boolean },
  clips: number,
): string {
  const safe = label
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "");
  if (!safe) throw new Error("--model-label needs letters or digits.");
  const only = !modes.formats && !modes.silence && modes.wer;
  const parts = [date, safe];
  if (!only) {
    parts.push(
      [
        modes.wer && "wer",
        modes.formats && "formats",
        modes.silence && "silence",
      ]
        .filter(Boolean)
        .join("-"),
    );
  }
  if (modes.wer && clips !== DEFAULT_CLIPS) parts.push(`n${clips}`);
  return parts.join("-");
}

const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
const seconds = (value: number) => `${value.toFixed(2)} s`;
// The backslash is escaped first, or a `\` before a `|` would cancel the escape and split the row.
const cell = (text: string) =>
  text
    .replace(/\\/g, "\\\\")
    .replace(/\|/g, "\\|")
    .replace(/\s+/g, " ")
    .trim();

export function renderMarkdown(report: Report): string {
  const lines: string[] = [
    `# Dictation proof: ${report.label}`,
    "",
    `- Date: ${report.date}`,
    `- Service: ${report.service.provider}, on ${report.service.endpoint}, model \`${report.service.model}\``,
    `- Language sent: ${report.service.language ?? "none (the service decides)"}; prompt sent: ${report.service.promptSet ? "yes" : "no"}`,
    `- Result: **${report.passed ? "passed" : "FAILED"}**`,
    "",
  ];
  for (const problem of report.problems) lines.push(`- Problem: ${problem}`);
  if (report.problems.length > 0) lines.push("");
  if (report.wer) {
    const w = report.wer;
    lines.push(
      "## 7a. Word error rate",
      "",
      `Data: the Italian test split of Google FLEURS (google/fleurs, CC BY 4.0), ${w.clips} clips picked evenly from its list. One uncounted request is sent first, so the model is loaded. ${NORMALISATION_SUMMARY}`,
      "",
      "| Measure | Value |",
      "|---|---|",
      `| Word error rate | ${percent(w.wer)} (${w.substitutions} substituted, ${w.deletions} deleted, ${w.insertions} inserted, of ${w.refWords} words) |`,
      `| Requests that failed | ${w.failed} |`,
      `| Median time per request | ${seconds(w.medianSeconds)}, for clips of a median ${seconds(w.medianAudioSeconds)} |`,
      `| 95th percentile | ${seconds(w.p95Seconds)} |`,
      `| Audio sent | ${w.audioSeconds.toFixed(0)} s, waited ${w.realTimeFactor.toFixed(2)} s per second of audio |`,
      "",
      `The ${w.worst.length} worst lines:`,
      "",
      "| Clip | Errors | Reference | Heard |",
      "|---|---|---|---|",
      ...w.worst.map(
        (line) =>
          `| ${line.id} | ${line.errors} of ${line.refWords} | ${cell(line.reference)} | ${cell(line.failure ? `(request failed: ${line.failure})` : line.hypothesis)} |`,
      ),
      "",
    );
  }
  if (report.formats) {
    const f = report.formats;
    lines.push(
      "## 7b. Formats",
      "",
      `${f.clips} clips, each as WAV, as webm/opus (32 kbit/s) and as fragmented mp4/aac (64 kbit/s), made by ffmpeg. A compressed form passes when it is not worse than the WAV by more than ${f.tolerance * 100} WER points.`,
      "",
      "| Form | Word error rate | Against wav |",
      "|---|---|---|",
      `| wav | ${percent(f.wer.wav)} | |`,
      `| webm/opus | ${percent(f.wer.webm)} | ${(f.difference.webm * 100).toFixed(1)} points |`,
      `| mp4/aac | ${percent(f.wer.mp4)} | ${(f.difference.mp4 * 100).toFixed(1)} points |`,
      "",
    );
  }
  if (report.silence) {
    lines.push(
      "## 7c. Silence, noise, and speech that must survive",
      "",
      "Digital silence and low room noise (white noise at about -50 dBFS), sent as WAV: every transcript must be empty. The other cases use FLEURS clips and are the guard the other way: speech must still come back after silence (2 s from the speech onset, where the onset is the first 20 ms window above 5% of the clip's own peak, starting 100 ms before it, and at least 1 s of the 2 s above that level), around a pause, and for two clips with silence between them (at least half of each sentence's words). Rows marked (measured only) are reported and never fail the run.",
      "",
      "| Case | Transcript |",
      "|---|---|",
      ...report.silence.cases.map(
        (item) =>
          `| ${item.name} | ${item.failure ? `request failed: ${cell(item.failure)}` : item.transcript.trim() === "" ? "(empty)" : cell(JSON.stringify(item.transcript))} |`,
      ),
      "",
    );
  }
  return lines.join("\n");
}

// ----------------------------------------------------------------------------------------- CLI

type Options = {
  n: number;
  label?: string;
  wer: boolean;
  formats: boolean;
  silence: boolean;
  maxWer?: number;
  language?: string;
  keepAudio?: string;
};

export function parseArguments(argv: readonly string[]): Options {
  const options: Options = {
    n: DEFAULT_CLIPS,
    wer: false,
    formats: false,
    silence: false,
  };
  const value = (flag: string, index: number) => {
    const next = argv[index + 1];
    if (next === undefined || next.startsWith("--")) {
      throw new Error(`${flag} needs a value.`);
    }
    return next;
  };
  for (let index = 0; index < argv.length; index++) {
    const flag = argv[index] as string;
    if (flag === "--n") {
      const n = Number(value(flag, index++));
      if (!Number.isInteger(n) || n < 1 || n > 800) {
        throw new Error("--n must be a whole number from 1 to 800.");
      }
      options.n = n;
    } else if (flag === "--model-label") {
      options.label = value(flag, index++);
    } else if (flag === "--language") {
      const code = value(flag, index++).trim().toLowerCase();
      if (!DICTATION_LANGUAGES.has(code)) {
        throw new Error(
          "--language must be a two-letter language code Whisper supports, such as it or en.",
        );
      }
      options.language = code;
    } else if (flag === "--keep-audio") {
      options.keepAudio = value(flag, index++);
    } else if (flag === "--max-wer") {
      const pct = Number(value(flag, index++));
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        throw new Error("--max-wer is a percentage from 0 to 100.");
      }
      options.maxWer = pct / 100;
    } else if (flag === "--formats") options.formats = true;
    else if (flag === "--silence") options.silence = true;
    else if (flag === "--wer") options.wer = true;
    else
      throw new Error(
        `Unknown option ${flag}. See the top of evals/dictation/wer.ts.`,
      );
  }
  if (!options.formats && !options.silence) options.wer = true;
  return options;
}

async function main() {
  let options: Options;
  let config: TranscriptionConfig | undefined;
  try {
    options = parseArguments(process.argv.slice(2));
    config = transcriptionConfig(process.env);
    if (config && options.language)
      config = { ...config, language: options.language };
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  }
  if (!config) {
    console.error(
      "No transcription service is set up. Run this with the settings dictation uses, for the local Whisper: bun --env-file=openbot/.env evals/dictation/wer.ts",
    );
    process.exit(1);
  }
  const provider = createTranscriptionProvider(config);
  const transcribe = productTranscribe(provider);
  const here = import.meta.dir;

  // One request nobody counts: the service is up, and the model is in memory when the clock starts.
  const warm = await timed(() => transcribe(silenceWav(2, true), "audio/wav"));
  if (warm.error) {
    console.error(`The transcription service did not answer: ${warm.error}`);
    process.exit(1);
  }

  const report: Report = {
    date: new Date().toISOString().slice(0, 10),
    label:
      options.label ??
      process.env.FREEDUET_WHISPER_MODEL?.trim() ??
      config.model,
    service: describeService(config),
    dataset: "google/fleurs, Italian (it_it), test split, CC BY 4.0",
    passed: true,
    problems: [],
  };
  const log = (line: string) => console.error(line);

  if (options.wer || options.formats) {
    const wanted = options.wer ? options.n : FORMAT_CLIPS;
    const clips = await loadClips({
      n: wanted,
      cacheDir: join(here, ".cache"),
      log,
    });
    if (options.wer) {
      report.wer = await measureWer(
        clips,
        transcribe,
        undefined,
        (done, total) => {
          if (done % 10 === 0 || done === total) log(`7a: ${done} of ${total}`);
        },
      );
      if (report.wer.failed > 0) {
        report.problems.push(`${report.wer.failed} requests failed in 7a.`);
      }
      if (options.maxWer !== undefined && report.wer.wer > options.maxWer) {
        report.problems.push(
          `The word error rate ${percent(report.wer.wer)} is above the ${percent(options.maxWer)} asked for.`,
        );
      }
    }
    if (options.formats) {
      const five = pickFive(clips);
      report.formats = await measureFormats(five, transcribe, ffmpegConvert);
      report.problems.push(...report.formats.problems.map((p) => `7b: ${p}`));
    }
  }
  if (options.silence) {
    const speech = await loadClips({
      // Four, so the onset case can move on to the next clip when one has too little speech.
      n: 4,
      cacheDir: join(here, ".cache"),
      log,
    });
    report.silence = await measureSilence(
      transcribe,
      SILENCE_CASES,
      await Promise.all(
        speech.map(async (clip) => ({
          wav: await Bun.file(clip.path).bytes(),
          reference: clip.reference,
        })),
      ),
      options.keepAudio
        ? async (name, audio) => {
            mkdirSync(options.keepAudio as string, { recursive: true });
            await Bun.write(
              join(options.keepAudio as string, `${fileSafe(name)}.wav`),
              audio,
            );
          }
        : undefined,
    );
    report.problems.push(...report.silence.problems.map((p) => `7c: ${p}`));
  }
  report.passed = report.problems.length === 0;

  const name = reportName(
    report.date,
    report.label,
    options,
    report.wer?.clips ?? options.n,
  );
  const reports = join(here, "reports");
  mkdirSync(reports, { recursive: true });
  await Bun.write(
    join(reports, `${name}.json`),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  await Bun.write(join(reports, `${name}.md`), renderMarkdown(report));
  console.log(renderMarkdown(report));
  console.error(`Written: evals/dictation/reports/${name}.{json,md}`);
  process.exit(report.passed ? 0 : 1);
}

function pickFive(clips: readonly Clip[]): Clip[] {
  const step = clips.length / FORMAT_CLIPS;
  return Array.from(
    { length: Math.min(FORMAT_CLIPS, clips.length) },
    (_, index) => clips[Math.floor(index * step)] as Clip,
  );
}

if (import.meta.main) await main();
