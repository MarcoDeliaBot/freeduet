/**
 * Reads a mail outside the server's own process (D465).
 *
 * The reading (mail-text.ts) has its own caps, work count and deadline, but a check between two steps
 * cannot stop one long step. So a mail with HTML is read by a child process that is killed when it
 * takes too long: the server keeps working, and the mail is handed on from its plain-text copy, said
 * to be unread. A mail with no HTML needs none of that and is read here, in linear time.
 *
 * A child, started on first use, reads one mail at a time from a queue. It is replaced after a large
 * reading and stopped when idle, so that the memory one mail took is not held.
 */
import { fileURLToPath } from "node:url";
import { LINKS_CHARS } from "./mail-links";
import {
  HTML_MAX_CHARS,
  type MailParts,
  type MailText,
  type MessageParts,
  mailText,
  NOT_SHOWN_MAX,
  unreadMail,
} from "./mail-text";

/** The longest one reading may run before its process is killed. */
export const READ_LIMIT_MS = 3_000;
/** The longest a mail waits for its turn. */
/** How many mails that ended a process from outside are remembered. */
const MAX_ENDED = 200;
const WAIT_LIMIT_MS = 6_000;
/** The longest a new process may take to say it is ready. */
const START_LIMIT_MS = 10_000;
/* A small mail takes about a millisecond, so a burst is held by its size more than by its count. */
const MAX_WAITING = 1_000;
const MAX_WAITING_CHARS = 32_000_000;
/** After a reading of more than this, with none waiting, the child is replaced: it keeps what it grew to. */
const LARGE_READING_CHARS = 200_000;
const IDLE_MS = 60_000;
/** One log line of a kind in this long; the next says how many were not written. */
const LOG_EVERY_MS = 60_000;
/** After this many failures in a row no process is started for {@link PAUSE_MS}. */
const FAILURES_BEFORE_PAUSE = 3;
const PAUSE_MS = 30_000;
/** The most of a plain-text copy that is read at all. */
const PLAIN_READ_CHARS = 200_000;
const MAX_ANSWER_CHARS = 1_000_000;

export type ReaderRequest =
  | { op: "mail"; parts: MailParts; limit: number; cutMarker: string }
  | { op: "shown"; html: string };

export type ReaderOptions = {
  command?: string[];
  limitMs?: number;
  waitMs?: number;
  startMs?: number;
  pauseMs?: number;
  waitingChars?: number;
  idleMs?: number;
  log?: (line: string) => void;
};

/** Why a mail was not read: the reader's state, or this mail's own reading. */
export type NotRead = NonNullable<MailText["notRead"]>;
type Answer = { result: unknown } | { notRead: NotRead };

const CHILD = fileURLToPath(new URL("./mail-reader-child.ts", import.meta.url));

/** Nothing of the server's: no key, no database address. Bun writes no cache file for it either. */
function childEnvironment(): Record<string, string> {
  const env: Record<string, string> = {
    BUN_RUNTIME_TRANSPILER_CACHE_PATH: "0",
  };
  // Windows cannot start a program without knowing where it is itself.
  if (process.platform === "win32")
    env.SystemRoot = process.env.SystemRoot ?? "C:\\Windows";
  return env;
}

type Child = {
  process: Bun.Subprocess<"pipe", "pipe", "ignore">;
  ready: boolean;
};

type Job = {
  id: number;
  request: ReaderRequest;
  limitMs: number;
  mail?: string;
  chars: number;
  valid: (result: unknown) => boolean;
  done: (answer: Answer) => void;
  timer?: ReturnType<typeof setTimeout>;
};

