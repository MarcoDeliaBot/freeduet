/**
 * D439: the diagrams as one HTML file (examples/freeduet/diagrams), copied to /opt/diagrams in the computer image.
 * The first tests are static and need no browser. The rest writes the examples with the real command and reads
 * them in a real Chromium:
 *
 *   cd agent-computer && OPENBOT_COMPUTER_BROWSER=1 bun test tests/diagrams.test.ts
 *
 * In this sandbox: PLAYWRIGHT_BROWSERS_PATH=/tmp/pwb.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { Browser } from "playwright";
import { BROWSER_HOOK_TIMEOUT_MS } from "./browser-hook-timeout";

const asked = process.env.OPENBOT_COMPUTER_BROWSER === "1";
const folder = join(
  import.meta.dir,
  "..",
  "..",
  "examples",
  "freeduet",
  "diagrams",
);
const script = join(folder, "diagram.cjs");
const KINDS = ["architecture", "dataflow", "flow", "sequence", "timeline"];
const facts = (kind: string) =>
  JSON.parse(readFileSync(join(folder, "examples", `${kind}.json`), "utf8"));
const written = (value: unknown): string => require(script).page(value);

describe("diagrams: the image and the facts", () => {
  test("the image copies the folder read only and the build writes and checks every example", () => {
    const dockerfile = readFileSync(
      join(import.meta.dir, "..", "Dockerfile"),
      "utf8",
    );
    const start = dockerfile.indexOf(
      "COPY examples/freeduet/diagrams /opt/diagrams\n",
    );
    expect(start).toBeGreaterThan(-1);
    const block = dockerfile.slice(start, dockerfile.indexOf("\n\n", start));
    expect(block).toContain("chmod -R a-w /opt/diagrams");
    expect(block).toContain(
      'for f in /opt/diagrams/examples/*.json; do node /opt/diagrams/diagram.cjs make "$f"',
    );
    expect(block).toContain("|| exit 1; done");
    // Nothing is fetched or installed for it.
    expect(block).not.toMatch(/curl|wget|git |apt-get|npm|bun add|pip /);
  });

  test("one example of each kind, and each page holds no script, no outside address and a closed content policy", () => {
    expect(readdirSync(join(folder, "examples")).sort()).toEqual(
      KINDS.map((kind) => `${kind}.json`),
    );
    for (const kind of KINDS) {
      const html = written(facts(kind));
      expect(html).toContain(
        `content="default-src 'none'; style-src 'unsafe-inline'"`,
      );
      expect(html).not.toMatch(/<script|<link|<img|https?:|url\(|@import/i);
      expect(html).toContain(
        '<meta name="viewport" content="width=device-width, initial-scale=1">',
      );
    }
  });

  test("the words of the facts are text on the page, never markup", () => {
    const html = written({
      type: "flow",
      title: '<script>x</script> & "y"',
      lang: 'it"><b>',
      steps: [{ name: "<img src=x>", detail: "'z'" }],
    });
    expect(html).not.toContain("<script>x");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b>");
    expect(html).toContain(
      "&lt;script&gt;x&lt;/script&gt; &amp; &quot;y&quot;",
    );
  });

  test.each([
    ["an unknown kind", { type: "pie", title: "t" }, '"type" is one of'],
    [
      "an inherited name as a kind",
      { type: "toString", title: "t" },
      '"type" is one of',
    ],
    [
      "a misspelled key, which would drop a fact",
      { type: "flow", title: "t", steps: [{ name: "a", detial: "b" }] },
      'unknown key "detial"',
    ],
    [
      "a link to nothing",
      {
        type: "architecture",
        title: "t",
        layers: [{ items: [{ id: "a", name: "A" }] }],
        links: [{ from: "a", to: "b" }],
      },
      'no item has the id "b"',
    ],
    [
      "one id twice",
      {
        type: "architecture",
        title: "t",
        layers: [
          {
            items: [
              { id: "a", name: "A" },
              { id: "a", name: "B" },
            ],
          },
        ],
      },
      "used twice",
    ],
    [
      "a message from a stranger",
      {
        type: "sequence",
        title: "t",
        actors: ["A", "B"],
        messages: [{ from: "C", to: "A", text: "x" }],
      },
      '"C" is not an actor',
    ],
    [
      "seven actors",
      {
        type: "sequence",
        title: "t",
        actors: ["a", "b", "c", "d", "e", "f", "g"],
        messages: [{ from: "a", to: "b", text: "x" }],
      },
      "2 to 6 actors",
    ],
    [
      "an arrow after the last step",
      JSON.parse(
        '{"type":"flow","title":"t","steps":[{"name":"a","then":"b"}]}',
      ),
      "no next step",
    ],
    [
      "an unknown change",
      { type: "flow", title: "t", steps: [{ name: "a", change: "moved" }] },
      '"change" is one of',
    ],
    [
      "an empty list",
      { type: "timeline", title: "t", events: [] },
      "at least one entry",
    ],
    [
      "a number where a text goes",
      { type: "timeline", title: "t", events: [{ when: 2020, name: "a" }] },
      '"when" must be text',
    ],
  ])("refuses %s", (_, value, message) => {
    expect(() => written(value)).toThrow(message);
  });
});

describe.skipIf(!asked)("diagrams in a real browser", () => {
  let browser: Browser;
  let workspace = "";
  const run = (...args: string[]) => {
    const result = spawnSync("node", [script, ...args], {
      encoding: "utf8",
      // In the image NODE_PATH names the global packages; here the package of this folder.
      env: {
        ...process.env,
        NODE_PATH: join(import.meta.dir, "..", "node_modules"),
      },
      timeout: 90_000,
    });
    return { code: result.status, out: `${result.stdout}${result.stderr}` };
  };

  beforeAll(async () => {
    workspace = await mkdtemp(join(tmpdir(), "diagrams-"));
    const { chromium } = await import("playwright");
    browser = await chromium.launch();
  }, BROWSER_HOOK_TIMEOUT_MS);
  afterAll(async () => {
    await browser?.close();
    await rm(workspace, { recursive: true, force: true });
  }, BROWSER_HOOK_TIMEOUT_MS);

  test.each(KINDS)(
    "%s: written and checked by the command, then measured at 1440 and 390",
    async (kind) => {
      const out = join(workspace, "out", `${kind}.html`);
      const made = run("make", join(folder, "examples", `${kind}.json`), out);
      expect(made.out).toContain("PASS computer (1440 px)");
      expect(made.out).toContain("PASS phone (390 px)");
      expect(made.code).toBe(0);
      for (const width of [1440, 390]) {
        const page = await browser.newPage({
          viewport: { width, height: 844 },
        });
        const requests: string[] = [];
        page.on("request", (request) => requests.push(request.url()));
        await page.goto(pathToFileURL(out).href);
        const seen = await page.evaluate(() => {
          const shown = [...document.querySelectorAll("body *")].filter(
            (element) =>
              element.getClientRects().length > 0 &&
              [...element.childNodes].some(
                (node) => node.nodeType === 3 && node.textContent?.trim(),
              ),
          );
          return {
            sideways:
              document.documentElement.scrollWidth -
              document.documentElement.clientWidth,
            smallest: Math.min(
              ...shown.map((element) =>
                Number.parseFloat(getComputedStyle(element).fontSize),
              ),
            ),
            out: shown.filter((element) => {
              const box = element.getBoundingClientRect();
              return box.left < -1 || box.right > innerWidth + 1;
            }).length,
          };
        });
        expect(seen.sideways).toBeLessThanOrEqual(0);
        expect(seen.smallest).toBeGreaterThanOrEqual(12);
        expect(seen.out).toBe(0);
        expect(requests).toEqual([pathToFileURL(out).href]);
        await page.close();
      }
    },
    120_000,
  );

  test("a sequence draws its arrows from lifeline to lifeline on a computer and names both ends on a phone", async () => {
    const path = join(workspace, "seq.html");
    await writeFile(path, written(facts("sequence")));
    const page = await browser.newPage({
      viewport: { width: 1440, height: 900 },
    });
    await page.goto(pathToFileURL(path).href);
    const centre = async (index: number) => {
      const box = await page.locator(".actors p").nth(index).boundingBox();
      return (box?.x ?? 0) + (box?.width ?? 0) / 2;
    };
    const line = await page.locator(".line").nth(0).boundingBox();
    expect(Math.abs((line?.x ?? 0) - (await centre(0)))).toBeLessThan(3);
    expect(
      Math.abs((line?.x ?? 0) + (line?.width ?? 0) - (await centre(1))),
    ).toBeLessThan(3);
    expect(await page.locator(".who").first().isVisible()).toBe(false);
    await page.setViewportSize({ width: 390, height: 844 });
    expect(await page.locator(".who").first().isVisible()).toBe(true);
    expect(await page.locator(".actors").isVisible()).toBe(false);
    await page.close();
  }, 60_000);

  test.each([
    [
      "a box wider than a phone",
      '<div style="width:600px">wide</div>',
      "scrolls sideways",
    ],
    ["tiny text", '<p style="font-size:8px">tiny</p>', "text of 8 px"],
    [
      "text cut off by its box",
      '<div style="width:40px;overflow:hidden;white-space:nowrap">a long line of words</div>',
      "text cut off",
    ],
    [
      "a picture from another address",
      '<p>x</p><img src="http://diagram.invalid/a.png">',
      "asks for another address",
    ],
    [
      "a request the page's own policy stops",
      `<meta http-equiv="Content-Security-Policy" content="default-src 'none'"><p>x</p><img src="http://diagram.invalid/a.png">`,
      "blocked by the page's content policy",
    ],
    ["no text at all", "<div></div>", "shows no text"],
  ])(
    "the check fails a page with %s",
    async (_, body, message) => {
      const path = join(workspace, "bad.html");
      await writeFile(
        path,
        `<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">${body}`,
      );
      const checked = run("check", path);
      expect(checked.out).toContain(message);
      expect(checked.code).toBe(1);
    },
    60_000,
  );

  test("wrong facts and a missing page are not a pass, and write nothing", async () => {
    const input = join(workspace, "wrong.json");
    await writeFile(input, '{"type":"flow","title":"t","steps":[]}');
    const out = join(workspace, "wrong.html");
    const made = run("make", input, out);
    expect(made.out).toContain("NOT CHECKED");
    expect(made.code).toBe(2);
    expect(() => readFileSync(out)).toThrow();
    expect(run("check", out).code).toBe(2);
  }, 60_000);
});
