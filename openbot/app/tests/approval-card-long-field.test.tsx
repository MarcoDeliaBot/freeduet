import { afterAll, afterEach, beforeAll, expect, test } from "bun:test";
import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { ApprovalCard } from "@/components/approvals/approval-card";
import type { ApprovalRequest } from "@/lib/approvals";

/** D362: a long argument never pushes the decision buttons off the screen. */

beforeAll(() => GlobalRegistrator.register({ url: "http://localhost/" }));
afterEach(() => cleanup());
afterAll(() => GlobalRegistrator.unregister());

function request(contents: string): ApprovalRequest {
  return {
    id: "approval-1",
    status: "pending",
    decision: null,
    result: null,
    createdAt: new Date().toISOString(),
    decidedAt: null,
    action: {
      botId: "bot-1",
      toolRef: "computer_write_file",
      effect: "write",
      scope: "computer",
      threadId: "t",
      args: { path: "/work/run.sh", contents },
      target: {},
    },
  } as unknown as ApprovalRequest;
}

const SCRIPT = Array.from(
  { length: 300 },
  (_, i) => `echo "line ${i} of a long script"`,
).join("\n");

test("buttons come before the long value, which is bounded and opens in place", () => {
  expect(SCRIPT.length).toBeGreaterThan(8000);
  const view = render(
    <ApprovalCard onDecide={() => {}} request={request(SCRIPT)} />,
  );
  const allow = view.getByRole("button", { name: "Allow once" });
  const region = view.getByRole("region", { name: "Contents" });
  // The buttons come before the long text in the page order.
  expect(
    allow.compareDocumentPosition(region) & Node.DOCUMENT_POSITION_FOLLOWING,
  ).toBeTruthy();
  // The whole text is on the page, in a bounded box.
  expect(region.textContent).toBe(SCRIPT);
  expect(region.getAttribute("data-bounded")).toBe("true");
  fireEvent.click(view.getByRole("button", { name: /Show all/ }));
  expect(region.getAttribute("data-bounded")).toBeNull();
  fireEvent.click(view.getByRole("button", { name: "Show less" }));
  expect(region.getAttribute("data-bounded")).toBe("true");
});

test("a short value is plain text with no region and no toggle", () => {
  const view = render(
    <ApprovalCard onDecide={() => {}} request={request("echo hi")} />,
  );
  expect(view.queryByRole("region", { name: "Contents" })).toBeNull();
  expect(view.queryByRole("button", { name: /Show all/ })).toBeNull();
  expect(view.getByText("echo hi")).toBeTruthy();
});

test("the answers stick to the top of the scroller, and the card does not hold them in", () => {
  const view = render(
    <ApprovalCard onDecide={() => {}} request={request(SCRIPT)} />,
  );
  const allow = view.getByRole("button", { name: "Allow once" });
  const actions = allow.closest("[data-approval-actions]");
  expect(actions?.classList.contains("sticky")).toBe(true);
  const card = view.getByRole("region", {
    name: "Waiting for your approval",
  });
  // `overflow-hidden` would make the card the scroller the answers stick to.
  expect(card.classList.contains("overflow-clip")).toBe(true);
  expect(card.classList.contains("overflow-hidden")).toBe(false);
});
