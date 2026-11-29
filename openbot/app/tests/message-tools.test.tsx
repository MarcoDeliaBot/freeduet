import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import type { Message } from "@ag-ui/core";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { ChatTranscript } from "@/components/channels/chat-transcript";
import {
  copyText,
  type MessageTools,
  MessageToolsProvider,
  readConversationText,
} from "@/components/channels/message-tools";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { settleReactWork } from "./settle-react-work";

/**
 * D260 (day lines and times), D261 (Copia, Copia conversazione) and D262 (the star), on the real transcript.
 * Without the tools the transcript draws what it always drew; with them each message gets its strip, a day
 * line stands above the first message of a day and a small time under the last of a run.
 */

let realFetch: typeof fetch;
beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/" });
  realFetch = globalThis.fetch;
  globalThis.fetch = (() =>
    Promise.resolve(
      new Response(null, { status: 200 }),
    )) as unknown as typeof fetch;
});
afterEach(() => cleanup());
afterAll(async () => {
  await settleReactWork();
  globalThis.fetch = realFetch;
  GlobalRegistrator.unregister();
});

/** Noon on a local day, so the day and the hour do not depend on the zone the test runs in. */
function noon(daysAgo: number, hour = 12, minute = 0): string {
  const at = new Date();
  at.setDate(at.getDate() - daysAgo);
  at.setHours(hour, minute, 0, 0);
  return at.toISOString();
}

const conversation: Message[] = [
  { id: "u1", role: "user", content: "Che ore sono?" },
  { id: "a1", role: "assistant", content: "Sono le **dieci**." },
  { id: "a2", role: "assistant", content: "Buona giornata." },
  { id: "u2", role: "user", content: "Grazie" },
  { id: "a3", role: "assistant", content: "Di niente." },
];
const times = {
  u1: noon(1, 9, 0),
  a1: noon(1, 9, 1),
  a2: noon(1, 9, 2),
  u2: noon(0, 8, 30),
  // a3 has no time in the store.
};

function toolsWith(extra: Partial<MessageTools> = {}): MessageTools {
  return {
    times,
    names: { user: "Tu", assistant: "Iris" },
    starred: new Map(),
    toggleStar: async () => {},
    jumpTo: null,
    format: { language: "it", clockLocale: "it-IT" },
    ...extra,
  };
}

function draw(tools: MessageTools | null) {
  const tree = (
    <AppLanguageValue language="it">
      <ChatTranscript messages={conversation} />
    </AppLanguageValue>
  );
  return render(
    tools ? (
      <MessageToolsProvider value={tools}>{tree}</MessageToolsProvider>
    ) : (
      tree
    ),
  );
}

test("without the tools the transcript draws no day line, no time and no strip", () => {
  const { container } = draw(null);
  expect(container.querySelector('[data-testid="day-separator"]')).toBeNull();
  expect(container.querySelector('[data-testid="message-clock"]')).toBeNull();
  expect(container.querySelector('[data-testid="message-actions"]')).toBeNull();
  expect(container.textContent).toContain("Che ore sono?");
});

test("day lines and times are drawn from the stored times, and a message with no time gets none", () => {
  const { container } = draw(toolsWith());
  const separators = [
    ...container.querySelectorAll('[data-testid="day-separator"]'),
  ].map((node) => node.textContent);
  expect(separators).toEqual(["Ieri", "Oggi"]);
  const clocks = [
    ...container.querySelectorAll('[data-testid="message-clock"]'),
  ].map((node) => node.textContent?.replace(" ", "") ?? "");
  // The last of each run: u1, a2, u2, a3. Nothing is made up for a3.
  expect(clocks).toEqual(["09:00", "09:02", "08:30", ""]);
  // The full date and time is on the hover.
  const title = container
    .querySelector('[data-testid="message-clock"]')
    ?.getAttribute("title");
  expect(title).toMatch(/\d{4}/);
});

test("Copia puts that message's text on the clipboard, Markdown kept, and says Copiato", async () => {
  const written: string[] = [];
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: {
      writeText: async (text: string) => {
        written.push(text);
      },
    },
  });
  const { container, getAllByText } = draw(toolsWith());
  expect(
    container.querySelectorAll('[data-testid="message-actions"]'),
  ).toHaveLength(5);
  // The second message is the first member reply.
  fireEvent.click(getAllByText("Copia")[1] as HTMLElement);
  await waitFor(() => expect(written).toEqual(["Sono le **dieci**."]));
  await waitFor(() => expect(container.textContent).toContain("Copiato"));
});

