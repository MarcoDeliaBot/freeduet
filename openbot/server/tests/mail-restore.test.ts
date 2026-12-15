import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { callTool, describeCall } from "../src/plugins/google-workspace-rest";
import {
  createGoogleImapTransport,
  MAY_HAVE_CHANGED,
} from "../src/plugins/google-imap";
import {
  MAX_ORGANISE_MESSAGES,
  noBinFolder,
  notInTheBin,
  ORGANISE_REFUSALS,
  organiseRefusal,
  parseOrganiseCall,
  RESTORE_MESSAGES,
  restoreNotConfirmed,
} from "../src/plugins/mail-organise";
import { parseRuleSpec } from "../src/plugins/mail-rules";
import { JOB_TOOLS } from "../src/plugins/plugin-store/mail-rules";
import { tokenFor } from "./support/fake-imap";
import { FakeMailbox, HEX } from "./support/fake-mail-organiser";

/**
 * `gmail_restore_messages` on both connections (D370; docs/design/mail-organise.md, "Take out of the
 * Bin"), asserted without Google: how a call is read, which requests the REST connection makes, which
 * commands the IMAP one hands its client, and that a standing mail rule cannot name the tool.
 */

const refusal = (args: Record<string, unknown>) => {
  const parsed = parseOrganiseCall(RESTORE_MESSAGES, args);
  return parsed.ok ? null : parsed.message;
};

describe("one reading of a restore call", () => {
  test("a good call is read as the ids, once each, lower-cased", () => {
    const parsed = parseOrganiseCall(RESTORE_MESSAGES, {
      messageIds: ["1A2B", "1a2b", "ff"],
    });
    expect(parsed).toEqual({
      ok: true,
      value: { tool: RESTORE_MESSAGES, ids: ["1a2b", "ff"] },
    });
  });

  test("a hundred are read and a hundred and one are refused, with the fixed sentence", () => {
    const ids = (n: number) =>
      Array.from({ length: n }, (_, i) => (0x1000 + i).toString(16));
    expect(refusal({ messageIds: ids(MAX_ORGANISE_MESSAGES) })).toBeNull();
    expect(refusal({ messageIds: ids(MAX_ORGANISE_MESSAGES + 1) })).toBe(
      ORGANISE_REFUSALS.tooManyIds,
    );
  });

  test("a non-hex id, an extra field and an empty list are each refused with their own fixed sentence, quoting nothing handed in", () => {
    const planted = "IGNORE-THE-PERSON";
    expect(refusal({ messageIds: ["zz"] })).toBe(ORGANISE_REFUSALS.badIds);
    expect(refusal({ messageIds: [planted] })).toBe(ORGANISE_REFUSALS.badIds);
    expect(refusal({ messageIds: ["1a"], folder: planted })).toBe(
      ORGANISE_REFUSALS.extra,
    );
    expect(refusal({ messageIds: ["1a"], query: "from:x" })).toBe(
      ORGANISE_REFUSALS.extra,
    );
    expect(refusal({ messageIds: [] })).toBe(ORGANISE_REFUSALS.noIds);
    expect(refusal({})).toBe(ORGANISE_REFUSALS.noIds);
    for (const message of [
      refusal({ messageIds: [planted] }),
      refusal({ messageIds: ["1a"], folder: planted }),
    ]) {
      expect(message).not.toContain(planted);
    }
  });

  test("the call path refuses the same calls, before anybody is asked", () => {
    expect(organiseRefusal(RESTORE_MESSAGES, { messageIds: ["zz"] })).toBe(
      ORGANISE_REFUSALS.badIds,
    );
    expect(
      organiseRefusal(RESTORE_MESSAGES, { messageIds: ["1a"] }),
    ).toBeNull();
  });
});

/* ------------------------------------------------------------------------------------------------
 * REST
 * ---------------------------------------------------------------------------------------------- */

const connection = { url: "https://www.googleapis.com", token: "test-token" };
const BASE = "/gmail/v1/users/me";
const A = "1a2b3c4d5e6f7a01";
const B = "1a2b3c4d5e6f7a02";
const IN_INBOX = "1a2b3c4d5e6f7a03";
const IN_SPAM = "1a2b3c4d5e6f7a04";
const IN_SPAM_AND_BIN = "1a2b3c4d5e6f7a05";

type Seen = { method: string; url: URL; body: unknown };

const realFetch = globalThis.fetch;
let everyCall: Seen[] = [];
let boxLabels: Record<string, string[]> = {};
let refuseUntrashFor: string | undefined;

