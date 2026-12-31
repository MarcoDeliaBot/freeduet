import type {
  BrowserChallenge,
  ComputerControlState,
} from "@openbot/shared/computer-control";
/**
 * The computer-use contract.
 *
 * One place that says what a tool call looks like, so neither the surface nor the computer has to
 * read the other's code to find out. Changing a name or a parameter here is a breaking change for
 * both sides: add, do not repurpose.
 *
 * The read-only tools sit alongside the acting ones, and every acting tool goes through the gateway,
 * so each is policy checked and written to the audit trail before it runs. Names are never
 * repurposed: this file only ever grows.
 */

/**
 * Every tool the computer exposes.
 *
 * Ordered read-only first, then acting. `COMPUTER_ACTING_TOOLS` below is what the gateway uses to
 * decide which calls need a policy decision, so add acting tools to both lists.
 */
export const COMPUTER_TOOLS = [
  "computer_navigate",
  "computer_read_pages",
  "computer_screenshot",
  "computer_read",
  "computer_snapshot",
  "computer_click",
  "computer_type",
  "computer_select",
  "computer_key",
  "computer_scroll",
  "computer_read_file",
  "computer_download_file",
  "computer_write_file",
  "computer_list_files",
] as const;

/**
 * The tools that change something, or reach something that needs deciding on.
 *
 * These are the calls the gateway must decide on. Reading a PAGE a Bot has already been allowed to
 * open is not a new decision; clicking "Confirm payment" on it is.
 *
 * Every workspace file tool is here, including the read and the download. That differs from
 * `computer_read`, which is ungoverned, and it is deliberate: a page was already permitted when it
 * was opened, whereas the workspace accumulates whatever a Bot has put in it across every task it
 * has ever run, so "which files may this Bot read, list, download or write" is a question a
 * deployment genuinely needs to be able to answer.
 */
export const COMPUTER_ACTING_TOOLS = [
  // Navigation is governed too, and not only guarded. The client's target guard refuses a forbidden
  // address on its own, which stops the request and writes nothing. That leaves the trail silent
  // about an attempt to reach the cloud metadata endpoint, the single most security-relevant thing a
  // Bot can try, while ticking a radio button is recorded. Governing it puts both in the trail.
  "computer_navigate",
  // Several pages in one call (D127). Each address is decided on as a navigation, under that name.
  "computer_read_pages",
  "computer_click",
  "computer_type",
  // A native menu or a date field (D123): changes a page field like `computer_type`, so it is decided on.
  "computer_select",
  "computer_key",
  "computer_scroll",
  "computer_read_file",
  "computer_download_file",
  "computer_write_file",
  "computer_list_files",
] as const;

export type ComputerActingToolName = (typeof COMPUTER_ACTING_TOOLS)[number];

export function isActingTool(name: string): name is ComputerActingToolName {
  return (COMPUTER_ACTING_TOOLS as readonly string[]).includes(name);
}

export type ComputerToolName = (typeof COMPUTER_TOOLS)[number];

export type NavigateInput = { url: string; toolCallId?: string };
export type NavigateResult = {
  /** The untrusted-content notice for the page's own fields. See untrusted-content.ts. */
  untrusted?: string;
  challenge?: BrowserChallenge;
  url: string;
  title: string;
  /**
   * The readable text of the page, truncated.
   *
   * Navigation returns content because a Bot that can open a page but not read it can only answer
   * "I opened it, go and look yourself", which is worse than not having the tool: the person asked
   * a question and got homework. The screenshot is for the human to watch; this is what the Bot
   * reads. They are not interchangeable, and a picture is not something a model should be made to
   * squint at to answer "what is the top story".
   *
   * Ends with a list of the page's links, `- <address> | <link text>`, so a Bot can open one by its
   * address instead of clicking. It shares the extract's limit with the text; see
   * `agent-computer/src/page-links.ts`.
   */
  text: string;
  /**
   * True when the page was longer than the extract, or links were left out of the list, so the Bot
   * can say so rather than guess.
   */
  truncated: boolean;
  /** Wall-clock ms the navigation took, for the progress line in the transcript. */
  elapsedMs: number;
};

