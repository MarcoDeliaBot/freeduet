import { describe, expect, test } from "bun:test";
import { decideAction, safetyRequirement } from "../src/approvals/policy";
import type { ApprovalCandidate } from "../src/approvals/types";

/**
 * D438 (docs/M1_PLAN.md section 369): making something public, or visible to anyone, is a security setting.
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

const decide = (
  candidate: ApprovalCandidate,
  fullAccess: "full" | "no_payments",
) =>
  decideAction({
    candidate,
    team: [],
    personal: [],
    customRulesEnabled: true,
    autoReview: false,
    askBeforeChanges: false,
    fullAccess,
  });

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

describe("what opens something to everyone", () => {
  for (const [tool, args] of opens)
    test(`${tool} ${JSON.stringify(args)} is handed to the person in both modes`, async () => {
      expect(safetyRequirement(call(tool, args))?.id).toBe("security_settings");
      for (const mode of ["full", "no_payments"] as const)
        expect(await decide(call(tool, args), mode)).toMatchObject({
          behaviour: "hand_off",
          source: "safety",
        });
    });

  test("it wins over payments, which Full access would have lifted", async () => {
    const candidate = call(REPO, { private: false, note: "billing page" });
    expect((await decide(candidate, "full")).behaviour).toBe("hand_off");
  });
});

describe("unchanged", () => {
  for (const [tool, args] of [...closed, ...publishing])
    test(`${tool} ${JSON.stringify(args)} runs under Full access`, async () => {
      expect(safetyRequirement(call(tool, args))).toBeUndefined();
      expect((await decide(call(tool, args), "full")).behaviour).toBe("allow");
    });

  test("a read, a hand-off to a colleague and the member's own command", () => {
    const args = { visibility: "public", private: false };
    expect(safetyRequirement(call(REPO, args, "read"))).toBeUndefined();
    expect(safetyRequirement(call(REPO, args, "delegate"))).toBeUndefined();
    expect(
      safetyRequirement({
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
