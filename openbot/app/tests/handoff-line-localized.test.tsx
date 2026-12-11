import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import type { Message } from "@ag-ui/core";
import { CopilotKitProvider } from "@copilotkit/react-core/v2";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import { ConversationView } from "@/components/channels/conversation-view";
import { AppLanguageValue } from "@/freeduet/i18n/provider";
import { HandoffTool } from "@/lib/copilot/handoff-tool";
import { HANDED_OVER } from "@/lib/copilot/markers";
import { settleReactWork } from "./settle-react-work";

/**
 * D330: the opened hand-off line says in the app's language that the work was passed on. The server's own
 * result for the tool is an instruction to the Bot that asked, in English, and is never drawn; a refusal is
 * a sentence for the person and still is.
 */

const originalFetch = globalThis.fetch;
beforeAll(() => {
  GlobalRegistrator.register({ url: "http://localhost/" });
  globalThis.fetch = Object.assign(
    async () => Response.json({ error: "Not found" }, { status: 404 }),
    { preconnect: originalFetch.preconnect },
  );
});
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  globalThis.fetch = originalFetch;
  GlobalRegistrator.unregister();
});

const MODEL_TEXT = `${HANDED_OVER}Sofia. It has not replied yet: its answer arrives later as a separate message in this conversation. End your turn now with one sentence telling the person you asked it and what for, and do not answer on its behalf.`;
const TURNED_AWAY =
  "That handoff was not sent: You have not been given Sofia to hand work to.";

function handedOn(result: string): Message[] {
  return [
    { id: "u1", role: "user", content: "Explain a GPU." },
    {
      id: "a1",
      role: "assistant",
      content: "",
      toolCalls: [
        {
          id: "call-1",
          type: "function",
          function: {
            name: "message_bot",
            arguments: JSON.stringify({ bot: "Sofia", task: "Explain a GPU" }),
          },
        },
      ],
    },
    { id: "t1", role: "tool", toolCallId: "call-1", content: result },
    { id: "a2", role: "assistant", content: "Fatto, ho chiesto a Sofia." },
  ];
}

async function drawn(messages: Message[], language?: "it") {
  const queries = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const chat = (
    <QueryClientProvider client={queries}>
      <CopilotKitProvider>
        <HandoffTool />
        <ConversationView
          busy={false}
          messages={messages}
          onSubmit={() => {}}
        />
      </CopilotKitProvider>
    </QueryClientProvider>
  );
  const view = render(
    language ? (
      <AppLanguageValue language={language}>{chat}</AppLanguageValue>
    ) : (
      chat
    ),
  );
  await view.findByText(/ho chiesto a Sofia/);
  return view;
}

test("an Italian app shows a short Italian line and none of the model's English", async () => {
  const view = await drawn(handedOn(MODEL_TEXT), "it");
  const text = view.container.textContent ?? "";
  expect(text).toContain("Passato al collega");
  expect(text).not.toContain("It has not replied yet");
  expect(text).not.toContain("End your turn");
  expect(text).not.toContain("on its behalf");
});

test("an English app shows the short English line, not the model's instruction", async () => {
  const view = await drawn(handedOn(MODEL_TEXT));
  const text = view.container.textContent ?? "";
  expect(text).toContain("Passed on to a colleague");
  expect(text).not.toContain("End your turn");
});

test("a refusal is still the deployment's sentence to the person", async () => {
  const view = await drawn(handedOn(TURNED_AWAY));
  expect(view.container.textContent).toContain("You have not been given Sofia");
  expect(view.container.textContent).not.toContain("Passed on to a colleague");
});
