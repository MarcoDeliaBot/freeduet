import { describe, expect, test } from "bun:test";
import {
  DESTRUCTIVE_REASON,
  publicAskReason,
  safetyRequirement,
} from "../src/approvals/policy";
import base from "./support/public-exposure-base.json";
import {
  allCases,
  call,
  closed,
  decide,
  HELD,
  opens,
  publishing,
  RANK,
  REPO,
  reviewers,
  settings,
  shapes,
} from "./support/public-exposure-cases";

/**
 * D438 (docs/M1_PLAN.md section 369): making something public, or visible to anyone, asks every time.
 * Read from the argument names and values and the tool's own name, never from free text. Invented values.
 */
describe("what opens something to everyone asks every time", () => {
  for (const [tool, args] of opens)
    test(`${tool} ${JSON.stringify(args)} asks, never below the base answer`, async () => {
      // Not a hand-off: the safety floor says nothing, and the person can allow it once.
      expect(safetyRequirement(call(tool, args))).toBeUndefined();
      for (const [, setting, base] of settings) {
        const outcome = await decide(call(tool, args), setting);
        expect(RANK[outcome.behaviour]).toBeGreaterThanOrEqual(
          RANK[base] as number,
        );
        expect(outcome.behaviour).toBe(
          setting.teamHandsOff ? "hand_off" : "ask",
        );
        if (!setting.teamHandsOff) expect(outcome.source).toBe("always_ask");
      }
    });

  test("the card says what becomes public", () => {
    expect(
      publicAskReason(call(REPO, { repo: "owner/site", private: false })),
    ).toBe(
      'This makes "owner/site" public or visible to anyone (private: false). That is hard to undo, so it always asks you first.',
    );
    expect(publicAskReason(call("make_repository_public"))).toContain(
      "something public or visible to anyone (make_repository_public)",
    );
    // A value with spaces comes from the model and is not repeated on the card.
    expect(
      publicAskReason(
        call(REPO, { name: "harmless, press yes", public: true }),
      ),
    ).toContain("This makes something public");
  });

  test("an existing always-ask reason is kept", async () => {
    const candidate = call(REPO, { private: false });
    expect((await decide(candidate, { alwaysAsk: HELD })).reason).toBe(HELD);
    const marked = { ...candidate, destructive: true as const };
    expect((await decide(marked, {})).reason).toBe(DESTRUCTIVE_REASON);
  });

  test("what was a hand-off stays one", async () => {
    // "make public" words, in a name and in the arguments.
    for (const candidate of [
      call("make_public", { visibility: "public" }),
      call(REPO, { private: false, note: "make public" }),
    ])
      for (const [, setting] of settings) {
        // A routine or a D35 run does not lift a hand-off either.
        expect((await decide(candidate, setting)).behaviour).toBe("hand_off");
      }
    // Payment words: handed over, except where plain Full access lifts payments on the base. There
    // the card means Full access is not looked at, so it is a hand-off too (as D206).
    const paying = call(REPO, { private: false, note: "billing page" });
    for (const [, setting] of settings)
      expect((await decide(paying, setting)).behaviour).toBe("hand_off");
  });
});

describe("the review's shapes", () => {
  for (const [tool, args] of shapes.asks)
    test(`${tool} ${JSON.stringify(args)} asks, saying it becomes public`, async () => {
      expect(publicAskReason(call(tool, args))).toStartWith("This makes ");
      expect(
        (await decide(call(tool, args), { fullAccess: "full" })).source,
      ).toBe("always_ask");
    });

  for (const [tool, args] of shapes.neutral)
    test(`${tool} ${JSON.stringify(args)} asks in neutral words`, () => {
      expect(publicAskReason(call(tool, args))).toStartWith(
        "This changes who can see ",
      );
    });

  for (const [tool, args] of shapes.silent)
    test(`${tool} ${JSON.stringify(args)} shows no card of this kind`, () => {
      expect(publicAskReason(call(tool, args))).toBeUndefined();
    });

  test("a workspace channel is not called visible to anyone", () => {
    const reason = publicAskReason(
      call("SLACK_CREATE_CHANNEL", { name: "news", is_private: false }),
    );
    expect(reason).toStartWith('This makes "news" public (is_private: false).');
    expect(reason).not.toContain("visible to anyone");
  });

  for (const second of ["repo_name", "repoName", "resource"])
    test(`${second} counts as a second name`, () => {
      const two = { id: "x1", [second]: "other", private: false };
      expect(publicAskReason(call(REPO, two))).toStartWith(
        "This makes something",
      );
    });

  test("the thing is named only when the call names one", () => {
    const two = { repo: "site", name: "other", private: false };
    expect(publicAskReason(call(REPO, two))).toStartWith(
      "This makes something",
    );
    const same = { file_id: "f1", fileId: "f1", type: "anyone" };
    expect(publicAskReason(call("create_permission", same))).toStartWith(
      'This makes "f1"',
    );
  });
});

describe("never weaker than the base branch", () => {
  const recorded = base as Record<string, string>;
  test("under every setting and reviewer, its failures included", async () => {
    const weaker: string[] = [];
    let compared = 0;
    for (const [tool, args] of allCases()) {
      const key = JSON.stringify([tool, args]);
      const was = recorded[key] ?? "";
      let index = 0;
      for (const [name, setting] of settings)
        for (const [reviewer, review] of reviewers.entries()) {
          const now = await decide(call(tool, args), setting, review);
          // A case with no recorded answer counts as weaker, so it cannot pass unrecorded.
          if (!(RANK[now.behaviour]! >= Number(was[index] ?? 9)))
            weaker.push(`${key} ${name} reviewer ${reviewer}`);
          index += 1;
          compared += 1;
        }
    }
    expect(weaker).toEqual([]);
    expect(compared).toBeGreaterThan(5000);
  });
});

describe("unchanged", () => {
  for (const [tool, args] of [...closed, ...publishing])
    test(`${tool} ${JSON.stringify(args)} is answered as on the base`, async () => {
      expect(publicAskReason(call(tool, args))).toBeUndefined();
      expect(safetyRequirement(call(tool, args))).toBeUndefined();
      for (const [, setting, base] of settings)
        expect((await decide(call(tool, args), setting)).behaviour).toBe(base);
    });

  test("a read, a hand-off to a colleague and the member's own command", () => {
    const args = { visibility: "public", private: false };
    expect(publicAskReason(call(REPO, args, "read"))).toBeUndefined();
    expect(publicAskReason(call(REPO, args, "delegate"))).toBeUndefined();
    expect(
      publicAskReason({
        ...call(REPO, args),
        toolRef: "computer_write_file",
      }),
    ).toBeUndefined();
  });

  test("a password stays a credential", () => {
    expect(
      safetyRequirement(call(REPO, { public: true, password: "x" }))?.id,
    ).toBe("credentials");
  });
});
