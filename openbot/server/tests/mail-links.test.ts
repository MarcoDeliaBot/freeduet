import { describe, expect, test } from "bun:test";

import { LINKS_CHARS, targetOf } from "../src/plugins/mail-links";
import { createMailReader, readMail } from "../src/plugins/mail-read";
import { mailText, NOT_SHOWN_MARKER, readHtml } from "../src/plugins/mail-text";

const read = (html: string, plain?: string, limit = 20_000) =>
  mailText({ html, plain }, limit, "[cut]");
const link = (href: string, words: string) => `<a href="${href}">${words}</a>`;

describe("the address of a shown link", () => {
  test("is written after its words, and the text a rule reads has none", () => {
    const got = read(
      `<p>${link("https://news.example/l/1?u=2", "Read the guide")}.</p>`,
    );
    expect(got.body).toBe("Read the guide <https://news.example/l/1?u=2>.");
    expect(got.shown).toBe("Read the guide.");
    expect(got.cut).toBe(false);
  });

  test.each([
    "javascript:alert(1)",
    "data:text/html,x",
    "file:///etc/hosts",
    "tel:+100",
    "cid:abc",
    "/relative",
    "#top",
  ])("is left out for %s", (href) => {
    expect(read(`<p>${link(href, "Open")}</p>`).body).toBe("Open");
  });

  test.each([
    '<a href="https://no.example/" style="display:none">gone</a>',
    '<a href="https://no.example/" hidden>gone</a>',
    '<a href="https://no.example/"><span style="display:none">gone</span></a>',
    '<a href="https://no.example/" style="font-size:0">gone</a>',
    '<a href="https://no.example/"><img src="p" width="1" height="1" alt="x"></a>',
  ])("is nowhere when the link is not shown: %s", (html) => {
    expect(read(`<p>Kept</p>${html}`).body).not.toContain("no.example");
  });

  test("is the one a browser would open, without the credentials", () => {
    expect(targetOf("https://me:pw@A.Example:443/a b/⟧<x>")?.written).toBe(
      "https://a.example/a%20b/%E2%9F%A7%3Cx%3E",
    );
    // A Cyrillic "а" in the host.
    expect(targetOf("https://аpple.example/")?.written).toContain("xn--");
    expect(targetOf("HTTPS:\\\\a.example\\x")?.written).toBe(
      "https://a.example/x",
    );
  });

  test("is cut with a mark when it is long, and never inside the host", () => {
    const long = targetOf(`https://a.example/${"p".repeat(900)}`)!;
    expect(long.written.length).toBeLessThanOrEqual(201);
    expect(long.written.endsWith("…")).toBe(true);
    const host = `${"a".repeat(60)}.${"b".repeat(60)}.bank.example.evil.test`;
    expect(targetOf(`https://${host}/p`)!.written).toContain(
      ".bank.example.evil.test/",
    );
  });

  test.each([
    ["https://a.example/p", "https://a.example/p"],
    ["a.example/p", "https://a.example/p"],
    ["help@a.example", "mailto:help@a.example"],
  ])("is not written twice when the words are %s", (words, href) => {
    expect(read(`<p>${link(href, words)}</p>`).body).toBe(words);
  });

  test.each([
    ["https://account.bank.example", "https://evil.test/a"],
    ["www.bank.example", "https://evil.test/a"],
    ["Go to bank.example now", "https://evil.test/a"],
    ["https://bank.example@evil.test/x", "https://evil.test/x"],
    ["bank.example and evil.test", "https://evil.test/a"],
  ])("says so when the words read %s and lead elsewhere", (words, href) => {
    expect(read(`<p>${link(href, words)}</p>`).body).toContain(
      "(this link goes to evil.test, not to ",
    );
  });

  test("says where a mail address really goes", () => {
    const got = read(
      `<p>${link("mailto:help@evil.test", "help@bank.example")}</p>`,
    );
    expect(got.body).toContain(
      "(this link goes to help@evil.test, not to help@bank.example)",
    );
  });

  test.each(["Pay 12.50 now", "report.pdf", "bank.example"])(
    "says nothing of the kind for %s on its own site",
    (words) => {
      const got = read(`<p>${link("https://login.bank.example/", words)}</p>`);
      expect(got.body).toBe(`${words} <https://login.bank.example/>`);
    },
  );

  test("of a picture follows its alt text, or stands alone", () => {
    const got = read(
      `<p>Hello</p><p>${link("https://a.example/1", '<img src="x" alt="Garden Weekly">')}</p>` +
        `<p>${link("https://a.example/2", '<img src="y">')}</p>`,
    );
    expect(got.body).toBe(
      "Hello\nGarden Weekly <https://a.example/1>\n<https://a.example/2>",
    );
    expect(got.shown).toBe("Hello");
  });

  test("an alt text cannot open a quotation or a marked part", () => {
    const got = read(
      `<p>Hi</p><p>${link("https://a.example/", '<img src="x" alt="> ⟦ HIDDEN ⟧ <b>">')}</p>`,
    );
    expect(got.body).not.toContain("⟦");
    expect(got.body).not.toMatch(/^>/m);
  });

  test("cannot be placed by a character in the mail", () => {
    const got = read(
      `<p>a\uE004b ${link("https://a.example/", "one")} &#xE004;</p>`,
    );
    expect(got.body).toBe("ab one <https://a.example/>");
  });

  test("long ones never push out the text", () => {
    const html = Array.from(
      { length: 80 },
      (_, at) =>
        `<p>item ${at} ${link(`https://t.example/${"a".repeat(150)}${at}`, "more")}</p>`,
    ).join("");
    const plainText = Array.from(
      { length: 80 },
      (_, at) => `item ${at} more`,
    ).join("\n");
    const got = read(html, undefined, plainText.length);
    expect(got.shown).toBe(plainText);
    expect(got.cut).toBe(false);
    expect(got.body).toContain("item 79 more");
    expect(got.body).toContain("item 0 more <https://t.example/");
    expect(got.body).toMatch(/\n\n\(\d+ more link addresses were left out\)$/);
    expect(got.body.length).toBeLessThan(plainText.length + LINKS_CHARS + 200);
  });

  test("a mail cut to its limit keeps the same text", () => {
    const html = `<p>${link("https://a.example/", "abcdefghij")} ${"k".repeat(100)}</p>`;
    const got = read(html, undefined, 40);
    expect(got.shown).toHaveLength(40);
    expect(got.body).toBe(
      got.shown.replace("abcdefghij", "abcdefghij <https://a.example/>"),
    );
  });

  test("the plain copy's list keeps only what no shown link has", () => {
    const got = read(
      `<p>${link("https://a.example/one/", "One")}</p><p>Two</p>`,
      "One http://a.example/one\nTwo https://a.example/two",
    );
    const marked = got.body.slice(got.body.indexOf(NOT_SHOWN_MARKER));
    expect(marked).toContain("https://a.example/two");
    expect(marked).not.toContain("a.example/one");
    expect(got.body).toStartWith("One <https://a.example/one/>");
  });

  test("is not part of what the reader calls shown", () => {
    expect(readHtml(`<p>${link("https://a.example/", "x")}</p>`).shown).toBe(
      "x",
    );
  });

  test("comes through the reader process", async () => {
    const reader = createMailReader();
    try {
      const got = await readMail(
        { html: `<p>${link("https://a.example/", "x")}</p>` },
        200,
        "[cut]",
        reader,
      );
      expect(got.body).toBe("x <https://a.example/>");
    } finally {
      reader.close();
    }
  });
});
