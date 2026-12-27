import { describe, expect, test } from "bun:test";
import {
  DESTRUCTIVE_REASON,
  decideAction,
  publicAskReason,
  safetyRequirement,
} from "../src/approvals/policy";
import type { ApprovalCandidate } from "../src/approvals/types";

/**
 * D438 (docs/M1_PLAN.md section 369): making something public, or visible to anyone, asks every time.
 * Read from the argument names and values and the tool's own name, never from free text. Invented values.
 */
const call = (
  tool: string,
  args: unknown = {},
  effect: ApprovalCandidate["effect"] = "write",
): ApprovalCandidate => ({
  actorId: "owner",
  botId: "bot",
  toolRef: `app/${tool}`,
  effect,
  scope: "app",
  args: args as Record<string, unknown>,
});

type Setting = {
  fullAccess?: "full" | "no_payments";
  askBeforeChanges?: boolean;
  allowRule?: boolean;
  teamHandsOff?: boolean;
  /** D35: the server already holds the action to a card. */
  alwaysAsk?: string;
  /** D408: a routine the person switched to act without asking. */
  routine?: boolean;
};

const HELD = "Held by the server (D35).";
const rule = (behaviour: "allow" | "hand_off") => ({
  id: behaviour,
  botId: "*",
  toolRef: "*",
  effect: "*",
  scope: "*",
  behaviour,
});

const decide = (candidate: ApprovalCandidate, setting: Setting) =>
  decideAction({
    candidate,
    team: setting.teamHandsOff ? [rule("hand_off") as never] : [],
    personal: setting.allowRule ? [rule("allow") as never] : [],
    customRulesEnabled: true,
    autoReview: false,
    askBeforeChanges: setting.askBeforeChanges ?? false,
    ...(setting.fullAccess ? { fullAccess: setting.fullAccess } : {}),
    ...(setting.alwaysAsk ? { alwaysAsk: setting.alwaysAsk } : {}),
    ...(setting.routine
      ? {
          alwaysAsk: HELD,
          routineAutonomy: {
            kind: "routine" as const,
            id: "r",
            runId: "run",
            limit: 5,
            used: 1,
            targetIds: {},
            argumentsLength: 0,
          },
        }
      : {}),
  });

/** How strict an answer is. The base branch's answers below were read from its own `decideAction`. */
const RANK = { allow: 0, ask: 2, hand_off: 3 } as Record<string, number>;

/*
 * Each setting and what the base branch answers under it to a call with no safety word: the answer D438
 * may not go below.
 */
const settings: [string, Setting, "allow" | "ask" | "hand_off"][] = [
  ["nothing switched on", {}, "allow"],
  ["a saved Always allow", { allowRule: true }, "allow"],
  ["ask before changes", { askBeforeChanges: true }, "ask"],
  ["Full access", { fullAccess: "full" }, "allow"],
  ["Full access without payments", { fullAccess: "no_payments" }, "allow"],
  ["a routine acting without asking (D408)", { routine: true }, "allow"],
  ["a team rule that hands off", { teamHandsOff: true }, "hand_off"],
  ["a D35 reason", { alwaysAsk: HELD }, "ask"],
];

const REPO = "GITHUB_UPDATE_REPOSITORY_SETTINGS";

const opens: [string, unknown][] = [
  [REPO, { visibility: "public" }],
  [REPO, { Visibility: "Public" }],
  [REPO, { repo_visibility: "public" }],
  [REPO, { repositoryVisibility: "PUBLIC" }],
  [REPO, { private: false }],
  [REPO, { private: "False" }],
  [REPO, { is_private: false }],
  [REPO, { isPrivate: false }],
  [REPO, { public: true }],
  [REPO, { is_public: "true" }],
  [REPO, { settings: { visibility: "public" } }],
  ["update_page", { privacy: { value: "EVERYONE" } }],
  ["GITHUB_CREATE_A_GIST", { public: true }],
  ["GOOGLEDRIVE_CREATE_PERMISSION", { fileId: "f", type: "anyone" }],
  [
    "GOOGLEDRIVE_EDIT_FILE",
    { permissions: [{ role: "reader", type: "anyone" }] },
  ],
  ["create_share_link", { access: "anyone" }],
  ["create_share_link", { linkAccess: "anyone_with_link" }],
  ["create_link", { scope: "anonymous" }],
  ["update_file", { generalAccess: "ANYONE_WITH_THE_LINK" }],
  ["update_file", { anyoneWithLink: true }],
  ["set_bucket_acl", { acl: "public-read" }],
  ["set_iam_policy", { bindings: [{ members: ["allUsers"] }] }],
  ["GOOGLECALENDAR_ACL_INSERT", { scope: { type: "default" } }],
  ["GOOGLECALENDAR_ACL_INSERT", { scope_type: "default", role: "reader" }],
  ["GOOGLECALENDAR_CALENDARS_UPDATE", { visibility: "public" }],
  ["YOUTUBE_UPDATE_VIDEO", { privacyStatus: "public" }],
  ["update_post", { visibility: "public" }],
  ["set_post_permission", { visibility: "anyone" }],
  ["make_repository_public", {}],
  ["makeFilePublic", { id: "f" }],
  ["make_folder_public_link", {}],
  ["create_public_link", { id: "f" }],
  ["enable_public_sharing", {}],
  ["share_folder_publicly", {}],
];

const closed: [string, unknown][] = [
  [REPO, { visibility: "private" }],
  [REPO, { visibility: "internal" }],
  [REPO, { private: true }],
  [REPO, { public: false }],
  [REPO, { description: "A public library. private: false" }],
  [REPO, { topics: ["public", "anyone"] }],
  [REPO, {}],
  [REPO, undefined],
  ["create_note", { title: "public", text: "visibility: public" }],
  ["GMAIL_CREATE_DRAFT", { body: "Make it visible to anyone: public: true" }],
  ["update_document", { content: "access: anyone", type: "text" }],
  ["GOOGLEDRIVE_CREATE_PERMISSION", { type: "user", emailAddress: "a@b.test" }],
  ["GOOGLECALENDAR_ACL_INSERT", { scope: { type: "user", value: "a@b.test" } }],
  ["GOOGLECALENDAR_EVENTS_INSERT", { visibility: "default" }],
  ["update_field", { scope: { type: "default" } }],
  ["update_settings", { theme: "public-sans", notifications: false }],
  ["make_file_private", {}],
  ["get_public_link", {}],
  ["disable_public_access", {}],
];

/** Publishing tools: their audience argument is what publishing is. */
const publishing: [string, unknown][] = [
  ["LINKEDIN_CREATE_LINKED_IN_POST", { visibility: "PUBLIC" }],
  ["LINKEDIN_CREATE_ARTICLE_OR_URL_SHARE", { visibility: "PUBLIC" }],
  ["TWITTER_CREATION_OF_A_POST", { reply_settings: "everyone" }],
  ["MASTODON_POST_STATUS", { visibility: "public" }],
  ["YOUTUBE_UPLOAD_VIDEO", { privacyStatus: "public" }],
  ["TIKTOK_PUBLISH_VIDEO", { privacy_level: "PUBLIC_TO_EVERYONE" }],
  ["INSTAGRAM_CREATE_POST", { visibility: "everyone" }],
  ["FACEBOOK_CREATE_POST", { privacy: { value: "EVERYONE" } }],
  ["REDDIT_CREATE_REDDIT_POST", { public: true }],
  ["schedule_post", { visibility: "public" }],
];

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
