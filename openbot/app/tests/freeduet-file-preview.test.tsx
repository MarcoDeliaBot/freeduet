import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import {
  PREVIEW_CSP,
  PREVIEW_MAX_BYTES,
  PREVIEW_SANDBOX,
  previewDocument,
  previewTypeOf,
  usesOtherFiles,
} from "@/freeduet/file-preview";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { MemberFileCard } from "@/freeduet/member-file-card";
import { MemberFilesPanel } from "@/freeduet/member-files-panel";
import { CardLanguageProvider } from "@/freeduet/person-language/use-card-text";
import { settleReactWork } from "./settle-react-work";

/**
 * D244: Preview beside Download, on the Files panel and on the file card, and "Download all (zip)".
 * What is checked: which files get a button, that a page is drawn only in the closed box (exact
 * sandbox and policy), that text is never rendered as HTML, the size cap, and the zip request.
 */

const originalFetch = globalThis.fetch;
const originalCreate = URL.createObjectURL;
const originalRevoke = URL.revokeObjectURL;
let originalClick: typeof HTMLAnchorElement.prototype.click;

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterAll(async () => {
  await settleReactWork();
  globalThis.fetch = originalFetch;
  GlobalRegistrator.unregister();
});

const asked: string[] = [];
const made: Blob[] = [];
const saved: { download: string }[] = [];
let listing: unknown;
let bytesFor: Record<string, BodyInit>;

beforeEach(() => {
  asked.length = 0;
  made.length = 0;
  saved.length = 0;
  URL.createObjectURL = (blob: Blob) => {
    made.push(blob);
    return `blob:http://localhost/${made.length}`;
  };
  URL.revokeObjectURL = () => {};
  originalClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function (this: HTMLAnchorElement) {
    saved.push({ download: this.download });
  };
  globalThis.fetch = Object.assign(
    async (input: RequestInfo | URL) => {
      const url = String(input);
      asked.push(url);
      if (url.endsWith("/files/finished")) return Response.json(listing);
      if (url.endsWith("/files/finished/zip")) return new Response("PK");
      const path = new URL(url, "http://localhost").searchParams.get("path");
      const body = bytesFor[path ?? ""];
      return body === undefined
        ? Response.json({ error: "gone" }, { status: 404 })
        : new Response(body, {
            headers: { "content-type": "application/octet-stream" },
          });
    },
    { preconnect: originalFetch.preconnect },
  ) as typeof fetch;
});

afterEach(() => {
  cleanup();
  globalThis.fetch = originalFetch;
  URL.createObjectURL = originalCreate;
  URL.revokeObjectURL = originalRevoke;
  HTMLAnchorElement.prototype.click = originalClick;
});

const file = (path: string, bytes = 20) => ({
  path,
  name: path.split("/").pop() as string,
  bytes,
  modifiedMs: Date.UTC(2026, 10, 28, 9, 30),
});

function panel(language: "en" | "it" = "en") {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <AppLanguageValue language={language}>
        <MemberFilesPanel botId="gamedev" name="Kai" />
      </AppLanguageValue>
    </QueryClientProvider>,
  );
}

const GAME =
  '<!DOCTYPE html><html><head><title>g</title></head><body><canvas id="c"></canvas><script>document.title="x"</script></body></html>';