/**
 * `computer_read_pages` (D127): a list of pages read in one call, read only.
 *
 * Fixed limits, stated to the member in the tool's description and enforced here as well as on the
 * computer: at most {@link READ_PAGES_MAX_URLS} addresses (each is a real page load of up to 38 s,
 * so five keep one call inside the server's deadlines), {@link READ_PAGES_PER_PAGE_CHARS} characters
 * of text and links per page (`computer_navigate`'s own limit, so a page reads the same either way)
 * and {@link READ_PAGES_TOTAL_CHARS} in all, shared equally: `readPagesLimit(n)` is each page's room
 * for a call of `n`. Equal shares, and not "first come, first served", so a long page early in the
 * list cannot leave the last one with nothing, and the answer does not depend on how long each page is.
 */
export const READ_PAGES_MAX_URLS = 5;
export const READ_PAGES_PER_PAGE_CHARS = 6000;
export const READ_PAGES_TOTAL_CHARS = 24_000;
/** No further page is opened after this long: the rest are reported as not read. */
export const READ_PAGES_BUDGET_MS = 120_000;

/** How many characters each page of a call for `count` addresses may give back. */
export function readPagesLimit(count: number): number {
  return Math.min(
    READ_PAGES_PER_PAGE_CHARS,
    Math.floor(READ_PAGES_TOTAL_CHARS / Math.max(count, 1)),
  );
}

/** What the computer's `/read-page` answers for one address. `notRead` is a page it would not read. */
export type ReadPageResult = {
  url: string;
  title: string;
  text: string;
  truncated: boolean;
  notRead?: string;
  elapsedMs?: number;
};
/**
 * The engines `computer_read_pages` may read in (D156). Chromium is the member's own browser and the
 * default; Firefox and WebKit (Safari's engine) are read-only checks in a private browser of their own.
 * The computer keeps the same list (`agent-computer/src/browser-engine.ts`), and a test pins the two.
 */
export const READ_PAGES_ENGINES = ["chromium", "firefox", "webkit"] as const;
export type ReadPagesEngine = (typeof READ_PAGES_ENGINES)[number];
export type ReadPagesInput = { urls: string[]; engine?: ReadPagesEngine };
export type ReadPagesPage = {
  /** The address that was asked for, as given. */
  url: string;
  /** Where the page ended up, after redirects. Absent when the page was not read. */
  finalUrl?: string;
  title?: string;
  text?: string;
  /** True when the page was longer than the room it was given, or links were left out. */
  truncated?: boolean;
  /** Why this page was not read, in plain words. The other pages are not affected. */
  error?: string;
};
export type ReadPagesResult = {
  /** The untrusted-content notice for the pages' own fields. See untrusted-content.ts. */
  untrusted?: string;
  pages: ReadPagesPage[];
  /** True when any page was cut. */
  truncated: boolean;
  elapsedMs: number;
};

export type ScreenshotResult = {
  /** PNG, base64. The transcript renders it; nothing else interprets it. */
  base64: string;
  width: number;
  height: number;
  capturedAt: string;
  /**
   * The page this is a picture of, or `about:blank` for a browser that has not been sent anywhere.
   *
   * Optional because it was added after the first computers shipped, and an agent-computer that has
   * not been redeployed does not send it. Treat a missing value as "some page", never as blank: the
   * failure that matters is a real screenshot being hidden behind a placeholder.
   */
  url?: string;
};

/** The current page as text, without opening anything. Same shape as a navigation, minus the trip. */
export type ReadResult = Omit<NavigateResult, "elapsedMs">;

/**
 * One thing on the page a Bot can act on.
 *
 * This is the accessibility-tree view, not the pixels: a Bot fills in a form by reading a list of
 * labelled fields and naming one, which is why form-filling needs no vision model. See the build
 * doc's open decision 2 (accessibility tree first, pixels as fallback).
 */
