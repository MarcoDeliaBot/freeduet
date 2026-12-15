import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import type { Message } from "@ag-ui/core";
import { CopilotKitProvider } from "@copilotkit/react-core/v2";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { frameFiring } from "@openbot/shared/routine-firing";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import { ChatTranscript } from "@/components/channels/chat-transcript";
import {
  type MessageTools,
  MessageToolsProvider,
} from "@/components/channels/message-tools";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { attachmentUrl } from "@/lib/channels/attachments";
import { settleReactWork } from "./settle-react-work";

/**
 * The day line ("Oggi", "Ieri") stands above the FIRST ROW of its day, whatever kind that row is: a picture
 * the person attached, a tool card, an activity. A card of yesterday's turn stays above the line.
 *
 * Read off the DOM: each row is `data-message-id`, and the line is `data-testid="day-separator"`. A line drawn
 * at the top of a row sits inside that row.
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

/** A time on a local day, so the day does not depend on the zone the test runs in. */
function at(daysAgo: number, hour: number, minute = 0): string {
  const when = new Date();
  when.setDate(when.getDate() - daysAgo);
  when.setHours(hour, minute, 0, 0);
  return when.toISOString();
}

function tools(times: Record<string, string>): MessageTools {
  return {
    times,
    names: { user: "Tu", assistant: "Iris" },
    starred: new Map(),
    toggleStar: async () => {},
    jumpTo: null,
    format: { language: "it", clockLocale: "it-IT" },
  };
}

function draw(messages: Message[], times: Record<string, string>) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <CopilotKitProvider>
        <MessageToolsProvider value={tools(times)}>
          <AppLanguageValue language="it">
            <ChatTranscript messages={messages} />
          </AppLanguageValue>
        </MessageToolsProvider>
      </CopilotKitProvider>
    </QueryClientProvider>,
  );
}

/** A tool call the member made, and its result: one card. */
function toolCard(messageId: string, callId: string): Message[] {
  return [
    {
      id: messageId,
      role: "assistant",
      content: "",
      toolCalls: [
        {
          id: callId,
          type: "function",
          function: { name: "web_search", arguments: "{}" },
        },
      ],
    },
    { id: `${callId}-result`, role: "tool", toolCallId: callId, content: "ok" },
  ];
}

function rowOf(container: HTMLElement, id: string): HTMLElement {
  const row = container.querySelector(`[data-message-id="${id}"]`);
  if (!(row instanceof HTMLElement)) throw new Error(`no row ${id}`);
  return row;
}

test("a person's message of today with a picture: the day line comes before the picture row", () => {
  const { container } = draw(
    [
      {
        id: "m1",
        role: "user",
        content: [
          {
            type: "image",
            source: { type: "url", value: attachmentUrl("att-image") },
            metadata: { attachmentId: "att-image", filename: "shot.png" },
          },
          { type: "text", text: "Guarda" },
        ],
      },
    ],
    { m1: at(0, 8, 0) },
  );
  const lines = container.querySelectorAll('[data-testid="day-separator"]');
  expect(lines).toHaveLength(1);
  expect(
    rowOf(container, "m1:attachments").querySelector(
      '[data-testid="day-separator"]',
    ),
  ).not.toBeNull();
  expect(
    rowOf(container, "m1").querySelector('[data-testid="day-separator"]'),
  ).toBeNull();
});

test("a turn of today whose first row is a tool card: the day line comes before the card", () => {
  const { container } = draw(
    [
      { id: "u0", role: "user", content: "Ciao" },
      { id: "a0", role: "assistant", content: "Buongiorno" },
      { id: "f1", role: "user", content: frameFiring("Controlla la posta") },
      ...toolCard("t1", "call-1"),
      { id: "a2", role: "assistant", content: "Ho controllato." },
    ],
    {
      u0: at(1, 9, 0),
      a0: at(1, 9, 1),
      f1: at(0, 8, 0),
      a2: at(0, 8, 5),
    },
  );
  expect(
    rowOf(container, "f1").querySelector('[data-testid="day-separator"]'),
  ).not.toBeNull();
  // Yesterday's line is the first one in the conversation; today's is the one under test.
  const line = rowOf(container, "f1").querySelector(
    '[data-testid="day-separator"]',
  );
  const card = rowOf(container, "call-1");
  // The card follows the line in the document.
  expect(
    (line?.compareDocumentPosition(card) ?? 0) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(card.querySelector('[data-testid="day-separator"]')).toBeNull();
});

test("yesterday's last turn ends with a tool card, today's turn starts with text: the card stays above the line", () => {
  const { container } = draw(
    [
      { id: "u0", role: "user", content: "Ciao" },
      { id: "a0", role: "assistant", content: "Buongiorno" },
      ...toolCard("t1", "call-1"),
      { id: "a2", role: "assistant", content: "Ho controllato." },
    ],
    {
      u0: at(1, 9, 0),
      a0: at(1, 9, 1),
      a2: at(0, 8, 5),
    },
  );
  const line = rowOf(container, "a2").querySelector(
    '[data-testid="day-separator"]',
  );
  expect(line).not.toBeNull();
  const card = rowOf(container, "call-1");
  // The card comes before the line: it is drawn above the line, in yesterday's part of the conversation.
  expect(
    card.compareDocumentPosition(line as Node) &
      Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  expect(card.querySelector('[data-testid="day-separator"]')).toBeNull();
});

test("a conversation of one day only: exactly one line, at the top", () => {
  const { container } = draw(
    [
      { id: "u0", role: "user", content: "Ciao" },
      { id: "a1", role: "assistant", content: "Buongiorno" },
    ],
    { u0: at(0, 9, 0), a1: at(0, 9, 1) },
  );
  const lines = container.querySelectorAll('[data-testid="day-separator"]');
  expect(lines).toHaveLength(1);
  expect(
    rowOf(container, "u0").querySelector('[data-testid="day-separator"]'),
  ).not.toBeNull();
});