describe("which files get a Preview", () => {
  test.each([
    ["a.html", "page"],
    ["a.HTM", "page"],
    ["a.png", "image"],
    ["a.jpg", "image"],
    ["a.jpeg", "image"],
    ["a.gif", "image"],
    ["a.webp", "image"],
    ["a.svg", "image"],
    ["a.mp4", "video"],
    ["a.webm", "video"],
    ["a.mp3", "audio"],
    ["a.wav", "audio"],
    ["a.ogg", "audio"],
    ["a.md", "text"],
    ["a.txt", "text"],
    ["a.json", "text"],
    ["a.csv", "text"],
  ])("%s is a %s", (name, kind) => {
    expect(previewTypeOf(name)?.kind).toBe(kind as never);
  });

  test.each([
    "a.pdf",
    "a.zip",
    "a.js",
    "a.exe",
    "a.xml",
    "noextension",
    "a.html.pdf",
  ])("%s has no preview", (name) => {
    expect(previewTypeOf(name)).toBeNull();
  });

  test("the panel shows Preview only on the previewable rows, and the zip button", async () => {
    listing = {
      files: [file("out/game.html"), file("out/pic.png"), file("out/doc.pdf")],
      truncated: false,
    };
    const view = panel("en");
    await waitFor(() => expect(view.getByText("game.html")).toBeTruthy());
    expect(view.getAllByRole("button", { name: "Preview" }).length).toBe(2);
    expect(view.getAllByRole("button", { name: "Download" }).length).toBe(3);
    expect(
      view.getByRole("button", { name: "Download all (zip)" }),
    ).toBeTruthy();
  });

  test("in Italian: Anteprima and Scarica tutto (zip)", async () => {
    listing = { files: [file("out/game.html")], truncated: false };
    const view = panel("it");
    await waitFor(() => expect(view.getByText("game.html")).toBeTruthy());
    expect(view.getByRole("button", { name: "Anteprima" })).toBeTruthy();
    expect(
      view.getByRole("button", { name: "Scarica tutto (zip)" }),
    ).toBeTruthy();
  });

  test("no zip button when there is nothing to zip", async () => {
    listing = { files: [], truncated: false };
    const view = panel("en");
    await waitFor(() => expect(view.getByRole("status")).toBeTruthy());
    expect(
      view.queryByRole("button", { name: "Download all (zip)" }),
    ).toBeNull();
  });

  test("a path outside out/ gets no Preview", async () => {
    listing = { files: [file("notes/x.html")], truncated: false };
    const view = panel("en");
    await waitFor(() => expect(view.getByText("x.html")).toBeTruthy());
    expect(view.queryByRole("button", { name: "Preview" })).toBeNull();
  });
});

describe("a page is drawn only in the closed box", () => {
  async function open(html: string) {
    listing = { files: [file("out/game.html")], truncated: false };
    bytesFor = { "out/game.html": html };
    const view = panel("en");
    await waitFor(() => expect(view.getByText("game.html")).toBeTruthy());
    fireEvent.click(view.getByRole("button", { name: "Preview" }));
    const frame = await waitFor(() => {
      const found = view.container.querySelector("iframe");
      expect(found).toBeTruthy();
      return found as HTMLIFrameElement;
    });
    return { view, frame };
  }

  test("the frame has sandbox allow-scripts and nothing else, and the policy attribute", async () => {
    const { frame } = await open(GAME);
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
    expect(PREVIEW_SANDBOX).toBe("allow-scripts");
    for (const never of [
      "allow-same-origin",
      "allow-top-navigation",
      "allow-top-navigation-by-user-activation",
      "allow-popups",
      "allow-popups-to-escape-sandbox",
      "allow-forms",
      "allow-modals",
      "allow-downloads",
    ]) {
      expect(frame.getAttribute("sandbox")).not.toContain(never);
    }
    expect(frame.getAttribute("csp")).toBe(PREVIEW_CSP);
    expect(frame.getAttribute("src")).toBeNull();
    expect(frame.getAttribute("referrerpolicy")).toBe("no-referrer");
  });

  test("the policy forbids the network, exactly", () => {
    expect(PREVIEW_CSP).toBe(
      "default-src 'none'; script-src 'unsafe-inline' blob: data:; style-src 'unsafe-inline' data: blob:; img-src data: blob:; media-src data: blob:; font-src data: blob:; connect-src 'none'; form-action 'none'; frame-src 'none'",
    );
  });

  test("the bytes came from the download route, and the page is the srcdoc with the policy first", async () => {
    const { frame } = await open(GAME);
    expect(asked).toContain(
      "/api/computers/gamedev/files/download?path=out%2Fgame.html",
    );
    const doc = frame.getAttribute("srcdoc") as string;
    expect(
      doc.startsWith(
        '<!doctype html><meta http-equiv="Content-Security-Policy"',
      ),
    ).toBe(true);
    expect(doc.indexOf("Content-Security-Policy")).toBeLessThan(
      doc.indexOf("<script"),
    );
    expect(doc).toContain(`content="${PREVIEW_CSP}"`);
    expect(doc).toContain('<canvas id="c">');
  });

  test("the policy comes first even when the page has its own doctype, head, or policy", () => {
    const own =
      '<meta http-equiv="Content-Security-Policy" content="default-src *"><script>1</script>';
    const doc = previewDocument(`  <!DOCTYPE html>${own}`);
    expect(doc.indexOf(PREVIEW_CSP)).toBeLessThan(doc.indexOf("default-src *"));
    expect(doc.match(/<!doctype/gi)?.length).toBe(1);
    expect(
      previewDocument("<p>no doctype</p>").startsWith("<!doctype html><meta"),
    ).toBe(true);
  });

  test("a page that uses other files says to download the zip", async () => {
    const { view } = await open('<script src="game.js"></script><p>x</p>');
    expect(
      view.getByText("This page uses other files: download the zip."),
    ).toBeTruthy();
  });

  test("a self-contained page does not say it", async () => {
    const { view } = await open(GAME);
    expect(view.queryByText(/uses other files/)).toBeNull();
  });

  test("Close takes the frame away", async () => {
    const { view } = await open(GAME);
    fireEvent.click(view.getByRole("button", { name: "Close preview" }));
    expect(view.container.querySelector("iframe")).toBeNull();
  });

  test("no frame exists until Preview is pressed, and nothing is fetched for it", async () => {
    listing = { files: [file("out/game.html")], truncated: false };
    const view = panel("en");
    await waitFor(() => expect(view.getByText("game.html")).toBeTruthy());
    expect(view.container.querySelector("iframe")).toBeNull();
    expect(asked.filter((url) => url.includes("download"))).toEqual([]);
  });
});