export type SnapshotElement = {
  /** Opaque handle, valid only for the snapshot that produced it. Never construct one. */
  ref: string;
  /** ARIA role where the page declares one, otherwise the tag name. */
  role: string;
  /** What a person reads as this control's label, resolved the way a screen reader resolves it. */
  name: string;
  /** Current contents, for form controls. Lets a Bot tell an empty field from a filled one. */
  value?: string;
  /**
   * For a link that goes somewhere on the web, its absolute `http(s)` address, so a Bot can open it
   * with `computer_navigate` rather than click. Absent for any other kind of link.
   */
  href?: string;
  /** An `input`'s type, so a Bot does not try to type into a checkbox. */
  type?: string;
  disabled?: boolean;
  checked?: boolean;
  /**
   * For a native `<select>` (D123): what it offers, so `computer_select` can choose. A label, the value
   * the page submits when it differs, and whether the option is disabled or selected. Capped; see
   * `optionsTotal`. Absent for a custom drop-down, which has no list to read.
   */
  options?: Array<{
    label: string;
    value?: string;
    disabled?: boolean;
    selected?: boolean;
  }>;
  /** How many options the menu has, when `options` lists fewer. */
  optionsTotal?: number;
  /** A menu that takes several options at once: `computer_select` then takes a list. */
  multiple?: boolean;
  /** A date or time field's bounds, as the page wrote them (ISO). */
  min?: string;
  max?: string;
};

export type SnapshotResult = {
  untrusted?: string;
  challenge?: BrowserChallenge;
  /**
   * Which snapshot these refs belong to. Must be sent back with every action.
   *
   * This field makes refs from superseded snapshots refusals instead of actions.
   * A page that re-rendered between the snapshot and the click has moved its controls, and the
   * failure mode without this check is not an error, it is clicking the wrong button.
   */
  snapshotId: number;
  url: string;
  title: string;
  elements: SnapshotElement[];
  /** True when the page had more interactive elements than the snapshot describes. */
  truncated: boolean;
};

/** Common to every acting call: which element, and which snapshot the ref came from. */
export type ActionTarget = { ref: string; snapshotId: number };

export type ClickInput = ActionTarget;
export type TypeInput = ActionTarget & {
  text: string;
  /** Press Enter afterwards. How a Bot submits a single-field form without hunting for the button. */
  submit?: boolean;
};
/**
 * `value` is an option's label or value for a menu (a list for a multiple menu; an empty list clears it),
 * or an ISO date or time for a date field (`2026-03-28`, `14:30`, `2026-03-28T14:30`, `2026-03`,
 * `2026-W13`; an empty string clears it).
 */
export type SelectInput = ActionTarget & { value: string | string[] };
export type KeyInput = Partial<ActionTarget> & { key: string };
export type ScrollInput = { deltaY?: number };

/**
 * What an action reports back.
 *
 * Typed text is absent. This value is read by the model and written to the
 * audit trail, and the contents of a form field is exactly where a password, a card number or a
 * one-time code lives. The caller already knows what it sent, so echoing it buys nothing and puts a
 * secret into two places that keep it. `characters` is enough to confirm the field was filled.
 */
export type ActionResult = {
  action: "click" | "type" | "select" | "key" | "scroll";
  ref?: string;
  /**
   * The label of the element acted on, as the gateway resolved it.
   *
   * The ref is an internal handle, so the response carries the readable element label.
   */
  element?: { role: string; name: string };
  /** For `type`: how much was entered, never what. */
  characters?: number;
  submitted?: boolean;
  /**
   * For `select` on a menu: the option(s) the menu shows as chosen after the call. Unlike typed text
   * this is what the page offered, and a sensitive field is refused before anything is read.
   */
  selected?: Array<{ label: string; value: string }>;
  /** For `select` on a date field: the value the field now holds (ISO), and its type. */
  value?: string;
  inputType?: string;
  /** For a date the page holds but its own min, max or step rule rejects: kept, and said. */
  outOfRange?: true;
  /** For a cleared date field: it is now empty, and `required` says the page requires a value. */
  cleared?: true;
  required?: true;
  /**
   * The change made the page navigate (a handler submitted a form or set the address), so the field
   * could not be read back: for a menu `selected` is the option(s) requested, and `url` is where the
   * page now is.
   */
  navigated?: true;
  kind?: "select" | "date";
  key?: string;
  deltaY?: number;
  /** Where the page ended up, which is how a Bot notices that its click navigated. */
  url: string;
  elapsedMs: number;
};

/** Absent path means the whole workspace. */
export type ListFilesInput = { path?: string };

/** One thing in the workspace. Folders included, so a Bot can see the shape, not just the leaves. */
export type WorkspaceEntry = {
  /** Relative to the workspace root, which is the only form a request may use. */
  path: string;
  kind: "file" | "folder";
  bytes?: number;
};

