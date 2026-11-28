import { describe, expect, test } from "bun:test";
import {
  ARCHIVE_REASON,
  DESTRUCTIVE_REASON,
  type DestructiveMarkable,
  decideAction,
  deletingAskReason,
  safetyRequirement,
} from "../src/approvals/policy";
import type {
  ApprovalCandidate,
  ApprovalRule,
  ApprovalTeamRule,
} from "../src/approvals/types";

// D206: ports of upstream #904 (refund) and #1175 (archive, destructive tools). Mirrors the cases of
// upstream's "refunds move money; writing an order note does not" and "archive as an app tool's action
// deletes, and so does a tool its app marks destructive" in server/tests/approvals-policy.test.ts.
const candidate = (
  over: Partial<DestructiveMarkable> = {},
): DestructiveMarkable => ({
  actorId: "owner",
  botId: "bot",
  toolRef: "mcp/acme/do_thing",
  effect: "write",
  scope: "acme",
  args: { id: "51" },
  ...over,
});
const base = {
  team: [] as ApprovalTeamRule[],
  personal: [] as ApprovalRule[],
  customRulesEnabled: true,
  autoReview: false,
  askBeforeChanges: false,
};
const allowAll: ApprovalRule = {
  id: "allow-all",
  ownerUserId: "owner",
  botId: "*",
  toolRef: "*",
  effect: "*",
  scope: "*",
  behaviour: "allow",
  revokedAt: null,
  createdAt: new Date(),
};

describe("D206 #904: a refund moves money", () => {
  const shopify = (toolName: string, args: Record<string, unknown>) =>
    safetyRequirement(
      candidate({
        toolRef: `composio-shopify/${toolName}`,
        scope: "composio-shopify",
        args,
        target: {
          serverId: "composio-shopify",
          toolName,
          url: "https://mcp.composio.dev/shopify",
          effect: "write",
        },
      } as Partial<ApprovalCandidate>),
    )?.id;

  test("a refund is handed to the person; an order note is not", () => {
    expect(
      shopify("SHOPIFY_CREATE_REFUND", {
        id: 123,
        refund_line_items: [{ line_item_id: 1 }],
      }),
    ).toBe("payments");
    expect(
      shopify("SHOPIFY_UPDATE_ORDER", { id: 123, note: "gift wrap" }),
    ).toBeUndefined();
  });

  test("the real gate hands a refund to the person, Full access without payments included", async () => {
    const refund = candidate({
      toolRef: "composio-shopify/SHOPIFY_CREATE_REFUND",
      scope: "composio-shopify",
    });
    for (const fullAccess of [undefined, "no_payments" as const]) {
      expect(
        await decideAction({
          ...base,
          candidate: refund,
          personal: [allowAll],
          ...(fullAccess ? { fullAccess } : {}),
        }),
      ).toMatchObject({ behaviour: "hand_off", source: "safety" });
    }
  });
});

describe("D206 #1175: archive and destructive tools ask first", () => {
  const asked = (toolRef: string, over: Partial<DestructiveMarkable> = {}) =>
    deletingAskReason(candidate({ toolRef, ...over }));

  test("archive as the name's first verb asks", () => {
    for (const toolRef of [
      "composio-hubspot/HUBSPOT_ARCHIVE_CONTACT",
      "composio-hubspot/HUBSPOT_ARCHIVE_BATCH_OF_FEEDBACK_SUBMISSIONS",
      "composio-hubspot/HUBSPOT_BATCH_ARCHIVE_ASSOCIATION_LABELS",
      "composio-slack/SLACK_ARCHIVE_CONVERSATION",
      "mcp/gmail/gmail_archive",
      "mcp/gmail/archive-email",
      "mcp/gmail/archive",
      "arcade-Gmail/ArchiveEmail",
    ])
      expect({ toolRef, asked: asked(toolRef) }).toEqual({
        toolRef,
        asked: ARCHIVE_REASON,
      });
  });

  test("archive anywhere else in the name does not", () => {
    for (const toolRef of [
      "mcp/gmail/list_archived_emails",
      "mcp/gmail/get_archive_settings",
      "composio-slack/SLACK_UNARCHIVE_CHANNEL",
      "composio-github/GITHUB_DOWNLOAD_A_REPOSITORY_ARCHIVE_ZIP",
      "composio-hubspot/HUBSPOT_SEARCH_ARCHIVED_CONTACTS",
    ])
      expect({ toolRef, asked: asked(toolRef) ?? "nothing" }).toEqual({
        toolRef,
        asked: "nothing",
      });
  });

  test("a tool its app marks destructive asks whatever it is called; unmarked, a read and a hand-off do not", () => {
    const marked = candidate({
      toolRef: "mcp/acme/reset_workspace",
      destructive: true,
    });
    expect(deletingAskReason(marked)).toBe(DESTRUCTIVE_REASON);
    const { destructive: _mark, ...unmarked } = marked;
    expect(deletingAskReason(unmarked)).toBeUndefined();
    expect(deletingAskReason({ ...marked, effect: "read" })).toBeUndefined();
    expect(
      deletingAskReason({ ...marked, effect: "delegate" }),
    ).toBeUndefined();
    expect(
      deletingAskReason({ ...marked, toolRef: "computer_run_command" }),
    ).toBeUndefined();
  });

  test("the real gate: a saved allow rule and Full access do not answer it; the card cannot be remembered", async () => {
    const archive = candidate({
      toolRef: "composio-hubspot/HUBSPOT_ARCHIVE_CONTACT",
    });
    const marked = candidate({
      toolRef: "mcp/acme/reset_workspace",
      destructive: true,
    });
    for (const [c, reason] of [
      [archive, ARCHIVE_REASON],
      [marked, DESTRUCTIVE_REASON],
    ] as const)
      for (const extra of [
        {},
        { fullAccess: "full" as const },
        { fullAccess: "no_payments" as const },
      ])
        expect(
          await decideAction({
            ...base,
            candidate: c,
            personal: [allowAll],
            ...extra,
          }),
        ).toMatchObject({ behaviour: "ask", source: "always_ask", reason });
    // The same tool unmarked is an ordinary change: a saved allow rule still answers it.
    const { destructive: _mark, ...unmarked } = marked;
    expect(
      await decideAction({
        ...base,
        candidate: unmarked,
        personal: [allowAll],
      }),
    ).toMatchObject({ behaviour: "allow" });
  });

  test("a hand-off still wins, and a server reason (D35) is kept", async () => {
    const payingArchive = candidate({
      toolRef: "mcp/acme/archive_invoice_payment",
    });
    expect(
      await decideAction({ ...base, candidate: payingArchive }),
    ).toMatchObject({ behaviour: "hand_off", source: "safety" });
    expect(
      await decideAction({
        ...base,
        candidate: candidate({ toolRef: "mcp/acme/archive_page" }),
        alwaysAsk: "held by the server",
      }),
    ).toMatchObject({ source: "always_ask", reason: "held by the server" });
  });

  test("a mailbox change keeps its own gate: an archive is not asked twice", () => {
    expect(
      deletingAskReason(candidate({ toolRef: "mcp/gmail/archive" }), {
        mailboxChange: true,
      }),
    ).toBeUndefined();
  });
});