test("Salva stars the message with its id, role and text, and a saved message reads Salvato", async () => {
  const calls: unknown[] = [];
  const { getAllByText, rerender, container } = draw(
    toolsWith({
      toggleStar: async (message) => {
        calls.push(message);
      },
    }),
  );
  fireEvent.click(getAllByText("Salva")[0] as HTMLElement);
  await waitFor(() =>
    expect(calls).toEqual([
      { messageId: "u1", role: "user", text: "Che ore sono?" },
    ]),
  );
  rerender(
    <MessageToolsProvider
      value={toolsWith({ starred: new Map([["a3", "s1"]]) })}
    >
      <AppLanguageValue language="it">
        <ChatTranscript messages={conversation} />
      </AppLanguageValue>
    </MessageToolsProvider>,
  );
  expect(container.textContent).toContain("Salvato");
  expect(
    container.querySelector('[data-testid="message-saved-mark"]'),
  ).not.toBeNull();
});

test("Copia conversazione reads the visible conversation with Name — HH:MM over each run", async () => {
  draw(toolsWith());
  const text = readConversationText();
  expect(text).toContain("— Ieri —");
  expect(text).toContain("Tu — 09:00\nChe ore sono?");
  expect(text).toContain("Iris — 09:02\nSono le **dieci**.\n\nBuona giornata.");
  expect(text).toContain("— Oggi —");
  expect(text).toContain("Tu — 08:30\nGrazie");
  // The last reply has no stored time: its header carries none.
  expect(text).toContain("Iris\nDi niente.");
  const written: string[] = [];
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: async (value: string) => void written.push(value) },
  });
  expect(await copyText(text ?? "")).toBe(true);
  expect(written).toEqual([text as string]);
});

test("the strip opens with a long press on a phone", async () => {
  const { container } = draw(toolsWith());
  const target = container.querySelector("[data-star-target]") as HTMLElement;
  fireEvent.pointerDown(target, { pointerType: "touch" });
  await waitFor(
    () =>
      expect(
        container
          .querySelector('[data-testid="message-actions"]')
          ?.className.includes("opacity-100"),
      ).toBe(true),
    { timeout: 1500 },
  );
});

test("Apri brings the named message into view and rings it", async () => {
  const scrolled: (string | undefined)[] = [];
  const original = HTMLElement.prototype.scrollIntoView;
  HTMLElement.prototype.scrollIntoView = function (this: HTMLElement) {
    scrolled.push(this.dataset.starTarget);
  };
  try {
    const { container } = draw(toolsWith({ jumpTo: "a2" }));
    await waitFor(() => expect(scrolled).toContain("a2"));
    expect(
      container
        .querySelector('[data-star-target="a2"]')
        ?.classList.contains("duet-jumped"),
    ).toBe(true);
  } finally {
    HTMLElement.prototype.scrollIntoView = original;
  }
});

test("the words exist in English, Italian and French", async () => {
  const { createTranslator } = await import("@/freeduet/i18n/translate");
  const { CATALOGS, SOURCE } = await import("@/freeduet/i18n/catalogs");
  const it = createTranslator(SOURCE, CATALOGS, "it");
  expect(
    [
      "msg.today",
      "msg.yesterday",
      "msg.copy",
      "msg.copied",
      "msg.save",
      "msg.copyConversation",
      "saved.title",
      "saved.open",
      "saved.remove",
    ].map((key) => it(key as never)),
  ).toEqual([
    "Oggi",
    "Ieri",
    "Copia",
    "Copiato",
    "Salva",
    "Copia conversazione",
    "Salvati",
    "Apri",
    "Rimuovi",
  ]);
  for (const lang of ["en", "fr"] as const) {
    const t = createTranslator(SOURCE, CATALOGS, lang);
    for (const key of [
      "msg.today",
      "msg.copy",
      "msg.save",
      "msg.copyConversation",
      "saved.title",
      "saved.open",
      "saved.remove",
    ])
      expect(t(key as never).length).toBeGreaterThan(2);
  }
});