export function createMailReader(options: ReaderOptions = {}) {
  const command = options.command ?? [
    process.execPath,
    "--no-env-file",
    "--no-install",
    CHILD,
  ];
  const fullLimit = options.limitMs ?? READ_LIMIT_MS;
  const waiting: Job[] = [];
  let child: Child | null = null;
  let current: Job | null = null;
  let failures = 0;
  let pausedUntil = 0;
  let next = 0;
  let started = 0;
  let waitingChars = 0;
  let idle: ReturnType<typeof setTimeout> | undefined;
  const logged = new Map<string, { at: number; held: number }>();
  /** The mails whose reading was ended from outside once, the oldest first. */
  const endedOnce = new Set<string>();

  /** The kind of thing that happened, and nothing of any mail. */
  function log(event: string): void {
    const last = logged.get(event);
    const now = performance.now();
    if (last && now - last.at < LOG_EVERY_MS) {
      last.held++;
      return;
    }
    logged.set(event, { at: now, held: 0 });
    (options.log ?? console.warn)(
      JSON.stringify({
        type: "mail-reader",
        event,
        ...(last?.held ? { notLogged: last.held } : {}),
      }),
    );
  }

  const UNAVAILABLE: Answer = { notRead: "unavailable" };

  function finish(answer: Answer): void {
    const job = current;
    if (!job) return;
    current = null;
    clearTimeout(job.timer);
    job.done(answer);
    pump();
  }

  function drop(job: Job): void {
    clearTimeout(job.timer);
    waitingChars -= job.chars;
  }

  function kill(): void {
    const held = child;
    child = null;
    held?.process.kill("SIGKILL");
  }

  /**
   * The reading in hand did not give an answer. `notRead` is `unreadable` when the process had the
   * mail, and `unavailable` when it never got to it.
   */
  function fail(event: string, notRead: NotRead, counts = true): void {
    kill();
    log(event);
    if (counts && ++failures >= FAILURES_BEFORE_PAUSE) {
      const pause = options.pauseMs ?? PAUSE_MS;
      pausedUntil = performance.now() + pause;
      log("pause-started");
      setTimeout(() => log("pause-ended"), pause).unref();
      // One more failure after the pause starts the next one.
      failures = FAILURES_BEFORE_PAUSE - 1;
    }
    finish({ notRead });
  }

  function send(to: Child, job: Job): void {
    clearTimeout(job.timer);
    // A reading that was given less than the full time says nothing about the process.
    job.timer = setTimeout(
      () => fail("killed", "unreadable", job.limitMs >= fullLimit),
      job.limitMs,
    );
    try {
      to.process.stdin.write(
        `${JSON.stringify({ id: job.id, ...job.request })}\n`,
      );
      Promise.resolve(to.process.stdin.flush()).catch(() => {});
    } catch {
      if (child === to) fail("write-failed", "unavailable");
    }
  }

  function heard(from: Child, line: string): void {
    if (child !== from) return;
    let message: { ready?: unknown; id?: unknown; result?: unknown };
    try {
      message = JSON.parse(line);
    } catch {
      fail("bad-answer", "unreadable");
      return;
    }
    if (message?.ready === true && !from.ready) {
      from.ready = true;
      if (current) send(from, current);
      return;
    }
    if (
      !current ||
      message?.id !== current.id ||
      !current.valid(message.result)
    ) {
      fail("bad-answer", "unreadable");
      return;
    }
    failures = 0;
    if (current.mail) endedOnce.delete(current.mail);
    // Not in the middle of a burst: a start for every mail of it would keep the others waiting.
    if (current.chars > LARGE_READING_CHARS && waiting.length === 0) kill();
    finish({ result: message.result });
  }

  /**
   * The process was ended by a signal that was not sent from here, as when the machine runs out of
   * memory. That may not be the mail's doing, so the first time another try is asked for; a second
   * time for the same mail is taken as its own.
   */
  function endedFromOutside(mail: string): void {
    if (endedOnce.has(mail)) return fail("ended", "unreadable");
    endedOnce.add(mail);
    if (endedOnce.size > MAX_ENDED)
      endedOnce.delete(endedOnce.values().next().value as string);
    fail("ended", "unavailable");
  }

  async function listen(from: Child): Promise<void> {
    const decoder = new TextDecoder();
    let pieces: string[] = [];
    let held = 0;
    let closed = false;
    const reader = from.process.stdout.getReader();
    try {
      for (;;) {
        const { done, value: chunk } = await reader.read();
        if (done) {
          closed = true;
          break;
        }
        const text = decoder.decode(chunk, { stream: true });
        let at = 0;
        for (
          let end = text.indexOf("\n");
          end >= 0;
          end = text.indexOf("\n", at)
        ) {
          pieces.push(text.slice(at, end));
          at = end + 1;
          heard(from, pieces.join(""));
          pieces = [];
          held = 0;
        }
        pieces.push(text.slice(at));
        held += text.length - at;
        if (held > MAX_ANSWER_CHARS) break;
      }
    } catch {
      // A broken pipe is an ended process.
    } finally {
      reader.releaseLock();
    }
    // How it ended is known once it has; a process still running keeps the reading's own limit.
    if (closed) await from.process.exited;
    if (child !== from) return;
    if (!current) kill();
    else if (!from.ready) fail("not-started", "unavailable");
    else if (closed && from.process.signalCode && current.mail)
      endedFromOutside(current.mail);
    else fail("crashed", "unreadable");
  }

  function start(): Child | null {
    try {
      const made: Child = {
        process: Bun.spawn(command, {
          stdin: "pipe",
          stdout: "pipe",
          stderr: "ignore",
          env: childEnvironment(),
          cwd: fileURLToPath(new URL(".", import.meta.url)),
        }),
        ready: false,
      };
      // The child must not keep the server, or a test run, alive.
      made.process.unref();
      started++;
      void listen(made);
      return made;
    } catch {
      return null;
    }
  }

  function pump(): void {
    clearTimeout(idle);
    while (!current) {
      const job = waiting.shift();
      if (!job) {
        if (child) {
          idle = setTimeout(kill, options.idleMs ?? IDLE_MS);
          idle.unref();
        }
        return;
      }
      drop(job);
      if (performance.now() < pausedUntil) {
        log("refused-paused");
        job.done(UNAVAILABLE);
        continue;
      }
      current = job;
      child ??= start();
      if (!child) fail("cannot-start", "unavailable");
      else if (child.ready) send(child, job);
      else
        job.timer = setTimeout(
          () => fail("not-started", "unavailable"),
          options.startMs ?? START_LIMIT_MS,
        );
    }
  }

  /** The child's answer, or why there is none. Never rejects. */
  function ask(
    request: ReaderRequest,
    valid: Job["valid"],
    limitMs = fullLimit,
    mail?: string,
  ): Promise<Answer> {
    return new Promise((done) => {
      const chars = sizeOf(request);
      const full =
        waiting.length >= MAX_WAITING ||
        (waiting.length > 0 &&
          waitingChars + chars > (options.waitingChars ?? MAX_WAITING_CHARS));
      if (performance.now() < pausedUntil || full) {
        log(full ? "refused-queue-full" : "refused-paused");
        done(UNAVAILABLE);
        return;
      }
      const job: Job = {
        id: ++next,
        request,
        valid,
        done,
        chars,
        limitMs: Math.min(limitMs, fullLimit),
        mail: mail?.slice(0, 256),
      };
      job.timer = setTimeout(() => {
        const at = waiting.indexOf(job);
        if (at < 0) return;
        waiting.splice(at, 1);
        drop(job);
        log("refused-waited-too-long");
        done(UNAVAILABLE);
      }, options.waitMs ?? WAIT_LIMIT_MS);
      waitingChars += chars;
      waiting.push(job);
      pump();
    });
  }

  return {
    ask,
    /** The process now running, and how many were started. For tests. */
    state: () => ({ pid: child?.process.pid ?? null, started }),
    close(): void {
      for (const job of waiting.splice(0)) {
        drop(job);
        job.done(UNAVAILABLE);
      }
      clearTimeout(idle);
      kill();
      finish(UNAVAILABLE);
      clearTimeout(idle);
    },
  };
}

