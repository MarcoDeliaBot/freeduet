/**
 * Reads a mail outside the server's own process (D465).
 *
 * The reading (mail-text.ts) has its own caps, work count and deadline, but a check between two steps
 * cannot stop one long step. So a mail with HTML is read by a child process that is killed when it
 * takes too long: the server keeps working, and the mail is handed on from its plain-text copy, said
 * to be unread. A mail with no HTML needs none of that and is read here, in linear time.
 *
 * One child, started on first use, reads one mail at a time from a short queue.
 */
import { fileURLToPath } from "node:url";
import {
  HTML_MAX_CHARS,
  type MailParts,
  type MailText,
  mailText,
  type MessageParts,
  NOT_SHOWN_MAX,
  unreadMail,
} from "./mail-text";

/** The longest one reading may run before its process is killed. */
export const READ_LIMIT_MS = 3_000;
/** The longest a mail waits for its turn. */
const WAIT_LIMIT_MS = 6_000;
/** The longest a new process may take to say it is ready. */
const START_LIMIT_MS = 10_000;
const MAX_WAITING = 16;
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
};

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
  valid: (result: unknown) => boolean;
  done: (result: unknown) => void;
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

  function finish(result: unknown): void {
    const job = current;
    if (!job) return;
    current = null;
    clearTimeout(job.timer);
    job.done(result);
    pump();
  }

  function kill(): void {
    const held = child;
    child = null;
    held?.process.kill("SIGKILL");
  }

  /** The reading in hand did not give an answer. */
  function fail(counts = true): void {
    kill();
    if (counts && ++failures >= FAILURES_BEFORE_PAUSE) {
      pausedUntil = performance.now() + (options.pauseMs ?? PAUSE_MS);
      // One more failure after the pause starts the next one.
      failures = FAILURES_BEFORE_PAUSE - 1;
    }
    finish(null);
  }

  function send(to: Child, job: Job): void {
    clearTimeout(job.timer);
    // A reading that was given less than the full time says nothing about the process.
    job.timer = setTimeout(() => fail(job.limitMs >= fullLimit), job.limitMs);
    try {
      to.process.stdin.write(
        `${JSON.stringify({ id: job.id, ...job.request })}\n`,
      );
      Promise.resolve(to.process.stdin.flush()).catch(() => {});
    } catch {
      if (child === to) fail();
    }
  }

  function heard(from: Child, line: string): void {
    if (child !== from) return;
    let message: { ready?: unknown; id?: unknown; result?: unknown };
    try {
      message = JSON.parse(line);
    } catch {
      fail();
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
      fail();
      return;
    }
    failures = 0;
    finish(message.result);
  }

  async function listen(from: Child): Promise<void> {
    const decoder = new TextDecoder();
    let pieces: string[] = [];
    let held = 0;
    try {
      for await (const chunk of from.process.stdout) {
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
    }
    if (child !== from) return;
    if (current) fail();
    else kill();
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
    while (!current) {
      const job = waiting.shift();
      if (!job) return;
      clearTimeout(job.timer);
      if (performance.now() < pausedUntil) {
        job.done(null);
        continue;
      }
      current = job;
      child ??= start();
      if (!child) fail();
      else if (child.ready) send(child, job);
      else job.timer = setTimeout(fail, options.startMs ?? START_LIMIT_MS);
    }
  }

  /** The child's answer, or `null` when the mail was not read. Never rejects. */
  function ask(
    request: ReaderRequest,
    valid: Job["valid"],
    limitMs = fullLimit,
  ): Promise<unknown> {
    return new Promise((done) => {
      if (performance.now() < pausedUntil || waiting.length >= MAX_WAITING) {
        done(null);
        return;
      }
      const job: Job = {
        id: ++next,
        request,
        valid,
        done,
        limitMs: Math.min(limitMs, fullLimit),
      };
      job.timer = setTimeout(() => {
        const at = waiting.indexOf(job);
        if (at < 0) return;
        waiting.splice(at, 1);
        done(null);
      }, options.waitMs ?? WAIT_LIMIT_MS);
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
        clearTimeout(job.timer);
        job.done(null);
      }
      kill();
      finish(null);
    },
  };
}

export type MailReader = ReturnType<typeof createMailReader>;

export const mailReader = createMailReader();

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
): Promise<MailText> {
  const whole: MailParts = {
    ...capped(parts),
    attached: parts.attached?.map(capped),
  };
  if (![whole, ...(whole.attached ?? [])].some((message) => message.html))
    return mailText(whole, limit, cutMarker);
  const most = limit * 2 + NOT_SHOWN_MAX;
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
  );
  return (
    (result as MailText | null) ??
    unreadMail(whole.plain, limit, cutMarker, true)
  );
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
  return result as { shown: string; cut: boolean } | null;
}
