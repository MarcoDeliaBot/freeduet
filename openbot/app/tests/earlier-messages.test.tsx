import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import type { Message } from "@ag-ui/core";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { useState } from "react";
import { withEarlierMessages } from "@/components/channels/channel-chat";
import { EarlierMessages } from "@/components/channels/earlier-messages";
import { readThreadMessages } from "@/lib/copilot/thread-messages";
import { settleReactWork } from "./settle-react-work";

/**
 * D401: "Load earlier messages". The pieces ChannelChat wires together, wired the same way in a small harness:
 * the read with `before`, `withEarlierMessages` in front of the transcript, and the button, which goes away
 * when the server says nothing earlier is left.
 */

beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const say = (id: string, content: string) =>
  ({ id, role: "user", content }) as Message;

test("earlier turns go in front, once each, and nothing local is dropped", () => {
  const local = [say("c", "3"), say("d", "4")];
  const merged = withEarlierMessages(local, [
    say("a", "1"),
    say("b", "2"),
    say("c", "3"),
    say("a", "1"),
  ]);
  expect(merged.map((m) => m.id)).toEqual(["a", "b", "c", "d"]);
  expect(withEarlierMessages(local, [say("c", "3")])).toBe(local);
});

test("a partial thread shows the button; a click reads before the oldest turn, prepends, and the button goes at the end", async () => {
  const urls: string[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = Object.assign(
    async (input: Parameters<typeof fetch>[0]) => {
      urls.push(String(input instanceof Request ? input.url : input));
      return Response.json({
        messages: [{ id: "old", role: "user", content: "older" }],
        more: false,
      });
    },
    { preconnect: original.preconnect },
  );
  function Harness() {
    const [messages, setMessages] = useState<Message[]>([say("new", "newer")]);
    const [cursor, setCursor] = useState<string | null>("run-45");
    const [busy, setBusy] = useState(false);
    return (
      <div>
        <ol>
          {messages.map((m) => (
            <li key={m.id}>{m.id}</li>
          ))}
        </ol>
        {cursor ? (
          <EarlierMessages
            busy={busy}
            failed={false}
            onLoad={async () => {
              setBusy(true);
              const stored = await readThreadMessages("t1", "bot", {
                before: cursor,
              });
              setMessages((now) => withEarlierMessages(now, stored.messages));
              setCursor(
                stored.partial && stored.firstRunId ? stored.firstRunId : null,
              );
              setBusy(false);
            }}
          />
        ) : null}
      </div>
    );
  }
  try {
    const view = render(<Harness />);
    fireEvent.click(view.getByRole("button"));
    await waitFor(() => expect(view.queryByRole("button")).toBeNull());
    expect(urls[0]).toContain("&before=run-45");
    expect(
      [...view.container.querySelectorAll("li")].map((li) => li.textContent),
    ).toEqual(["old", "new"]);
  } finally {
    globalThis.fetch = original;
  }
});