export type ListFilesResult = {
  path: string;
  entries: WorkspaceEntry[];
  /** True when there was more in the workspace than the listing describes. */
  truncated: boolean;
};

/** One finished file in the member's out folder (D194): the computer's `/files/finished`. */
export type FinishedFile = {
  /** Relative to the workspace and starting with `out/`; the download route takes it as it is. */
  path: string;
  name: string;
  bytes: number;
  modifiedMs: number;
};

export type FinishedFilesResult = {
  files: FinishedFile[];
  /** True when there were more files than the listing shows. */
  truncated: boolean;
};

export type ReadFileInput = { path: string };
export type DownloadFileInput = { path: string };
export type ReadFileResult = {
  untrusted?: string;
  path: string;
  text: string;
  /** True when the file was longer than the extract, so the Bot can say so rather than guess. */
  truncated: boolean;
  /** The file's real size, even when the text was cut. */
  bytes: number;
};

/**
 * A command for the Bot's computer to run.
 *
 * The whole command as one string, because a shell's usefulness is pipes, redirection and `&&`, and
 * a shape that took a binary plus arguments would be a worse shell wearing the name.
 */
export type RunCommandInput = {
  command: string;
  /** Capped by the computer. Absent takes its default. */
  timeoutMs?: number;
};

/**
 * What running one reports back.
 *
 * `truncated` and `timedOut` are separate from the exit code because they are different facts about
 * the same run: a command can succeed and still have had its output cut, and one that was killed on
 * the clock never produced an exit code of its own.
 */
export type RunCommandResult = {
  untrusted?: string;
  command: string;
  exitCode: number;
  stdout: string;
  stderr: string;
  truncated: boolean;
  timedOut: boolean;
  elapsedMs: number;
};

export type WriteFileInput = {
  path: string;
  contents: string;
  /** Add to the end instead of replacing, for a Bot keeping a running log. */
  append?: boolean;
};

/**
 * What a write reports back.
 *
 * The contents are not echoed, for the same reason typed text is not: a Bot may well be saving
 * something it was told in confidence, and a value repeated into the transcript and the audit trail
 * now lives in three places instead of one.
 */
export type WriteFileResult = {
  path: string;
  bytes: number;
  appended: boolean;
};

/**
 * The name a whiteboard deletion has in the policy and the trail (D272). It is NOT in `COMPUTER_TOOLS`:
 * no member is offered it, and nothing a model sends can name it.
 */
export const DELETE_BOARD_TOOL = "computer_delete_whiteboard";

/**
 * The one path a deletion may name (D272): `.ai/handoff/hop-<exactly 24 lowercase hex>/history/whiteboard.json`.
 * Fixed here; the computer holds the same rule again.
 */
const BOARD_FILE_PATH =
  /^\.ai\/handoff\/hop-[0-9a-f]{24}\/history\/whiteboard\.json$/;

export function isBoardFilePath(path: unknown): path is string {
  return typeof path === "string" && BOARD_FILE_PATH.test(path);
}

/**
 * D361: the two files FreeDuet's own server writes in a member's workspace, by fixed form: a whiteboard checkpoint
 * (`.ai/handoff/hop-<24 hex>/history/whiteboard.json`, D248) and a notebook note
 * (`.ai/notes/<14 digits>-hop-<24 hex>.json`, D267) or a weekly look-back (`.ai/notes/<14 digits>-review-hop-<24 hex>.json`, D405). Only `writeBookkeeping` of the gateway checks this; the
 * path is a second lock there, never the reason a write skips the card (the method is).
 */
const NOTE_FILE_PATH =
  /^\.ai\/notes\/\d{14}-(?:review-)?hop-[0-9a-f]{24}\.json$/;

export function isBookkeepingPath(path: unknown): path is string {
  return (
    isBoardFilePath(path) ||
    (typeof path === "string" && NOTE_FILE_PATH.test(path))
  );
}

/** The words the audit row carries for such a write. */
export const BOOKKEEPING_REASON =
  "FreeDuet's own bookkeeping write (notebook note or whiteboard checkpoint), not put to the reviewer or the person";

/**
 * What a whiteboard deletion reports back (D272): the path, and how many of its two folders went with it.
 * Server code only: no member tool, and no route, has this shape.
 */
export type DeleteBoardResult = {
  path: string;
  deleted: true;
  foldersRemoved: number;
};

