import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  expect,
  test,
} from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RoutineAutonomyControl } from "@/freeduet/routine-autonomy-control";
import { settleReactWork } from "./settle-react-work";

/**
 * D408: "Act without asking" on one routine. Off by default; turning it on shows the warning and sends
 * nothing until a tool is picked and the person ticks the confirmation; turning it off is immediate.
 */

beforeAll(() => GlobalRegistrator.register());
afterEach(cleanup);
afterAll(async () => {
  await settleReactWork();
  GlobalRegistrator.unregister();
});

const originalFetch = global.fetch;
const sent: { path: string; method: string; body: unknown }[] = [];
let entries: Record<string, { since: string; tools: string[]; limit: number }>;

beforeEach(() => {
  sent.length = 0;
  entries = {};
  global.fetch = Object.assign(
    async (path: Parameters<typeof fetch>[0], init?: RequestInit) => {
      const url = String(path);
      if (init?.method && init.method !== "GET") {
        const body = init.body ? JSON.parse(String(init.body)) : undefined;
        sent.push({ path: url, method: init.method, body });
        const key = url.endsWith("/r1") ? "routine:r1" : "x";
        if (body?.enabled)
          entries[key] = { since: "now", tools: body.tools, limit: body.limit };
        else delete entries[key];
        return Response.json({ entries });
      }
      if (url === "/api/approvals/routine-autonomy")
        return Response.json({ entries });
      if (url === "/api/approvals/routine-autonomy/tools/jules")
        return Response.json({
          tools: [
            {
              ref: "mcp/crm/update_contact",
              name: "update_contact",
              description: "",
            },
          ],
        });
      return new Response(null, { status: 404 });
    },
    { preconnect: originalFetch.preconnect },
  );
});
afterEach(() => {
  global.fetch = originalFetch;
});

function draw() {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <RoutineAutonomyControl
        botId="jules"
        id="r1"
        kind="routine"
        name="Every day at 9"
      />
    </QueryClientProvider>,
  );
}

test("it is off by default, and turning it on sends nothing until a tool is picked and the box is ticked", async () => {
  const view = draw();
  const user = userEvent.setup({ document });
  const toggle = await view.findByRole("switch", {
    name: "Act without asking, for Every day at 9",
  });
  expect(toggle.getAttribute("aria-checked")).toBe("false");
  await user.click(toggle);
  expect(await view.findByText(/Nobody watches a routine\./)).toBeTruthy();
  expect(sent).toEqual([]);
  const save = view.getByRole("button", { name: "Save" }) as HTMLButtonElement;
  expect(save.disabled).toBe(true);
  await user.click(
    await view.findByRole("checkbox", { name: /update_contact/ }),
  );
  expect(save.disabled).toBe(true);
  await user.click(view.getByRole("checkbox", { name: /I understand/ }));
  expect(save.disabled).toBe(false);
  await user.click(save);
  await view.findByText(/Tools: 1/);
  expect(sent).toEqual([
    {
      path: "/api/approvals/routine-autonomy/routine/r1",
      method: "PUT",
      body: {
        enabled: true,
        tools: ["mcp/crm/update_contact"],
        limit: 10,
        confirm: true,
      },
    },
  ]);
});

test("turning it off is immediate", async () => {
  entries["routine:r1"] = {
    since: "now",
    tools: ["mcp/crm/update_contact"],
    limit: 5,
  };
  const view = draw();
  const user = userEvent.setup({ document });
  const toggle = await view.findByRole("switch");
  expect(toggle.getAttribute("aria-checked")).toBe("true");
  await user.click(toggle);
  await view.findByText(/Off: every write/);
  expect(sent.at(-1)?.body).toEqual({ enabled: false });
});