describe("what a page points at", () => {
  test.each([
    ['<script src="a.js"></script>', true],
    ["<img src='img/a.png'>", true],
    ['<link rel="stylesheet" href="style.css">', true],
    ['<script src="https://cdn.example/x.js"></script>', false],
    ['<img src="data:image/png;base64,AAA">', false],
    ['<img src="blob:x">', false],
    ['<a href="other.html">x</a>', false],
    ["<script>var a = 1</script>", false],
    ['<script src="//cdn.example/x.js"></script>', false],
  ])("%s -> %s", (html, other) => {
    expect(usesOtherFiles(html)).toBe(other);
  });
});

describe("images, media and text", () => {
  async function open(path: string, body: BodyInit, bytes = 20) {
    listing = { files: [file(path, bytes)], truncated: false };
    bytesFor = { [path]: body };
    const view = panel("en");
    await waitFor(() =>
      expect(view.getByText(path.split("/").pop() as string)).toBeTruthy(),
    );
    fireEvent.click(view.getByRole("button", { name: "Preview" }));
    return view;
  }

  test("an image is an img with a blob URL of the image type, no frame", async () => {
    const view = await open("out/pic.png", new Uint8Array([137, 80, 78, 71]));
    const img = await waitFor(() => {
      const found = view.container.querySelector("img");
      expect(found).toBeTruthy();
      return found as HTMLImageElement;
    });
    expect(img.getAttribute("src")).toStartWith("blob:");
    expect(made.at(-1)?.type).toBe("image/png");
    expect(view.container.querySelector("iframe")).toBeNull();
  });

  test("an SVG is shown as an image, never in a frame, so its scripts never run", async () => {
    const view = await open(
      "out/art.svg",
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
    );
    await waitFor(() =>
      expect(view.container.querySelector("img")).toBeTruthy(),
    );
    expect(made.at(-1)?.type).toBe("image/svg+xml");
    expect(view.container.querySelector("iframe")).toBeNull();
    expect(view.container.querySelector("svg script")).toBeNull();
    expect(view.container.querySelector("object, embed")).toBeNull();
  });

  test("video and audio get the browser's own player", async () => {
    const video = await open("out/clip.mp4", new Uint8Array([0, 0, 0, 24]));
    await waitFor(() =>
      expect(video.container.querySelector("video")).toBeTruthy(),
    );
    expect(made.at(-1)?.type).toBe("video/mp4");
    cleanup();
    const audio = await open("out/song.mp3", new Uint8Array([73, 68, 51]));
    await waitFor(() =>
      expect(audio.container.querySelector("audio")).toBeTruthy(),
    );
  });

  test.each([
    [
      "out/notes.md",
      "# Hi <img src=x onerror=alert(1)> <script>alert(2)</script>",
    ],
    ["out/data.json", '{"a":"<b>bold</b>"}'],
    ["out/table.csv", "a,b\n<i>1</i>,2"],
    ["out/readme.txt", "<h1>not a heading</h1>"],
  ])("%s is shown as text and never rendered as HTML", async (path, body) => {
    const view = await open(path, body);
    const pre = await waitFor(() => {
      const found = view.container.querySelector("pre");
      expect(found).toBeTruthy();
      return found as HTMLPreElement;
    });
    expect(pre.textContent).toBe(body);
    expect(pre.children.length).toBe(0);
    expect(view.container.querySelector("iframe")).toBeNull();
    expect(
      view.container.querySelector("[data-testid=file-preview] img"),
    ).toBeNull();
    expect(
      view.container.querySelector("[data-testid=file-preview] script"),
    ).toBeNull();
  });
});