export type MailReader = ReturnType<typeof createMailReader>;

/** The characters of mail a request carries. */
function sizeOf(request: ReaderRequest): number {
  if (request.op === "shown") return request.html.length;
  let size = 0;
  for (const message of [request.parts, ...(request.parts.attached ?? [])])
    size += (message.html?.length ?? 0) + (message.plain?.length ?? 0);
  return size;
}

/** For the mail a member reads. */
export const mailReader = createMailReader();
/** For the email trigger alone, so that nothing in the person's inbox can hold up a delivery. */
export const triggerReader = createMailReader();

/** A message's parts cut to what is read at all, so that nothing later works on more. */
function capped<T extends MessageParts>(parts: T): T {
  const plain = parts.plain ?? "";
  return {
    ...parts,
    plain: plain.slice(0, PLAIN_READ_CHARS),
    // One character more, so that the reader sees that it was longer.
    html: parts.html?.slice(0, HTML_MAX_CHARS + 1),
    incomplete: parts.incomplete || plain.length > PLAIN_READ_CHARS,
  };
}

/** {@link mailText}, with a mail that has HTML read in the child. Never rejects for a mail. */
export async function readMail(
  parts: MailParts,
  limit: number,
  cutMarker: string,
  reader: MailReader = mailReader,
  /** Names the mail, where the same one can be asked for again. */
  mail?: string,
): Promise<MailText> {
  const whole: MailParts = {
    ...capped(parts),
    attached: parts.attached?.map(capped),
  };
  if (![whole, ...(whole.attached ?? [])].some((message) => message.html))
    return mailText(whole, limit, cutMarker);
  const most = limit * 2 + NOT_SHOWN_MAX + LINKS_CHARS;
  const result = await reader.ask(
    { op: "mail", parts: whole, limit, cutMarker },
    (answer) => {
      const read = answer as Partial<MailText> | null;
      return (
        typeof read?.body === "string" &&
        typeof read.shown === "string" &&
        typeof read.cut === "boolean" &&
        read.body.length <= most &&
        read.shown.length <= most
      );
    },
    undefined,
    mail,
  );
  if ("result" in result) return result.result as MailText;
  return {
    ...unreadMail(whole.plain, limit, cutMarker, true),
    notRead: result.notRead,
  };
}

/** What an HTML body shows, or `null` when it was not read within `limitMs`. */
export async function readShown(
  html: string,
  limitMs: number = READ_LIMIT_MS,
  reader: MailReader = mailReader,
): Promise<{ shown: string; cut: boolean } | null> {
  const result = await reader.ask(
    { op: "shown", html: html.slice(0, HTML_MAX_CHARS + 1) },
    (answer) => {
      const read = answer as { shown?: unknown; cut?: unknown } | null;
      return typeof read?.shown === "string" && typeof read.cut === "boolean";
    },
    limitMs,
  );
  return "result" in result
    ? (result.result as { shown: string; cut: boolean })
    : null;
}