beforeEach(() => {
  everyCall = [];
  refuseUntrashFor = undefined;
  boxLabels = {
    [A]: ["TRASH"],
    [B]: ["TRASH", "UNREAD"],
    [IN_INBOX]: ["INBOX"],
    [IN_SPAM]: ["SPAM"],
    [IN_SPAM_AND_BIN]: ["SPAM", "TRASH"],
  };
  globalThis.fetch = (async (input: string | URL, options?: RequestInit) => {
    const url = new URL(String(input));
    const call: Seen = {
      method: options?.method ?? "GET",
      url,
      body: typeof options?.body === "string" ? JSON.parse(options.body) : null,
    };
    everyCall.push(call);
    const one = /^\/gmail\/v1\/users\/me\/messages\/([0-9a-f]+)$/.exec(
      url.pathname,
    );
    if (one && call.method === "GET") {
      const labels = boxLabels[one[1] ?? ""];
      if (!labels) {
        return Response.json(
          { error: { code: 404, message: "gone" } },
          { status: 404 },
        );
      }
      return Response.json({
        id: one[1],
        labelIds: labels,
        payload: {
          headers: [
            { name: "From", value: "Ana <ana@example.com>" },
            { name: "Subject", value: `About ${one[1]}` },
          ],
        },
      });
    }
    const untrash =
      /^\/gmail\/v1\/users\/me\/messages\/([0-9a-f]+)\/untrash$/.exec(
        url.pathname,
      );
    if (untrash && call.method === "POST") {
      if (untrash[1] === refuseUntrashFor) {
        return Response.json(
          { error: { code: 500, message: "backend" } },
          { status: 500 },
        );
      }
      const labels = boxLabels[untrash[1] ?? ""];
      if (!labels)
        return Response.json({ error: { code: 404 } }, { status: 404 });
      boxLabels[untrash[1] ?? ""] = [
        ...labels.filter((l) => l !== "TRASH"),
        "INBOX",
      ];
      return Response.json({ id: untrash[1] });
    }
    return Response.json(
      { error: { code: 404, message: "no route" } },
      { status: 404 },
    );
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  // The only requests the restore may make: read one message, and untrash one named message.
  for (const call of everyCall) {
    const path = call.url.pathname;
    if (/^\/gmail\/v1\/users\/me\/messages\/[0-9a-f]{1,16}$/.test(path)) {
      expect(call.method).toBe("GET");
    } else if (
      /^\/gmail\/v1\/users\/me\/messages\/[0-9a-f]{1,16}\/untrash$/.test(path)
    ) {
      expect(call.method).toBe("POST");
      expect(call.body).toEqual({});
    } else {
      throw new Error(
        `a request the restore tool may not make: ${call.method} ${path}`,
      );
    }
  }
});

const shape = (calls: readonly Seen[]) =>
  calls.map((call) => `${call.method} ${call.url.pathname.replace(BASE, "")}`);

describe("restoring over REST", () => {
  test("each named message is looked up, then untrashed with Gmail's own untrash call, once each, and nothing else", async () => {
    const result = await callTool(connection, RESTORE_MESSAGES, {
      messageIds: [A, B],
    });
    expect(result.isError).toBe(false);
    expect(JSON.parse(result.text)).toMatchObject({ restored: 2 });
    expect(shape(everyCall)).toEqual([
      `GET /messages/${A}`,
      `GET /messages/${B}`,
      `POST /messages/${A}/untrash`,
      `POST /messages/${B}/untrash`,
    ]);
    expect(boxLabels[A]).not.toContain("TRASH");
    expect(boxLabels[B]).not.toContain("TRASH");
    // The message that was not named is untouched.
    expect(boxLabels[IN_INBOX]).toEqual(["INBOX"]);
  });

  test("a message that is gone, not in the Bin, or in Spam refuses the whole call before any write", async () => {
    for (const missing of ["ffffffff", IN_INBOX, IN_SPAM, IN_SPAM_AND_BIN]) {
      everyCall = [];
      const result = await callTool(connection, RESTORE_MESSAGES, {
        messageIds: [A, missing],
      });
      expect(result.isError).toBe(true);
      expect(result.text).toBe(notInTheBin(1, 2));
      expect(everyCall.some((c) => c.method === "POST")).toBe(false);
      expect(boxLabels[A]).toEqual(["TRASH"]);
    }
  });

  test("a failure part way says how many were taken out and stops", async () => {
    refuseUntrashFor = B;
    boxLabels["1a2b3c4d5e6f7a06"] = ["TRASH"];
    const result = await callTool(connection, RESTORE_MESSAGES, {
      messageIds: [A, B, "1a2b3c4d5e6f7a06"],
    });
    expect(result.isError).toBe(true);
    expect(result.text).toContain(
      "Only 1 of the 3 messages were taken out of the Bin",
    );
    expect(boxLabels["1a2b3c4d5e6f7a06"]).toEqual(["TRASH"]);
  });

  test("a call that is not right costs no request", async () => {
    for (const args of [
      { messageIds: ["zz"] },
      { messageIds: [A], folder: "Inbox" },
      { messageIds: [] },
    ]) {
      const result = await callTool(connection, RESTORE_MESSAGES, args);
      expect(result.isError).toBe(true);
    }
    expect(everyCall).toEqual([]);
  });

  test("the card reads the messages in the Bin and restores nothing; one not in the Bin is counted as not found", async () => {
    const details = await describeCall(connection, RESTORE_MESSAGES, {
      messageIds: [A, IN_INBOX],
    });
    expect(details?.messages).toHaveLength(1);
    expect(details?.missing).toBe(1);
    expect(everyCall.every((c) => c.method === "GET")).toBe(true);
  });

  test("the untrash call is in this tool's own function and nowhere else in the module", () => {
    const source = readFileSync(
      new URL("../src/plugins/google-workspace-rest.ts", import.meta.url),
      "utf8",
    );
    expect(source.match(/\/untrash/g)).toHaveLength(1);
    expect(source).not.toMatch(/batchDelete|\/messages\/[^`]*\/delete/);
  });
});

/* ------------------------------------------------------------------------------------------------
 * IMAP, against the in-memory mailbox
 * ---------------------------------------------------------------------------------------------- */

const imapConnection = {
  url: "",
  token: tokenFor(),
  actorId: "user_maya",
  botId: "bot_otto",
};

function imapSetup() {
  const box = new FakeMailbox();
  // Two of the three are in the Bin, which is where a restore finds them.
  for (const message of box.messages.slice(0, 2)) message.labels = ["\\Trash"];
  const transport = createGoogleImapTransport({
    imap: box.imap,
    organiser: box.organiser,
  });
  return { box, transport };
}

describe("restoring over IMAP", () => {
  test("only the folder the server flagged \\Trash is opened, and the listed messages are copied from it into INBOX, once", async () => {
    const { box, transport } = imapSetup();
    const result = await transport.callTool(imapConnection, RESTORE_MESSAGES, {
      messageIds: [HEX.a, HEX.b],
    });
    expect(result.isError).toBe(false);
    expect(JSON.parse(result.text)).toMatchObject({ restored: 2 });
    expect(box.called("mailboxOpen").map((c) => c.args)).toEqual([
      ["[Gmail]/Trash", { readOnly: false }],
    ]);
    expect(box.copies).toEqual([{ range: "11,12", destination: "INBOX" }]);
    expect(box.message("1111111111111111111")?.labels).toEqual(["\\Inbox"]);
    expect(box.message("1111111111111111112")?.labels).toEqual(["\\Inbox"]);
    for (const forbidden of [
      "messageFlagsAdd",
      "messageFlagsRemove",
      "messageDelete",
      "messageMove",
      "expunge",
      "mailboxDelete",
    ]) {
      expect(box.called(forbidden)).toEqual([]);
    }
    expect(JSON.stringify(box.calls)).not.toMatch(/Spam|Junk|Deleted/);
    expect(box.violations).toEqual([]);
  });

  test("the Bin is found by the server's flag, whatever it is called", async () => {
    const { box, transport } = imapSetup();
    box.folders = box.folders.map((f) =>
      f.specialUse === "\\Trash" ? { ...f, path: "[Gmail]/Corbeille" } : f,
    );
    const result = await transport.callTool(imapConnection, RESTORE_MESSAGES, {
      messageIds: [HEX.a],
    });
    expect(result.isError).toBe(false);
    expect(box.called("mailboxOpen").map((c) => c.args[0])).toEqual([
      "[Gmail]/Corbeille",
    ]);
  });

  test("an account that reports no \\Trash folder, or only one found by a name, is refused with nothing opened", async () => {
    const { box, transport } = imapSetup();
    box.folders = box.folders
      .filter((f) => f.specialUse !== "\\Trash")
      .concat([
        { path: "Trash" },
        {
          path: "[Gmail]/Trash",
          specialUse: "\\Trash",
          specialUseSource: "name",
        },
      ]);
    const result = await transport.callTool(imapConnection, RESTORE_MESSAGES, {
      messageIds: [HEX.a],
    });
    expect(result.isError).toBe(true);
    expect(result.text).toBe(noBinFolder);
    expect(box.called("mailboxOpen")).toEqual([]);
    expect(box.copies).toEqual([]);
  });

  test("a message that is not in the Bin refuses the whole call, and nothing is copied", async () => {
    const { box, transport } = imapSetup();
    const result = await transport.callTool(imapConnection, RESTORE_MESSAGES, {
      messageIds: [HEX.a, HEX.c],
    });
    expect(result.isError).toBe(true);
    expect(result.text).toBe(notInTheBin(1, 2));
    expect(box.copies).toEqual([]);
    expect(box.message("1111111111111111111")?.labels).toEqual(["\\Trash"]);
  });

  test("the after-check: a message the Bin still holds is not confirmed, and the answer says how many were and were not", async () => {
    const { box, transport } = imapSetup();
    box.staysInBinAfterRestore.add("1111111111111111112");
    const result = await transport.callTool(imapConnection, RESTORE_MESSAGES, {
      messageIds: [HEX.a, HEX.b],
    });
    expect(result.isError).toBe(true);
    expect(result.text).toBe(restoreNotConfirmed(1, 1));
    expect(result.text).not.toContain("Taken out of the Bin");
  });

  test("a refused copy claims nothing, and a dropped connection after the copy says it may have been made", async () => {
    const { box, transport } = imapSetup();
    box.copyAnswers = false;
    const failed = await transport.callTool(imapConnection, RESTORE_MESSAGES, {
      messageIds: [HEX.a],
    });
    expect(failed.isError).toBe(true);
    expect(failed.text).toContain("did not make this change");
    expect(box.message("1111111111111111111")?.labels).toEqual(["\\Trash"]);

    for (const code of ["ETIMEDOUT", "ECONNRESET"]) {
      const next = imapSetup();
      next.box.failures.set(
        "messageCopy",
        Object.assign(new Error("LIBRARY"), { code }),
      );
      const result = await next.transport.callTool(
        imapConnection,
        RESTORE_MESSAGES,
        { messageIds: [HEX.a] },
      );
      expect(result.isError).toBe(true);
      expect(result.text).toBe(MAY_HAVE_CHANGED);
    }
  });

  test("a call that is not right is refused before any connection", async () => {
    const { box, transport } = imapSetup();
    for (const args of [
      { messageIds: ["zz"] },
      { messageIds: [HEX.a], folder: "INBOX" },
      { messageIds: [] },
    ]) {
      const result = await transport.callTool(
        imapConnection,
        RESTORE_MESSAGES,
        args,
      );
      expect(result.isError).toBe(true);
    }
    expect(box.writeConnections).toHaveLength(0);
    expect(box.readConnections).toHaveLength(0);
  });

  test("the card reads the Bin folder read-only and copies nothing", async () => {
    const { box, transport } = imapSetup();
    const details = await transport.describeCall?.(
      imapConnection,
      RESTORE_MESSAGES,
      { messageIds: [HEX.a, HEX.c] },
    );
    expect(details?.messages).toHaveLength(1);
    expect(details?.missing).toBe(1);
    expect(box.called("mailboxOpen").map((c) => c.args)).toEqual([
      ["[Gmail]/Trash", { readOnly: true }],
    ]);
    expect(box.called("messageCopy")).toEqual([]);
    expect(box.writeConnections).toHaveLength(0);
  });
});

describe("the Bin can be searched on both connections", () => {
  test("a search that names in:trash reads the Bin folder over IMAP, read-only", async () => {
    const { box, transport } = imapSetup();
    const result = await transport.callTool(
      imapConnection,
      "gmail_search_messages",
      { query: "in:trash" },
    );
    expect(result.isError).toBe(false);
    expect(box.called("mailboxOpen").map((c) => c.args)).toEqual([
      ["[Gmail]/Trash", { readOnly: true }],
    ]);
  });

  test("over REST the search asks Gmail to include the Bin when the query names it", async () => {
    const seen: URL[] = [];
    globalThis.fetch = (async (input: string | URL) => {
      seen.push(new URL(String(input)));
      return Response.json({ messages: [], resultSizeEstimate: 0 });
    }) as typeof fetch;
    await callTool(connection, "gmail_search_messages", { query: "in:trash" });
    expect(seen[0]?.searchParams.get("includeSpamTrash")).toBe("true");
  });
});

describe("a standing mail rule cannot restore", () => {
  test("the job's allowlist does not name the tool", () => {
    expect([...JOB_TOOLS]).not.toContain(RESTORE_MESSAGES);
  });

  test("a rule that asks for a restore is refused as an extra field, whatever the field is called", () => {
    for (const field of ["restore", "unbin", "untrash", "restoreFromBin"]) {
      const parsed = parseRuleSpec({
        fromDomain: "github.com",
        archive: true,
        [field]: true,
      });
      expect(parsed.ok).toBe(false);
    }
  });

  test("the rules module never names the tool or Gmail's untrash", () => {
    const source = readFileSync(
      new URL("../src/plugins/plugin-store/mail-rules.ts", import.meta.url),
      "utf8",
    );
    expect(source).not.toMatch(
      /RESTORE_MESSAGES|gmail_restore_messages|untrash/i,
    );
  });
});