describe("the size cap", () => {
  test("a file listed above the cap is not fetched, and the person is told to download it", async () => {
    listing = {
      files: [file("out/big.html", PREVIEW_MAX_BYTES + 1)],
      truncated: false,
    };
    bytesFor = { "out/big.html": GAME };
    const view = panel("en");
    await waitFor(() => expect(view.getByText("big.html")).toBeTruthy());
    fireEvent.click(view.getByRole("button", { name: "Preview" }));
    await waitFor(() =>
      expect(view.getByText("Too big to preview, download it.")).toBeTruthy(),
    );
    expect(asked.filter((url) => url.includes("download"))).toEqual([]);
    expect(view.container.querySelector("iframe")).toBeNull();
  });

  test("the bytes that came are checked too, whatever the list said", async () => {
    listing = { files: [file("out/lie.png", 10)], truncated: false };
    bytesFor = { "out/lie.png": new Uint8Array(PREVIEW_MAX_BYTES + 1) };
    const view = panel("en");
    await waitFor(() => expect(view.getByText("lie.png")).toBeTruthy());
    fireEvent.click(view.getByRole("button", { name: "Preview" }));
    await waitFor(() =>
      expect(view.getByText("Too big to preview, download it.")).toBeTruthy(),
    );
    expect(view.container.querySelector("img")).toBeNull();
  });

  test("a refusal from the server is said in its own words", async () => {
    listing = { files: [file("out/gone.html")], truncated: false };
    bytesFor = {};
    const view = panel("en");
    await waitFor(() => expect(view.getByText("gone.html")).toBeTruthy());
    fireEvent.click(view.getByRole("button", { name: "Preview" }));
    await waitFor(() =>
      expect(view.getByRole("alert").textContent).toBe("gone"),
    );
    expect(view.container.querySelector("iframe")).toBeNull();
  });
});

describe("the zip button", () => {
  test("asks the zip route for out/ and saves the answer as out.zip, never opening it", async () => {
    listing = { files: [file("out/a.txt")], truncated: false };
    const view = panel("en");
    await waitFor(() => expect(view.getByText("a.txt")).toBeTruthy());
    fireEvent.click(view.getByRole("button", { name: "Download all (zip)" }));
    await waitFor(() => expect(saved.length).toBe(1));
    expect(asked).toContain("/api/computers/gamedev/files/finished/zip");
    expect(saved[0]?.download).toBe("out.zip");
    expect(made.at(-1)?.type).toBe("application/octet-stream");
  });
});

describe("the file card", () => {
  function card(path: string, name: string) {
    return render(
      <CardLanguageProvider language={null}>
        <MemberFileCard file={{ botId: "gamedev", path, name, bytes: 20 }} />
      </CardLanguageProvider>,
    );
  }

  test("offers Preview next to Download for a page, and not for a pdf", () => {
    const html = card("out/labirinto.html", "labirinto.html");
    expect(html.getByRole("button", { name: "Preview" })).toBeTruthy();
    expect(html.getByRole("button", { name: "Download" })).toBeTruthy();
    cleanup();
    const pdf = card("out/a.pdf", "a.pdf");
    expect(pdf.queryByRole("button", { name: "Preview" })).toBeNull();
  });

  test("Preview on the card opens the same closed box", async () => {
    bytesFor = { "out/labirinto.html": GAME };
    const view = card("out/labirinto.html", "labirinto.html");
    fireEvent.click(view.getByRole("button", { name: "Preview" }));
    const frame = await waitFor(() => {
      const found = view.container.querySelector("iframe");
      expect(found).toBeTruthy();
      return found as HTMLIFrameElement;
    });
    expect(frame.getAttribute("sandbox")).toBe("allow-scripts");
  });
});

describe("what the policy does not cover is taken out of the markup", () => {
  test("a meta refresh and the prefetch hints are stripped; the policy is still first", () => {
    const doc = previewDocument(
      '<meta http-equiv="refresh" content="0;url=https://x.example"><link rel="dns-prefetch" href="//x.example"><link rel="preconnect" href="https://x.example"><link rel="stylesheet" href="s.css"><p>keep</p>',
    );
    expect(doc).not.toContain("refresh");
    expect(doc).not.toContain("dns-prefetch");
    expect(doc).not.toContain("preconnect");
    expect(doc).toContain('rel="stylesheet"');
    expect(doc).toContain("<p>keep</p>");
    expect(
      doc.startsWith(
        '<!doctype html><meta http-equiv="Content-Security-Policy"',
      ),
    ).toBe(true);
  });
});
