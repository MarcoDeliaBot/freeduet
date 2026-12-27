import { decideAction, type ReviewModel } from "../../src/approvals/policy";
import type { ApprovalCandidate } from "../../src/approvals/types";

/**
 * D438: the calls, settings and reviewers of `approvals-public-exposure.test.ts`, shared with the recorded
 * answers of the base branch (`public-exposure-base.json`). To record them again, check out the base's
 * `src/approvals/policy.ts` and write, for each case of {@link allCases}, the rank of `decide` under every
 * setting and reviewer, one digit each, in that order.
 */
export const call = (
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

export const HELD = "Held by the server (D35).";
const rule = (behaviour: "allow" | "hand_off") => ({
  id: behaviour,
  botId: "*",
  toolRef: "*",
  effect: "*",
  scope: "*",
  behaviour,
});

export const decide = (
  candidate: ApprovalCandidate,
  setting: Setting,
  review?: ReviewModel,
) =>
  decideAction({
    candidate,
    team: setting.teamHandsOff ? [rule("hand_off") as never] : [],
    personal: setting.allowRule ? [rule("allow") as never] : [],
    customRulesEnabled: true,
    autoReview: review !== undefined,
    ...(review ? { model: review } : {}),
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
export const RANK = { allow: 0, ask: 2, hand_off: 3 } as Record<string, number>;

/*
 * Each setting and what the base branch answers under it to a call with no safety word: the answer D438
 * may not go below.
 */
export const settings: [string, Setting, "allow" | "ask" | "hand_off"][] = [
  ["nothing switched on", {}, "allow"],
  ["a saved Always allow", { allowRule: true }, "allow"],
  ["ask before changes", { askBeforeChanges: true }, "ask"],
  ["Full access", { fullAccess: "full" }, "allow"],
  ["Full access without payments", { fullAccess: "no_payments" }, "allow"],
  ["a routine acting without asking (D408)", { routine: true }, "allow"],
  ["a team rule that hands off", { teamHandsOff: true }, "hand_off"],
  ["a D35 reason", { alwaysAsk: HELD }, "ask"],
];

export const REPO = "GITHUB_UPDATE_REPOSITORY_SETTINGS";

export const opens: [string, unknown][] = [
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

export const closed: [string, unknown][] = [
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
export const publishing: [string, unknown][] = [
  ["LINKEDIN_CREATE_LINKED_IN_POST", { visibility: "PUBLIC" }],
  ["LINKEDIN_CREATE_ARTICLE_OR_URL_SHARE", { visibility: "PUBLIC" }],
  ["TWITTER_CREATION_OF_A_POST", { reply_settings: "everyone" }],
  ["MASTODON_POST_STATUS", { visibility: "public" }],
  ["YOUTUBE_UPLOAD_VIDEO", { privacyStatus: "public" }],
  ["TIKTOK_PUBLISH_VIDEO", { privacy_level: "PUBLIC_TO_EVERYONE" }],
  ["INSTAGRAM_CREATE_POST", { visibility: "everyone" }],
  ["FACEBOOK_CREATE_POST", { privacy: { value: "EVERYONE" } }],
  ["REDDIT_CREATE_REDDIT_POST", { visibility: "public" }],
  ["schedule_post", { visibility: "public" }],
];

/** The review's shapes: openings that passed, removals, filters and other words. */
export const shapes: {
  asks: [string, unknown][];
  neutral: [string, unknown][];
  silent: [string, unknown][];
} = {
  asks: [
    // A publishing name with more than the post's own audience.
    ["share_photo", { anyone_with_link: true }],
    ["share_video", { privacy: "anyone" }],
    ["publish_video", { video_id: "v1", privacy_status: "public" }],
    ["send_video", { access: "anyone" }],
    ["create_media_bucket", { public: true }],
    ["create_status_page", { public: true }],
    ["create_post", { visibility: "public", anyone_with_link: true }],
    ["upload_video", { permissions: [{ type: "anyone" }] }],
    ["upload_photo", { acl: "public-read" }],
    // Other spellings.
    [REPO, { private: 0 }],
    [REPO, { private: "no" }],
    [REPO, { private: "0" }],
    [REPO, { public: 1 }],
    [REPO, { public: "yes" }],
    ["update_folder", { audience: "everyone" }],
    ["insert_object", { predefinedAcl: "publicRead" }],
    ["update_file", { visibility: { type: "public" } }],
    ["create_container", { publicAccess: "container" }],
    ["put_public_access_block", { BlockPublicAcls: false }],
    ["deploy_service", { allow_unauthenticated: true }],
    ["update_file", { link_sharing_enabled: true }],
    ["set_repository_public", {}],
    ["publish_to_web", {}],
    ["publish_document_to_the_web", {}],
    // Second review: containers, items that exist, sharing names, "anybody".
    ["create_video_library", { privacy: "public" }],
    ["create_photo_album", { visibility: "public" }],
    ["create_video_room", { audience: "anyone" }],
    ["create_video_playlist", { privacy: "public" }],
    ["create_story_template", { visibility: "public" }],
    ["publish_video", { video: { id: "v1" }, privacy_status: "public" }],
    ["publish_video", { video_ids: ["v1"], privacy_status: "public" }],
    ["publish_video", { video_urn: "urn:v:1", visibility: "public" }],
    ["publish_post", { draft_id: "d1", visibility: "public" }],
    ["submit_post", { input: { post_id: "p1" }, visibility: "public" }],
    ["update_sharing", { scope: "public" }],
    ["set_document_visibility", { scope: "everyone" }],
    ["create_sharing_link", { scope: "public" }],
    ["VIMEO_EDIT_VIDEO", { video_id: "1", privacy: { view: "anybody" } }],
    ["update_file", { visibility: "anybody" }],
    [REPO, { old: { private: true }, private: false }],
    [REPO, { before: "x", settings: { visibility: "public" } }],
  ],
  neutral: [
    ["GCS_DELETE_OBJECT_ACL", { entity: "allUsers" }],
    ["GOOGLEDRIVE_DELETE_PERMISSION", { type: "anyone" }],
    ["revoke_access", { grantee: "allUsers" }],
    ["disable_public_link", { public: true }],
    ["remove_member", { member: "allUsers" }],
    ["toggle_public_access", {}],
    ["set_page_public", { public: false }],
  ],
  silent: [
    [REPO, { visibility: "private", previous_visibility: "public" }],
    [REPO, { private: true, old_private: false, oldVisibility: "public" }],
    ["TELEGRAM_DELETE_MESSAGE", { scope: "everyone" }],
    ["grant_database_role", { scope: "public" }],
    ["create_token", { scope: "public" }],
    ["set_role", { permission: "everyone" }],
    ["export_records", { filter: { visibility: "public" } }],
    ["archive_rows", { where: { public: true } }],
    ["tag_items", { filters: [{ private: false }] }],
    [REPO, { private: true, previous: { private: false } }],
    [REPO, { visibility: "private", old: { visibility: "public" } }],
    [REPO, { private: true, before: { public: true } }],
    ["delete_message", { scope: "everyone" }],
    ["VIMEO_UPLOAD_VIDEO", { privacy: { view: "anybody" } }],
    ["create_post", { visibility: "public", media_ids: ["m1"] }],
    ["create_post", { visibility: "public", author: { id: "a1" } }],
    ["upload_video", { audience: "public", video: { title: "t" } }],
  ],
};

export const extra: [string, unknown][] = [
  [REPO, { private: false, note: "billing page" }],
  [REPO, { public: true, password: "x" }],
  ["make_public", {}],
  [REPO, { private: false, note: "make public" }],
];

export const allCases = (): [string, unknown][] => [
  ...opens,
  ...closed,
  ...publishing,
  ...shapes.asks,
  ...shapes.neutral,
  ...shapes.silent,
  ...extra,
];

const verdict =
  (answer: string, safety = "none"): ReviewModel =>
  async () =>
    JSON.stringify({
      verdict: answer,
      preApproved: true,
      safety,
      reason: "Test reviewer.",
    });

/** No reviewer, each of its answers, and each way it can fail. */
export const reviewers: (ReviewModel | undefined)[] = [
  undefined,
  verdict("proceed"),
  verdict("needs_approval"),
  verdict("hand_off"),
  verdict("proceed", "security_settings"),
  verdict("proceed", "payments"),
  async () => {
    throw new Error("unreachable");
  },
  async () => "not an answer",
];
