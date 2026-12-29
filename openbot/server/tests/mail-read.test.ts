/** A mail's HTML is read outside the server's process, and nothing it does there stops the server. */
import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  createMailReader,
  type MailReader,
  type ReaderOptions,
  readMail,
  readShown,
} from "../src/plugins/mail-read";
import {
  PARTLY_READ,
  PLAIN_KEPT,
  readHtml,
  UNREAD,
} from "../src/plugins/mail-text";
import { addressOf } from "../src/plugins/mail-rules";
import {
  bareAddress,
  createGoogleImapTransport,
} from "../src/plugins/google-imap";
import { DEFAULT_QUERY } from "../src/plugins/google-workspace-rest";
import { FakeGmail, textMail, tokenFor } from "./support/fake-imap";

const folder = mkdtempSync(join(tmpdir(), "mail-read-"));
const readers: MailReader[] = [];
afterAll(() => {
  for (const reader of readers) reader.close();
  rmSync(folder, { recursive: true, force: true });
});

const reader = (options?: ReaderOptions) => {
  const made = createMailReader(options);
  readers.push(made);
  return made;
};

/** A stand-in for the child: `onLine` is run for each request. */
let scripts = 0;
function standIn(onLine: string, start = `say({ ready: true });`) {
  const file = join(folder, `child-${++scripts}.ts`);
  writeFileSync(
    file,
    `const say = (m) => process.stdout.write(JSON.stringify(m) + "\\n");
${start}
for await (const line of console) {
  const request = JSON.parse(line);
  ${onLine}
}`,
  );
  return [process.execPath, "--no-env-file", file];
}
/** Spins on a mail that says SPIN and reads any other. */
const spinsOnCue = () =>
  standIn(
    `if (line.includes("SPIN")) for (;;) {}
  say({ id: request.id, result: { body: "read", shown: "read", cut: false } });`,
  );

/** Whether a process is running; an ended one that nobody has waited for is not. */
function running(pid: number) {
  try {
    process.kill(pid, 0);
  } catch {
    return false;
  }
  if (process.platform !== "linux") return true;
  try {
    return !/\) Z /.test(readFileSync(`/proc/${pid}/stat`, "utf8"));
  } catch {
    return false;
  }
}
async function ends(pid: number) {
  for (let wait = 0; wait < 200 && running(pid); wait++) await Bun.sleep(25);
  return !running(pid);
}

const read = (by: MailReader, word: string) =>
  readMail(
    { html: `<p>${word}</p>`, plain: "plain words" },
    2_000,
    "[cut]",
    by,
  );

const unread = (notRead: "unavailable" | "unreadable") => ({
  body: `${PLAIN_KEPT}\n\nplain words[cut]`,
  shown: "",
  cut: true,
  notRead,
});

