import { afterAll, afterEach, beforeAll, expect, spyOn, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { cleanup, render } from "@testing-library/react";
import {
  SAFE_MESSAGE_VIEW,
  wellFormedMessages,
} from "@/freeduet/safe-chat-view";
import { Markdown, MarkdownBoundary } from "@/freeduet/safe-markdown";

beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
afterAll(() => GlobalRegistrator.unregister());

test.each([
  ["raw HTML", "<div>before \udc00\udc00 after</div>"],
  ["an attribute", '<div title="\udc00\udc00">before after</div>'],
  ["a comment", "before after\n\n<!-- \udc00\udc00 -->"],
])(
  "halves of surrogate pairs in %s do not take the page down",
  (_name, text) => {
    for (const mode of ["static", "streaming"] as const) {
      const view = render(<Markdown mode={mode}>{text}</Markdown>);
      expect(view.container.textContent).toContain("before");
      // Drawn, not the plain-text stand-in of a message that could not be.
      expect(view.container.textContent).not.toContain("<");
      view.unmount();
    }
  },
);

test("so does a reply of the packaged chat", () => {
  const Reply = SAFE_MESSAGE_VIEW.assistantMessage.markdownRenderer;
  const view = render(<Reply content={"<div>before \udc00\udc00</div>"} />);
  expect(view.container.textContent).toContain("before");
  expect(view.container.textContent).not.toContain("<");
});

test("the packaged chat's reasoning is drawn inside the same boundary", () => {
  const Reasoning = SAFE_MESSAGE_VIEW.reasoningMessage;
  const view = render(
    <Reasoning
      message={{ id: "r", role: "reasoning", content: "thinking" }}
      messages={[]}
      isRunning={false}
    />,
  );
  expect(view.container.textContent).toContain("Thought");
});

test("a message that cannot be drawn is shown as its text, and the next one is tried", () => {
  const quiet = spyOn(console, "error").mockImplementation(() => {});
  function Draw({ fails }: { fails: boolean }) {
    if (fails) throw new RangeError("no");
    return <b>drawn</b>;
  }
  const page = (text: string, fails: boolean) => (
    <>
      <MarkdownBoundary text={text}>
        <Draw fails={fails} />
      </MarkdownBoundary>
      <i>rest of the page</i>
    </>
  );
  const view = render(page("**as written**", true));
  expect(view.container.textContent).toBe("**as written**rest of the page");
  view.rerender(page("**as written** and more", false));
  expect(view.container.textContent).toBe("drawnrest of the page");
  quiet.mockRestore();
});

test("the packaged chat is given well formed messages, and the others as they are", () => {
  const whole = { id: "a", content: "a \u{1F600}" };
  const parts = { id: "b", content: [{ type: "text" }] };
  const out = wellFormedMessages<{ id: string; content: unknown }>([
    whole,
    parts,
    { id: "c", content: "x \udc00" },
  ]);
  expect(out[0]).toBe(whole);
  expect(out[1]).toBe(parts);
  expect(out[2]?.content).toBe("x \ufffd");
});

// The renderer is reached through `Markdown` alone, so that no new caller draws text without it.
test("nothing else in the app draws with Streamdown", async () => {
  const source = `${import.meta.dir}/../src`;
  const direct: string[] = [];
  for await (const file of new Bun.Glob("**/*.{ts,tsx}").scan({ cwd: source }))
    if (/from "streamdown"/.test(await Bun.file(`${source}/${file}`).text()))
      direct.push(file);
  expect(direct).toEqual(["freeduet/safe-markdown.tsx"]);
});
