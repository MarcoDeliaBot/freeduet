import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { OUTSIDE_TOOL_NAMES } from "@openbot/shared/outside-tools";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OutsideToolsPanel } from "@/components/agents/outside-tools-panel";
import { settleReactWork } from "./settle-react-work";

/** D482: the checkboxes of an outside agent's built-in tools, and what each press sends. */
beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
const originalFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = originalFetch;
});
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

function draw(tools: string[] | null) {
  const sent: { url: string; method?: string; body: unknown }[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    sent.push({
      url: String(url),
      method: init?.method,
      body: JSON.parse(String(init?.body)),
    });
    return new Response(null, { status: 204 });
  }) as never;
  const view = render(
    <QueryClientProvider client={new QueryClient()}>
      <OutsideToolsPanel agentId="outside" tools={tools} />
    </QueryClientProvider>,
  );
  return { view, sent };
}

test("no list draws every box ticked, and unticking one sends the others", async () => {
  const { view, sent } = draw(null);
  const boxes = view.getAllByRole("checkbox");
  expect(boxes).toHaveLength(7);
  for (const box of boxes)
    expect(box.getAttribute("aria-checked")).toBe("true");
  expect(view.getByText(/can only take built-in tools away/)).toBeDefined();

  await userEvent.click(
    view.getByRole("checkbox", { name: "Change what is remembered about you" }),
  );
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]?.method).toBe("PUT");
  expect(sent[0]?.url).toContain("/api/agents/outside/callback-tools");
  const tools = (sent[0] as { body: { tools: string[] } }).body.tools;
  expect(tools).toContain("recall_personal_memory");
  expect(tools).not.toContain("forget_personal_memory");
});

test("ticking the last box removes the list", async () => {
  const { view, sent } = draw(
    OUTSIDE_TOOL_NAMES.filter((name) => name !== "ask_person"),
  );
  const box = view.getByRole("checkbox", { name: "Ask you a question" });
  expect(box.getAttribute("aria-checked")).toBe("false");
  await userEvent.click(box);
  await waitFor(() => expect(sent).toHaveLength(1));
  expect(sent[0]?.body).toEqual({ tools: null });
});