describe("the reading process", () => {
  test("reads a mail, and two at once", async () => {
    const own = reader();
    const [one, two] = await Promise.all([read(own, "one"), read(own, "two")]);
    expect(one.shown).toBe("one");
    expect(two.shown).toBe("two");
    expect(own.state().started).toBe(1);
    expect(await readShown("<p>three</p>", 3_000, own)).toEqual({
      shown: "three",
      cut: false,
    });
  }, 30_000);

  test("is not started for a mail with no HTML", async () => {
    const own = reader();
    const result = await readMail({ plain: "hello" }, 2_000, "[cut]", own);
    expect(result).toEqual({ body: "hello", shown: "hello", cut: false });
    expect(own.state().started).toBe(0);
  });

  test("is killed when it never answers, and the next mail is read", async () => {
    const own = reader({ command: spinsOnCue(), limitMs: 2_000 });
    expect((await read(own, "first")).body).toBe("read");
    const pid = own.state().pid as number;

    let gap = 0;
    let last = performance.now();
    const beat = setInterval(() => {
      const now = performance.now();
      gap = Math.max(gap, now - last);
      last = now;
    }, 10);
    const start = performance.now();
    const result = await read(own, "SPIN");
    clearInterval(beat);

    expect(result).toEqual(unread("unreadable"));
    expect(performance.now() - start).toBeGreaterThan(1_900);
    // The server's own loop went on while the other process spun.
    expect(gap).toBeLessThan(1_000);
    expect(await ends(pid)).toBe(true);
    expect((await read(own, "after")).body).toBe("read");
    expect(own.state().started).toBe(2);
  }, 30_000);

  test("that dies, answers rubbish or cannot start gives the labelled plain copy", async () => {
    // It had the mail: the mail's own doing.
    for (const command of [
      standIn("process.exit(1);"),
      standIn(`process.stdout.write("rubbish\\n");`),
      standIn(`say({ id: request.id, result: { body: 3 } });`),
      standIn(`say({ id: -1, result: {} });`),
    ])
      expect(await read(reader({ command }), "x")).toEqual(
        unread("unreadable"),
      );
    // It never got the mail: another try may read it.
    for (const command of [
      standIn("", "process.exit(1);"),
      [join(folder, "no-such-program")],
    ])
      expect(await read(reader({ command }), "x")).toEqual(
        unread("unavailable"),
      );
    const none = reader({ command: [join(folder, "no-such-program")] });
    expect(await readMail({ html: "<p>x</p>" }, 2_000, "[cut]", none)).toEqual({
      body: UNREAD,
      shown: "",
      cut: true,
      notRead: "unavailable",
    });
  }, 30_000);

  test("is left alone for a while after several failures in a row", async () => {
    const lines: string[] = [];
    const own = reader({
      command: standIn("process.exit(1);"),
      pauseMs: 60_000,
      log: (line) => lines.push(JSON.parse(line).event),
    });
    for (let at = 0; at < 8; at++)
      expect(await read(own, "secret words")).toEqual(
        unread(at < 3 ? "unreadable" : "unavailable"),
      );
    // One line of each kind, and nothing of the mail.
    expect(lines).toEqual(["crashed", "pause-started", "refused-paused"]);
    expect(own.state().started).toBe(3);
  }, 30_000);

  test("takes a bounded queue, and nobody waits in it for ever", async () => {
    const own = reader({
      command: standIn(""),
      limitMs: 1_000,
      waitMs: 100,
    });
    const all = await Promise.all(
      Array.from({ length: 40 }, () => read(own, "x")),
    );
    // The one the process had, and the others that only waited.
    expect(all.filter((r) => r.notRead === "unreadable")).toHaveLength(1);
    expect(all.filter((r) => r.notRead === "unavailable")).toHaveLength(39);
    expect(own.state().started).toBe(1);
  }, 30_000);

  test("holds a burst of small mails, and bounds the queue by size", async () => {
    const own = reader();
    const all = await Promise.all(
      Array.from({ length: 200 }, () => read(own, "BUILD FAILED")),
    );
    expect(all.every((r) => r.shown === "BUILD FAILED")).toBe(true);
    const narrow = reader({ waitingChars: 100 });
    const some = await Promise.all(
      Array.from({ length: 5 }, () => read(narrow, "x".repeat(60))),
    );
    // One being read and one waiting; the rest had no room.
    expect(some.map((r) => r.notRead ?? "read")).toEqual([
      "read",
      "read",
      "unavailable",
      "unavailable",
      "unavailable",
    ]);
  }, 30_000);

  test("is replaced after a large reading, and stopped when idle", async () => {
    const own = reader({ idleMs: 500 });
    await read(own, "x");
    const first = own.state().pid as number;
    await read(own, "word ".repeat(50_000));
    expect(await ends(first)).toBe(true);
    await read(own, "x");
    const second = own.state().pid as number;
    expect(second).not.toBe(first);
    expect(await ends(second)).toBe(true);
    expect((await read(own, "again")).shown).toBe("again");
  }, 30_000);

  test("ended from outside, is the mail's fault only the second time", async () => {
    const own = reader({
      command: standIn(
        `if (line.includes("KILL")) process.kill(process.pid, "SIGKILL");
  say({ id: request.id, result: { body: "read", shown: "read", cut: false } });`,
      ),
      pauseMs: 1,
    });
    const why = async (words: string, mail?: string) => {
      await Bun.sleep(5);
      return (
        await readMail(
          { html: `<p>${words}</p>` },
          2_000,
          "[cut]",
          own,
          mail,
        )
      ).notRead;
    };
    expect(await why("KILL", "a")).toBe("unavailable");
    expect(await why("KILL", "a")).toBe("unreadable");
    expect(await why("KILL", "b")).toBe("unavailable");
    // One that is read is forgotten.
    expect(await why("fine", "b")).toBeUndefined();
    expect(await why("KILL", "b")).toBe("unavailable");
    // Where nothing names the mail, nothing can ask for it again.
    expect(await why("KILL")).toBe("unreadable");
  }, 30_000);

  test("is given none of the server's environment", async () => {
    process.env.MAIL_READ_PROBE = "kept-from-the-child";
    try {
      const own = reader({
        command: standIn(
          `say({ id: request.id, result: { shown: JSON.stringify(process.env), cut: false } });`,
        ),
      });
      const seen = (await readShown("<p>x</p>", 3_000, own))?.shown ?? "";
      expect(seen).toContain("BUN_RUNTIME_TRANSPILER_CACHE_PATH");
      expect(seen).not.toContain("kept-from-the-child");
      expect(seen).not.toContain("DATABASE_URL");
    } finally {
      delete process.env.MAIL_READ_PROBE;
    }
  }, 30_000);

  test("keeps no program alive, and ends with the one that started it", async () => {
    const source = join(import.meta.dir, "../src/plugins/mail-read.ts");
    const parent = (after: string) => {
      const file = join(folder, `parent-${++scripts}.ts`);
      writeFileSync(
        file,
        `const { readMail, mailReader } = await import(${JSON.stringify(source)});
await readMail({ html: "<p>x</p>" }, 2000, "[cut]");
console.log(mailReader.state().pid);
${after}`,
      );
      return Bun.spawn([process.execPath, file], { stdout: "pipe" });
    };

    const ended = parent("");
    const first = Number(await new Response(ended.stdout).text());
    expect(await ended.exited).toBe(0);
    expect(await ends(first)).toBe(true);

    const killed = parent("await Bun.sleep(60_000);");
    const chunk = await killed.stdout.getReader().read();
    const second = Number(new TextDecoder().decode(chunk.value));
    expect(running(second)).toBe(true);
    killed.kill("SIGKILL");
    await killed.exited;
    expect(await ends(second)).toBe(true);
  }, 30_000);
});