/**
 * Who is driving the computer.
 *
 * The expand overlay is where control lands. One browser, two possible drivers, never at once: while a person holds the wheel every acting call from the Bot
 * is refused rather than queued, because a queued click arrives after the person has moved on.
 */
export type ControlHolder = "bot" | "human";

export type ControlState = ComputerControlState;

/**
 * A value the Bot needs and must not be told: a password, a one-time code.
 *
 * `label` is what the person is asked for, and it is the only part of this that is ever stored or
 * recorded. `ref` names the field it goes in, because a secret typed into whatever happens to have
 * focus goes nowhere when nothing does, and reports success while doing it.
 */
export type SecretRequest = { label: string; ref: string; snapshotId: number };

/**
 * What supplying a secret reports back.
 *
 * `characters` and nothing else. The value is not returned, not logged and not audited: the point of
 * the whole mechanism is that it exists in one place, the page it was typed into.
 */
/**
 * One Bot's computer, as the admin surface lists it.
 *
 * A Bot that has a profile has a computer, whether or not a browser is running for it this second.
 * That distinction is the point of the page: "not running" is the normal resting state of a computer
 * nobody is using, and it is not a fault.
 */
export type ComputerProfile = {
  botId: string;
  running: boolean;
  startedAt: string | null;
  /**
   * The host its traffic leaves through, or null for direct.
   *
   * Host only. A proxy is usually handed out as a URL with credentials in it, and this field is
   * read by people and rendered in a browser.
   */
  egress: string | null;
};

/**
 * A login typed into the Bot's current page by the computer itself.
 *
 * `origin` is the site the person was asked to sign in to. The computer refuses to type anything when
 * the page is on a different origin, so a login cannot be carried to a page that redirected elsewhere.
 */
export type SignInFillInput = {
  origin: string;
  username?: string;
  password: string;
  /** The `www.` pair of the site, which its form may post to (D474). */
  alsoPostsTo?: string;
};

/** What the computer reports. No field here ever carries a credential. */
export type SignInFillResult = {
  submitted: boolean;
  /** Whether the page still shows a password field after submitting: the plainest sign of a failure. */
  passwordFieldVisible: boolean;
  /**
   * The site accepted the password and now shows a one-time-code field. Never known before the
   * password is in: a code is only ever asked for after the fact, and then sent with `SignInCodeInput`.
   */
  codeRequested: boolean;
  url: string;
  error?: string;
};

/** The verification code a site asked for, typed into the page that is waiting for it. */
/** D481: a saved login typed with no card, on a computer sealed with `key` (command-seal.ts). */
export type SignInSealedInput = {
  origin: string;
  username: string;
  password: string;
  key: string;
};

export type SignInCodeInput = {
  origin: string;
  code: string;
  alsoPostsTo?: string;
};

export type SignInCodeResult = {
  submitted: boolean;
  /** Whether a code field still shows after submitting: the plainest sign the code was refused. */
  codeFieldVisible: boolean;
  passwordFieldVisible: boolean;
  url: string;
  error?: string;
};

export type SecretResult = {
  supplied: boolean;
  characters: number;
  url: string;
};

/** What a person did with their mouse or keyboard. Coordinates are viewport pixels. */
export type HumanInput =
  | { kind: "click"; x: number; y: number }
  | { kind: "type"; text: string }
  | { kind: "key"; key: string }
  | { kind: "scroll"; deltaY?: number };

/**
 * What a person's input reports back.
 *
 * Never the text. A takeover exists so a person can type the thing the Bot must not have, a password,
 * a one-time code. That value goes from their keyboard to the browser and stops; it is not returned
 * here, not written to the audit trail, and not on any path the model can read.
 */
export type HumanInputResult = {
  action: "human_click" | "human_type" | "human_key" | "human_scroll";
  characters?: number;
  key?: string;
  deltaY?: number;
  url: string;
};

/** Lifecycle states a Bot's computer can be in, as the UI must render them. */
export const COMPUTER_STATES = [
  "absent",
  "starting",
  "ready",
  "unreachable",
] as const;

export type ComputerState = (typeof COMPUTER_STATES)[number];

export type ComputerStatus = {
  botId: string;
  state: ComputerState;
  /** Set when state is "unreachable", in words a person can act on. */
  reason?: string;
};