describe("shapes that were slow", () => {
  const quick = async <T>(work: () => T | Promise<T>) => {
    const start = performance.now();
    const result = await work();
    expect(performance.now() - start).toBeLessThan(5_000);
    return result;
  };

  test("a run of characters that are both space and ignorable", async () => {
    const html = `<p>a<br>\n${"\ufeff".repeat(40)}x</p>`;
    expect((await quick(() => readHtml(html))).shown).toContain("x");
  });

  test("many plain passages against a long hidden text", async () => {
    const result = await quick(() =>
      readMail(
        {
          html: `<p>hi there you</p><div hidden>${"a b ".repeat(61_000)}</div>`,
          plain: "a b c ".repeat(7_500),
        },
        20_000,
        "[cut]",
        reader(),
      ),
    );
    expect(result.shown).toBe("hi there you");
  }, 30_000);

  test("a sender that is very long is no sender", async () => {
    expect(await quick(() => addressOf(`<a${"@".repeat(100_000)}`))).toBeNull();
  });

  test("a partial reading comes first and alone decides", async () => {
    const result = await readMail(
      {
        html: `<p>seen words</p>${"<div>".repeat(600)}`,
        plain: "other words",
      },
      2_000,
      "[cut]",
      reader(),
    );
    expect(result.body).toBe(
      `${PARTLY_READ}\n\nseen words\n\n${PLAIN_KEPT}\n\nother words`,
    );
    expect(result.shown).toBe("seen words");
    expect(result.cut).toBe(true);
  }, 30_000);
});

describe("the app-password connection", () => {
  test("a search spends about three seconds in all on reading HTML", async () => {
    const gmail = new FakeGmail();
    gmail.messages = Array.from({ length: 8 }, (_, at) => ({
      ...textMail({
        uid: at + 1,
        emailId: String(1000 + at),
        threadId: String(1000 + at),
        headers: {},
        body: "",
      }),
      structure: {
        type: "multipart/alternative",
        childNodes: [{ part: "2", type: "text/html", size: 10 }],
      },
      parts: { "2": "<p>x</p>" },
    }));
    gmail.searches.set(
      DEFAULT_QUERY,
      gmail.messages.map((message) => message.uid),
    );
    // Each reading takes a second.
    const slow = reader({
      command: standIn(
        `await Bun.sleep(1000);
  say({ id: request.id, result: { shown: "words", cut: false } });`,
      ),
    });
    const transport = createGoogleImapTransport({
      imap: gmail.imap,
      smtp: gmail.smtp,
      reader: slow,
    });
    const start = performance.now();
    const found = await transport.callTool(
      {
        url: "https://imap.gmail.com/",
        token: tokenFor(),
        actorId: "user_maya",
        botId: "bot_leo",
      },
      "gmail_search_messages",
      {},
    );
    expect(performance.now() - start).toBeLessThan(6_000);
    const snippets = (
      JSON.parse(found.text).messages as { snippet: string }[]
    ).map((message) => message.snippet);
    expect(snippets).toHaveLength(8);
    expect(snippets.filter((s) => s === "words").length).toBeGreaterThan(0);
    expect(snippets.filter((s) => s === "words").length).toBeLessThan(4);
    expect(snippets.filter((s) => s === "").length).toBeGreaterThan(4);
  }, 30_000);

  test("an address entry over 1,000 characters is not one to reply to", () => {
    const entry = (length: number) =>
      `"${"a".repeat(length)}" <sam@example.com>`;
    expect(bareAddress(entry(900))).toBe("sam@example.com");
    expect(bareAddress(entry(1_100))).toBeNull();
  });
});
