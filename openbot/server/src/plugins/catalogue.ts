/**
 * The catalogue of MCP servers this deployment will talk to, and the rule that decides admissibility.
 *
 * First-party only, and the list is frozen in code. A remote MCP server is a piece of somebody
 * else's software that our Bots hand credentials to and take instructions from, so "which servers"
 * is a decision to make once, in review, rather than one to leave to whoever is typing a URL into an
 * admin page at the time. Only servers the vendor themselves maintains are here. A community server
 * that wraps the same API is not equivalent: it is an extra party in the trust path with none of the
 * accountability, and the answer for a vendor without an official server is to wait for one.
 *
 * Every host and path here comes from the vendor's published documentation. They are pinned rather
 * than discovered, because a URL this deployment will hand a credential to is a reviewed source
 * contract.
 *
 * Admissibility is fail-closed and checked against the pinned host, never against what a caller
 * supplied. A URL that does not exactly match a pinned host, or match one anchored per-instance
 * pattern, is refused. This is the control that stops "add an MCP server" from being a request
 * forgery primitive pointed at the deployment's own network.
 */

import {
  type ResearchRole,
  researchRoleOfTool,
} from "@openbot/shared/research";
/**
 * How a server is authenticated, and whose credential does it.
 *
 * The OAuth addresses are pinned here beside the MCP host, for the same reason and with the same
 * rule: they come from the vendor's published documentation and are never taken from a caller.
 * These are where this deployment sends a person's authorization code and receives the refresh
 * token that stands in for their access, so they are a reviewed source contract too.
 */
// The one place browsing and this check agree on: the addresses that hold the deployment's own
// cloud credentials. `target.ts` imports nothing itself, so asking it here adds no dependency.
import { toolNameHitsSafetyWords } from "../approvals/policy";
import { isNeverAllowedHostname } from "../computer/target";
// Imports nothing, so naming a preset here adds no dependency either.
import type { MailPresetKey } from "./mail-presets";
// Type-only, so naming the transport here creates no import cycle with the registry that resolves it.
import type { CuratedTransportKind } from "./transport";

export type CatalogueAuth =
  /** Answers without any credential at all. */
  | { kind: "none" }
  /** One token, held by the deployment, used for everybody. */
  | {
      kind: "deployment-bearer";
      /**
       * The header the token travels in. Absent means `Authorization`, as a Bearer token unless the
       * token names its own scheme. A vendor that reads its key from a header of its own, as Exa
       * reads `x-api-key`, names it here, and the token is sent in it exactly as stored.
       */
      header?: string;
    }
  /**
   * First-party and in-process. There is no credential, because there is nothing to authenticate
   * to: the call runs against this deployment's own tables, as the person whose turn it is.
   */
  | { kind: "builtin" }
  /**
   * The asker's own grant. The deployment registers an OAuth client; each person consents once and
   * the call runs on their token, so the vendor decides what comes back.
   */
  | {
      kind: "user-oauth";
      authorizationUrl: string;
      tokenUrl: string;
      /** Where a disconnect is sent, so revocation happens at the vendor and not just here. */
      revokeUrl: string;
      /**
       * What to ask a person to consent to. Narrow on purpose: a scope granted by everybody who
       * connects and used by nothing is a permission nobody remembers agreeing to. Empty for a
       * vendor whose consent screen itself is the scoping (Notion), where scope strings would
       * assert a control that does not exist.
       */
      scopes: readonly string[];
      /**
       * How the deployment gets its OAuth client. Absent means an administrator registers one at
       * the vendor and pastes it in. `dynamic` means the deployment registers ITSELF (RFC 7591)
       * on first connect — no admin step, no client secret; PKCE carries the proof instead.
       */
      clientRegistration?: "dynamic";
      /** The RFC 7591 endpoint. Pinned https, required when `clientRegistration` is `dynamic`. */
      registrationUrl?: string;
      /**
       * Vendor-specific consent-URL parameters. Google's offline/consent pair lives HERE rather
       * than in `authorizationUrlFor`, so one vendor's requirements are never sent to another —
       * an unknown parameter is a thing a strict vendor may refuse the whole request over.
       */
      authorizationParams?: Readonly<Record<string, string>>;
    }
  /**
   * The asker's own pasted secret: an address, an app password and, optionally, a calendar link.
   *
   * No OAuth client, no consent screen and nothing for a deployment to register: the person makes
   * the secret at the vendor and pastes it on the connection page, where it is checked with one
   * login before it is stored. Each person's own, as `user-oauth` is, and held in the same vault,
   * but there is no vendor-side scope: an app password opens the whole mailbox, so the entry's
   * `readTools` and `writeTools` and the transport behind them are the ONLY limit.
   *
   * `preset` names the one set of pinned hosts the secret is used against (see `./mail-presets`).
   * It is a key and not a set of addresses, so an entry cannot carry a host nobody reviewed.
   */
  | { kind: "user-secret"; preset: MailPresetKey };

export type CatalogueEntry = {
  /** Stable slug. Prefixes every tool name, so tools from two servers can never collide. */
  key: string;
  title: string;
  vendor: string;
  summary: string;
  /**
   * The one host this server lives on. Null for a vendor that gives every customer their own
   * hostname, where {@link CatalogueEntry.hostPattern} decides instead.
   */
  host: string | null;
  /**
   * Anchored pattern for a per-instance vendor. Only consulted when `host` is null, and written
   * anchored at both ends so it cannot match a host that merely ends in the vendor's domain.
   */
  hostPattern?: string;
  /** The path the MCP endpoint is served at. Frozen here, never taken from a caller. */
  path: string;
  /**
   * Whose credential this server is reached with.
   *
   * This used to be `needsCredential: boolean`, which said that a credential was required and not
   * whose it was. That is the one thing about a connector worth being unambiguous about: a reader
   * who has to guess guesses the deployment's, and a deployment-wide credential pointed at a
   * per-person system means everybody's question is answered from what one account can see. So the
   * shape names it, and every entry states it.
   *
   * `deployment-bearer` is a token an administrator holds on behalf of everybody. `user-oauth` is
   * the person's own grant, where the deployment holds only the OAuth client and each person
   * consents for themselves. `builtin` is neither: there is nothing to authenticate to, because the
   * call runs in this process against this deployment's own tables as the person whose turn it is.
   */
  auth: CatalogueAuth;
  /**
   * The tools this vendor's server exposes that are known to change something.
   *
   * Kept so the policy can be written about effect rather than about tool names a rule author would
   * have to look up, and so a reviewed write stays a write whatever a vendor recorded for it.
   * It is NOT what makes the rest safe: {@link CatalogueEntry.readTools} is. Anything an entry
   * advertises that its read list does not name is a write, so a name missing from this list still
   * asks.
   *
   * Nothing outside review can shorten it, either. A name this list holds is a write no matter what
   * a vendor recorded for that action, because this list is what a person read and the recorded
   * effect is whatever was last written into an unconstrained column.
   */
  writeTools: readonly string[];
  /**
   * Which protocol reaches this vendor. Absent means MCP, which is what every entry was.
   *
   * A field rather than an inference, because the answer is not derivable from the host: Google
   * serves Drive over both an MCP endpoint and an ordinary REST API, and which one this deployment
   * uses is a decision about availability and risk rather than a property of the vendor. Naming it
   * here keeps that decision beside the host it applies to, and makes reversing it a one-line diff.
   *
   * NOT EVERY KIND, and the narrowing is the point: see {@link CuratedTransportKind}. The broker's
   * transport is reached from a row's provenance and its url, never from an entry, and an entry
   * naming it resolves to a Composio dial with no app and no brokered gate.
   */
  transport?: CuratedTransportKind;
  /**
   * The only tools on this server that read. Every advertised tool NOT named here is a write.
   *
   * Required for every entry, because a list of writes can only hold names somebody knew about: a
   * tool the vendor adds later, or one nobody listed, would otherwise classify as a read and run
   * without the person's approval (D33). Firecrawl is the sharpest case: it publishes tool families
   * (`firecrawl_monitor_*`) rather than names. An empty list is a legitimate answer ("this entry
   * reads nothing"), and a name missing from here asks the person, which is the cost of an incomplete
   * list. A name goes in only on evidence: the adapter's own code, a recorded fixture, or the vendor's
   * documentation.
   */
  readTools: readonly string[];
  /**
   * The tools on this server that send something out on the person's behalf: an email, a message, a
   * comment other people are told about, a form, a payment. Every name here is also a write.
   *
   * WRITTEN BY A PERSON WHO READ THE VENDOR'S TOOLS, NEVER RECOGNISED BY A WORD IN A NAME (decided
   * 14 November 2026), in the style of {@link CatalogueEntry.readTools}. A tool called `post_update`
   * is not a send because it says post, and a send with a dull name is not missed because of it:
   * only this list decides. A tool on neither this list nor the read list is a write that asks, as
   * D33 says, and that is all it is.
   *
   * WHAT IT IS FOR. Approving a request in the inbox never gives a Bot a tool on this list
   * ({@link settingsOnlyBecause}): the person turns it on from the Bot's page under the app, in
   * settings, where it is the choice they are making and not one press on a row about something
   * else. It is NOT what makes a send ask when it is used: the write list and the approval gate do
   * that, and nothing here loosens either.
   *
   * Required for every entry, so that an entry cannot be added without somebody deciding what on it
   * sends; a test fails for one that has none. An empty list is a legitimate answer ("nothing here
   * sends"). A tool whose nature a review could not settle goes ON the list: a name that does not
   * belong costs one trip to settings, and a name that is missing is a send given by one press.
   */
  sendTools: readonly string[];
  docsUrl: string;
};

/** The research role a granted `serverId/toolName` ref plays, or null when it plays none. */
export function researchRoleFor(ref: string): ResearchRole | null {
  // A tool without a ref plays no role. Bot instructions are built from this, so it never throws.
  if (typeof ref !== "string") return null;
  const slash = ref.indexOf("/");
  if (slash <= 0) return null;
  return researchRoleOfTool(ref.slice(0, slash), ref.slice(slash + 1));
}

/** Gmail and Google Calendar, as one entry. Named because the development override keys on it. */
export const GOOGLE_WORKSPACE = "google-workspace";

/**
 * The same two products reached with an app password and a secret calendar link instead of OAuth.
 * A second entry rather than a mode of the first, because the two share nothing a person connects
 * or disconnects: no client, no grant, no revoke at Google, and a different set of risks.
 *
 * THE KEY MUST NOT SPELL "PASSWORD", and that is why it is not `google-app-password`. The approval
 * gate's built-in safety requirements (`approvals/policy.ts`) read the words of every write's tool
 * ref and scope, and `pass(word|code|phrase)` is the "credentials" requirement: a write under a key
 * with that word in it is handed to the person to do themselves, whatever the action is. For this
 * entry those are the writes, `gmail_send_reply` and `gmail_send_message`, so a send could never be approved from the chat.
 * A test drives the real gate and holds this. The product name a person reads is the entry's
 * `title`, which the gate does not read.
 */
export const GOOGLE_APP_PASSWORD = "google-imap";

/** Only the reviewed search and page-reading tools can run as reads. */
const PARALLEL_READ_TOOLS = Object.freeze(["web_search", "web_fetch"]);

/** Exa's research and multi-step agent tools spend credits, so only the three that read are reads. */
const EXA_READ_TOOLS = Object.freeze([
  "web_search_exa",
  "web_fetch_exa",
  "web_search_advanced_exa",
]);

/** Crawls, agents, browser sessions and feedback start work or change state at Firecrawl. */
const FIRECRAWL_WRITE_TOOLS = Object.freeze([
  "firecrawl_crawl",
  "firecrawl_agent",
  "firecrawl_interact",
  "firecrawl_interact_stop",
  "firecrawl_feedback",
  "firecrawl_search_feedback",
]);

const FIRECRAWL_READ_TOOLS = Object.freeze([
  "firecrawl_search",
  "firecrawl_scrape",
  "firecrawl_map",
  "firecrawl_parse",
]);

/**
 * What on Firecrawl sends something to somebody. `firecrawl_interact` drives a live browser on a
 * page and can fill in and submit a form there; the two feedback tools write to Firecrawl's own
 * team. Crawls and agents start work and spend credits, which is a write that asks and not a send,
 * and Firecrawl's monitor family is not named here because its tool names are not published: it asks
 * as any write nobody listed does, and goes on this list when a person has read it.
 */
const FIRECRAWL_SEND_TOOLS = Object.freeze([
  "firecrawl_interact",
  "firecrawl_feedback",
  "firecrawl_search_feedback",
]);

/**
 * A short list, deliberately.
 *
 * Atlassian, Box, Slack, Salesforce and ServiceNow were here and were removed: each was a reviewed
 * source contract for a vendor nobody had connected, and a screen offering five untried connectors
 * asserts more than this deployment can stand behind. They are in the history if they are wanted
 * back, and re-adding one is a review of that vendor rather than a revert.
 *
 * `deployment-bearer` therefore has no entry using it. The shape stays because the call path still
 * needs it: a server an administrator added by URL has no catalogue entry at all, and that is the
 * branch it falls into.
 *
 * Routines is the first entry here that is not a remote vendor at all — no host to dial, nothing
 * outside this process to trust. It is in the catalogue anyway, on purpose rather than by oversight:
 * the catalogue is where a deployment decides which Bots may do what, and a Bot that can schedule its
 * own future runs is a capability worth that same deliberate grant, even though there is no vendor on
 * the other end of it.
 *
 * This is the reviewed list. {@link CATALOGUE} is this list with the development override below
 * applied, which outside development is this list unchanged.
 */
const REVIEWED: readonly CatalogueEntry[] = Object.freeze([
  {
    key: "parallel",
    title: "Parallel Search",
    vendor: "Parallel",
    summary:
      "Public-web search and source extraction. Free anonymous access for light use.",
    host: "https://search.parallel.ai",
    path: "/mcp",
    auth: { kind: "none" },
    writeTools: Object.freeze([]),
    readTools: PARALLEL_READ_TOOLS,
    // Search and page reading only: nothing here sends.
    sendTools: Object.freeze([]),
    docsUrl: "https://docs.parallel.ai/integrations/mcp/search-mcp",
  },
  {
    key: "parallel-authenticated",
    title: "Parallel Search (API key)",
    vendor: "Parallel",
    summary:
      "Public-web search and extraction using this deployment's Parallel API key.",
    host: "https://search.parallel.ai",
    path: "/mcp",
    auth: { kind: "deployment-bearer" },
    writeTools: Object.freeze([]),
    readTools: PARALLEL_READ_TOOLS,
    // Search and page reading only: nothing here sends.
    sendTools: Object.freeze([]),
    docsUrl: "https://docs.parallel.ai/integrations/mcp/search-mcp",
  },
  {
    key: "exa",
    title: "Exa Search",
    vendor: "Exa",
    summary:
      "Public-web search and page reading. Free rate-limited access without a key.",
    host: "https://mcp.exa.ai",
    path: "/mcp",
    auth: { kind: "none" },
    writeTools: Object.freeze([]),
    readTools: EXA_READ_TOOLS,
    // Search and page reading only: nothing here sends.
    sendTools: Object.freeze([]),
    docsUrl: "https://exa.ai/docs/reference/exa-mcp",
  },
  {
    key: "exa-authenticated",
    title: "Exa Search (API key)",
    vendor: "Exa",
    summary:
      "Public-web search and page reading using this deployment's Exa API key.",
    host: "https://mcp.exa.ai",
    path: "/mcp",
    // Exa reads its key from `x-api-key`, not from `Authorization`.
    auth: { kind: "deployment-bearer", header: "x-api-key" },
    writeTools: Object.freeze([]),
    readTools: EXA_READ_TOOLS,
    // Search and page reading only: nothing here sends.
    sendTools: Object.freeze([]),
    docsUrl: "https://exa.ai/docs/reference/exa-mcp",
  },
  {
    key: "firecrawl",
    title: "Firecrawl",
    vendor: "Firecrawl",
    summary:
      "Public-web search and page scraping. Free access without a key offers search, scrape and parse.",
    host: "https://mcp.firecrawl.dev",
    path: "/v2/mcp",
    auth: { kind: "none" },
    writeTools: FIRECRAWL_WRITE_TOOLS,
    readTools: FIRECRAWL_READ_TOOLS,
    sendTools: FIRECRAWL_SEND_TOOLS,
    docsUrl: "https://docs.firecrawl.dev/mcp-server",
  },
  {
    key: "firecrawl-authenticated",
    title: "Firecrawl (API key)",
    vendor: "Firecrawl",
    summary:
      "Public-web search and page scraping using this deployment's Firecrawl API key.",
    host: "https://mcp.firecrawl.dev",
    path: "/v2/mcp",
    auth: { kind: "deployment-bearer" },
    writeTools: FIRECRAWL_WRITE_TOOLS,
    readTools: FIRECRAWL_READ_TOOLS,
    sendTools: FIRECRAWL_SEND_TOOLS,
    docsUrl: "https://docs.firecrawl.dev/mcp-server",
  },

  {
    key: "google-drive",
    title: "Google Drive",
    vendor: "Google",
    summary: "Files in the Drive of whoever is asking.",
    /*
     * Google publishes one MCP server per Workspace product, each on its own host: Gmail, Docs,
     * Sheets, Slides, Calendar, Chat and People have their own. Drive is here because it is the one
     * a question about a document needs. Each of the others is a further entry, not a flag on this
     * one, so adding Gmail stays a reviewed decision about Gmail.
     */
    /*
     * The GA REST API, not `drivemcp.googleapis.com`.
     *
     * The MCP server was the original choice and is the better one on paper: vendor-maintained, no
     * Drive-specific code here at all. It is gated behind the Google Workspace Developer Preview
     * Program, and an unenrolled project is refused with `The caller does not have permission` —
     * which describes the project, not the credential, so every check available locally reports a
     * correct setup. Enrolment is a Workspace-account application with a stated turnaround of days.
     *
     * This host has been generally available since 2015. The MCP entry is one line away: set
     * `transport` back to `mcp` and restore the host and path above. Tool names match Google's MCP
     * server exactly, so grants survive the swap in either direction.
     */
    host: "https://www.googleapis.com",
    path: "/drive/v3",
    transport: "google-drive-rest",
    /*
     * The first vendor here that cannot be reached with a token an administrator pastes. Google
     * issues no such token: access is an authorization-code grant belonging to a person. That is
     * not a limitation to work around, it is the property this connector exists for — two people
     * asking the same question should get the answers their own accounts can see.
     */
    auth: {
      kind: "user-oauth",
      authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      revokeUrl: "https://oauth2.googleapis.com/revoke",
      // Read-only, because nothing in this slice writes to anybody's Drive.
      scopes: Object.freeze(["https://www.googleapis.com/auth/drive.readonly"]),
      /*
       * `offline` and `consent` are both load bearing FOR GOOGLE. Without `access_type=offline`
       * Google returns no refresh token; without `prompt=consent` a reconnect returns none either.
       * They are Google parameters, so they live on Google's entry.
       */
      authorizationParams: Object.freeze({
        access_type: "offline",
        prompt: "consent",
      }),
    },
    /*
     * This entry offers no write. The scope above is read-only and the REST adapter is GET-only, so
     * `create_file` and `copy_file`, which this list used to name, were never reachable: it listed
     * writes the connector does not have (D33). The four tools below are the adapter's own list
     * (`google-drive-rest.ts`); everything else is a write by {@link classifyTool}, so a tool added
     * by widening the scope or by switching to Google's MCP server asks until somebody reads it and
     * adds it here.
     */
    writeTools: Object.freeze([]),
    readTools: Object.freeze([
      "search_files",
      "list_recent_files",
      "get_file_metadata",
      "read_file_content",
    ]),
    // The scope and the adapter are read-only, so nothing on this entry sends.
    sendTools: Object.freeze([]),
    docsUrl:
      "https://developers.google.com/workspace/guides/configure-mcp-servers",
  },
  {
    key: GOOGLE_WORKSPACE,
    title: "Gmail and Google Calendar",
    vendor: "Google",
    summary: "Mail and calendar of whoever is asking.",
    /*
     * ONE ENTRY FOR TWO PRODUCTS, on purpose, and not the "each is a further entry" the Drive entry
     * above describes. That was about Google's MCP servers, one host per product. Over REST the two
     * share what matters here, one OAuth client, and two entries on one client are worse than one:
     * Google revokes a person's grant to a client as a whole, so disconnecting Calendar would
     * quietly end Gmail's access too, and a person would consent twice to what reads to them as one
     * question. A brief that says "you have a call at 3 and Ana is waiting on a ship date" needs
     * both anyway.
     */
    /*
     * The bare host, with `/` as the path, because the two APIs live under different prefixes on
     * it: Gmail at `/gmail/v1` and Calendar at `/calendar/v3`. A path naming either one would leave
     * the adapter rewriting it to reach the other. With `/`, the resolved url is the host itself,
     * `hostAdmissible` compares exactly what it always has, and the two prefixes are constants in
     * the adapter, which a caller cannot reach.
     */
    host: "https://www.googleapis.com",
    path: "/",
    transport: "google-workspace-rest",
    auth: {
      kind: "user-oauth",
      authorizationUrl: "https://accounts.google.com/o/oauth2/v2/auth",
      tokenUrl: "https://oauth2.googleapis.com/token",
      revokeUrl: "https://oauth2.googleapis.com/revoke",
      /*
       * Read mail, send mail, organise mail, read the calendar. `gmail.send` can send but not read,
       * trash or label. `gmail.modify` is what labelling, archiving and marking read need (Gmail's
       * `messages.batchModify` takes no narrower one), and it is WIDER than the tools: it would also
       * let a client trash mail, which no tool here does and the adapter cannot be made to. The tools,
       * not the scope, are the boundary, as they are for the app-password entry below
       * (docs/design/mail-organise.md). A person who connected before it was added has not granted it,
       * and the organising tools say so until they connect again. Calendar is read-only because
       * nothing here writes to it.
       */
      scopes: Object.freeze([
        "https://www.googleapis.com/auth/gmail.readonly",
        "https://www.googleapis.com/auth/gmail.send",
        "https://www.googleapis.com/auth/gmail.modify",
        "https://www.googleapis.com/auth/calendar.readonly",
      ]),
      // Load bearing for Google, for the reasons given on the Drive entry.
      authorizationParams: Object.freeze({
        access_type: "offline",
        prompt: "consent",
      }),
    },
    /*
     * BOTH LISTS, so a tool that is on neither is a write. The transport advertises exactly these
     * ten today; an eleventh added to the adapter and forgotten here classifies as a write rather than
     * slipping through as a read, which is the direction a missed entry should fail in. Two writes
     * send mail as the person: `gmail_send_reply` inside a thread, `gmail_send_message` to somebody
     * new. The other five writes organise the mailbox (a label created, labels added or removed,
     * messages archived, messages marked read or unread, messages moved to the Bin, which Gmail keeps
     * for about 30 days and the person can restore; never a permanent deletion) and send nothing, so they are writes and not
     * sends: each asks the person, and none is covered by what covers a send. `gmail_list_labels` only
     * reads. `./mail-organise` names them; a test holds this list to it.
     */
    readTools: Object.freeze([
      "gmail_search_messages",
      "gmail_read_message",
      "calendar_list_events",
      "gmail_list_labels",
      "gmail_list_rules",
    ]),
    writeTools: Object.freeze([
      "gmail_send_reply",
      "gmail_send_message",
      "gmail_create_label",
      "gmail_label_messages",
      "gmail_archive_messages",
      "gmail_mark_messages",
      "gmail_bin_messages",
      "gmail_restore_messages",
      "gmail_spam_messages",
      "gmail_create_rule",
      "gmail_disable_rule",
    ]),
    // Two writes are mail sent as the person: a reply in a thread and a new message. Organising is not.
    sendTools: Object.freeze(["gmail_send_reply", "gmail_send_message"]),
    docsUrl: "https://developers.google.com/workspace/gmail/api/guides",
  },
  {
    key: GOOGLE_APP_PASSWORD,
    title: "Gmail and Google Calendar (app password)",
    vendor: "Google",
    summary:
      "Mail and calendar of whoever is asking, connected with an app password instead of a Google Cloud project.",
    /*
     * THE ROW'S IDENTITY, NOT AN ADDRESS ANYTHING DIALS. This transport speaks IMAP and SMTP to the
     * hosts the `gmail` preset pins (`./mail-presets`) and fetches the calendar only from Google's
     * own address, and it never reads this url: a row edited to say something else reaches nowhere
     * else. It is https because every entry that is not first-party in-process is, and because the
     * address is Google's.
     */
    host: "https://imap.gmail.com",
    path: "/",
    transport: "google-imap",
    auth: Object.freeze({ kind: "user-secret", preset: "gmail" }),
    /*
     * THE SAME ELEVEN TOOLS AS THE ENTRY ABOVE, with the same split, so the approval gate treats
     * `gmail_send_reply` and `gmail_send_message` as writes exactly as it does there, and the five
     * that organise the mailbox as writes that are not sends. Spelled again rather than shared so
     * that nothing about the OAuth entry changes; a test holds the two lists equal.
     *
     * An app password is wider than any OAuth scope: it would let a client read, move, delete and
     * send as the person (the Bin tool copies into the folder the server flags \Trash and does nothing
     * else; nothing expunges). Nothing the vendor does narrows that, so these lists and the transport
     * behind them are the whole boundary, and a tool added to the transport and forgotten here
     * classifies as a write.
     */
    readTools: Object.freeze([
      "gmail_search_messages",
      "gmail_read_message",
      "calendar_list_events",
      "gmail_list_labels",
      "gmail_list_rules",
    ]),
    writeTools: Object.freeze([
      "gmail_send_reply",
      "gmail_send_message",
      "gmail_create_label",
      "gmail_label_messages",
      "gmail_archive_messages",
      "gmail_mark_messages",
      "gmail_bin_messages",
      "gmail_restore_messages",
      "gmail_spam_messages",
      "gmail_create_rule",
      "gmail_disable_rule",
    ]),
    // Two writes are mail sent as the person: a reply in a thread and a new message. Organising is not.
    sendTools: Object.freeze(["gmail_send_reply", "gmail_send_message"]),
    docsUrl: "https://support.google.com/accounts/answer/185833",
  },
  {
    key: "notion",
    title: "Notion",
    vendor: "Notion",
    summary: "Pages and databases of whoever is asking.",
    /*
     * The hosted MCP server Notion runs, on the default MCP transport — the first entry to use
     * it. Drive's REST adapter is a workaround for a preview-gated vendor; Notion's server is
     * generally available, so this entry is the shape the catalogue was designed for.
     */
    host: "https://mcp.notion.com",
    path: "/mcp",
    auth: {
      kind: "user-oauth",
      // From https://mcp.notion.com/.well-known/oauth-authorization-server, verified live.
      authorizationUrl: "https://mcp.notion.com/authorize",
      tokenUrl: "https://mcp.notion.com/token",
      // Notion's published revocation_endpoint IS its token endpoint — not a copy-paste mistake.
      revokeUrl: "https://mcp.notion.com/token",
      /*
       * Notion has no scope strings and no read-only scope: access is per-page, chosen on the
       * consent screen. `writeTools` below plus the action policy are the ENTIRE write barrier —
       * there is no vendor-side scope backing them up.
       */
      scopes: Object.freeze([]),
      clientRegistration: "dynamic",
      registrationUrl: "https://mcp.notion.com/register",
    },
    /*
     * The writing tools as the hosted server advertises them today. Since D33 this list is no longer
     * the barrier: an advertised tool that `readTools` below does not name is a write, so a tool
     * Notion adds, or one missing here, asks the person. Notion's MCP listing carries no per-action
     * effect, so the read list is the only thing that can say a tool only reads.
     */
    writeTools: Object.freeze([
      "notion-convert-page-to-skill",
      "notion-create-attachment",
      "notion-create-comment",
      "notion-create-database",
      "notion-create-file-upload",
      "notion-create-folder",
      "notion-create-pages",
      "notion-create-view",
      "notion-duplicate-page",
      "notion-move-pages",
      "notion-update-data-source",
      "notion-update-folder",
      "notion-update-page",
      "notion-update-view",
    ]),
    /*
     * Only the two reads this repository has evidence for: the recorded Notion fixtures and the
     * tests built on them use `notion-search` and `notion-fetch`. Notion's documentation describes
     * more reads (`notion-get-comments`, `notion-get-users`, `notion-query-data-sources` and so on),
     * but it labels them only by inference from their names, so they ask until the first Refresh
     * tools shows which of them the live server advertises and a person adds them here.
     */
    readTools: Object.freeze(["notion-search", "notion-fetch"]),
    /*
     * One send: a comment tells the people it mentions or the page's followers, so it speaks in the
     * person's name to others. Creating or updating a page is a write that asks and reaches nobody by
     * itself. `notion-create-comment` stays on `writeTools` as well, as every send does.
     */
    sendTools: Object.freeze(["notion-create-comment"]),
    docsUrl: "https://developers.notion.com/guides/mcp/build-mcp-client",
  },
  {
    key: "routines",
    title: "Routines",
    vendor: "OpenBot",
    summary:
      "Standing instructions a Bot runs on a schedule, as whoever scheduled them.",
    /*
     * First-party and in-process: no host to dial, no credential to hold. In the catalogue anyway,
     * because the catalogue is where a deployment decides WHICH Bots may do WHAT — and scheduling
     * future work is a capability an administrator should grant as deliberately as a vendor.
     */
    host: "builtin://routines",
    path: "/",
    transport: "builtin-routines",
    auth: Object.freeze({ kind: "builtin" }),
    writeTools: Object.freeze([
      "create_routine",
      "update_routine",
      "delete_routine",
      "create_trigger",
      "pause_trigger",
      "resume_trigger",
      "delete_trigger",
    ]),
    // The two tools that list and change nothing (`builtin-routines.ts`, `trigger-tools.ts`).
    readTools: Object.freeze(["list_routines", "list_triggers"]),
    // Scheduling a run sends nothing by itself: what the run uses is granted and asked about as ever.
    sendTools: Object.freeze([]),
    docsUrl: "https://github.com/CopilotKit/OpenBot/blob/main/docs/routines.md",
  },
  {
    key: "settings",
    title: "Settings in chat",
    vendor: "OpenBot",
    summary:
      "Lets a Bot change, from chat, the few harmless settings on its list, such as how much it may interrupt you. Each change asks you first and can be undone.",
    /*
     * First-party and in-process, like Routines: no host to dial and no credential to hold. In the
     * catalogue so the person decides which Bots may change a setting from chat, as deliberately as they
     * grant a vendor. The list of settings is the server's own, in settings-in-chat/allow-list.ts.
     */
    host: "builtin://settings",
    path: "/",
    transport: "builtin-settings",
    auth: Object.freeze({ kind: "builtin" }),
    writeTools: Object.freeze(["change_setting"]),
    // Nothing in this connector only reads.
    readTools: Object.freeze([]),
    // `change_setting` changes a setting from the server's own short list, and sends nothing.
    sendTools: Object.freeze([]),
    docsUrl:
      "https://github.com/MarcoDeliaBot/freeduet/blob/main/docs/design/settings-in-chat.md",
  },
]);

/** The environment variable that points {@link GOOGLE_WORKSPACE} at a stand-in for Google. */
export const FAKE_GOOGLE_VARIABLE = "OPENDUET_FAKE_GOOGLE_URL";

/**
 * The origin of a stand-in for Google that this deployment may use instead of Google, or null.
 *
 * WHY THIS EXISTS. Gmail is a restricted scope: Google lets an unverified app consent only for the
 * test users listed on its project, so trying this connector, demoing it, or testing it end to end
 * otherwise needs a Cloud project, a consent screen and somebody's real mailbox. `scripts/fake-google`
 * answers the same requests with an invented one, and this is how a local deployment is pointed at it.
 *
 * WHY IT IS REFUSED IN PRODUCTION. Every address in this file is a reviewed source contract, and
 * this one is not: it comes from the environment. Where it points is where this deployment sends a
 * client secret, people's authorization codes and refresh tokens, and people's replies. On a
 * developer's machine that is the developer's own fake; on a deployed server it is a way to send all
 * of that somewhere nobody reviewed. So it is honoured only when `NODE_ENV` is not `production`, and
 * a production server that has it set says so on startup rather than quietly ignoring it. `NODE_ENV`
 * is trimmed before it is compared, for the reason `isProduction` in `config.ts` gives: a trailing
 * space survives an env file and a hosting dashboard alike.
 *
 * Only an http or https origin with nothing else in it is taken. The fake serves every route at its
 * root, and a path, a query or a credential here would be one more thing to explain on a variable
 * whose job is to be obvious.
 */
export function fakeGoogleOrigin(
  environment: Readonly<Record<string, string | undefined>>,
  warn: (message: string) => void = console.warn,
): string | null {
  const raw = environment[FAKE_GOOGLE_VARIABLE]?.trim();
  if (!raw) return null;

  if (environment.NODE_ENV?.trim() === "production") {
    warn(
      `${FAKE_GOOGLE_VARIABLE} is set and ignored: NODE_ENV is production, and a deployed server talks to Google itself. Gmail and Google Calendar use Google's own addresses.`,
    );
    return null;
  }

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    warn(
      `${FAKE_GOOGLE_VARIABLE} is not a URL, so it is ignored and Gmail and Google Calendar use Google's own addresses.`,
    );
    return null;
  }
  if (
    (url.protocol !== "http:" && url.protocol !== "https:") ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    warn(
      `${FAKE_GOOGLE_VARIABLE} must be an http or https origin with nothing after it, such as http://127.0.0.1:4900, so it is ignored and Gmail and Google Calendar use Google's own addresses.`,
    );
    return null;
  }
  return url.origin;
}

/**
 * The catalogue as this process uses it: the reviewed list, with the Gmail and Calendar entry
 * pointed at a fake Google when {@link fakeGoogleOrigin} allows one.
 *
 * Applied HERE, where an entry is resolved, rather than where Google is dialled, so every consumer
 * agrees about it at once. `hostAdmissible` and `resolveServerUrl` admit the fake's origin because
 * the entry names it, the stored row's url becomes the fake's when the server is enabled, and the
 * connection flow sends people to the fake's consent page and redeems their codes at its token
 * endpoint, because those addresses are the entry's too. Nothing downstream has a second switch to
 * forget. And the reverse holds without the override: the fake's origin is just another address that
 * no entry names, and is refused like one.
 *
 * Only {@link GOOGLE_WORKSPACE}. Drive shares the same Google host and the same kind of client, and
 * stays on Google whatever this says, so turning the fake on cannot quietly redirect anything else.
 */
export function catalogueFor(
  environment: Readonly<Record<string, string | undefined>>,
  warn?: (message: string) => void,
): readonly CatalogueEntry[] {
  const origin = fakeGoogleOrigin(environment, warn);
  if (origin === null) return REVIEWED;
  return Object.freeze(
    REVIEWED.map((entry) =>
      entry.key === GOOGLE_WORKSPACE && entry.auth.kind === "user-oauth"
        ? Object.freeze({
            ...entry,
            host: origin,
            auth: Object.freeze({
              ...entry.auth,
              authorizationUrl: `${origin}/o/oauth2/v2/auth`,
              tokenUrl: `${origin}/token`,
              revokeUrl: `${origin}/revoke`,
            }),
          })
        : entry,
    ),
  );
}

/**
 * Resolved once, at startup, from this process's environment.
 *
 * Except under `bun test`, which sets `NODE_ENV=test` and also loads the developer's own `.env`. A
 * laptop set up to demo against the fake would otherwise run the whole suite against the fake's
 * addresses, and the suite's job is the reviewed catalogue. The override's own tests call
 * {@link catalogueFor} directly, and import this module in a process started with the variable set.
 */
export const CATALOGUE: readonly CatalogueEntry[] =
  process.env.NODE_ENV === "test" ? REVIEWED : catalogueFor(process.env);

const BY_KEY = new Map(CATALOGUE.map((entry) => [entry.key, entry]));

/** Compiled once from the frozen source strings above. Never from anything a caller supplied. */
const PATTERNS = new Map(
  CATALOGUE.filter((entry) => entry.hostPattern !== undefined).map((entry) => [
    entry.key,
    new RegExp(entry.hostPattern as string),
  ]),
);

/**
 * Which kind of credential this entry's server record may be pointed at, or null when it takes none
 * from the caller.
 *
 * Beside the entry rather than at the call site, because it is a property of the vendor's auth and
 * not of the request. `deployment-bearer` is the only kind that means "one token this deployment
 * holds for this server", which is what `mcp` names in the vault. A `user-oauth` server is answered
 * with the asker's own grant and its OAuth client is registered through its own call, which mints
 * the credential itself, so an id offered when the server is added is never the right one whatever
 * kind it names. A server needing no credential takes none.
 */
export function serverCredentialKind(entry: CatalogueEntry): "mcp" | null {
  return entry.auth.kind === "deployment-bearer" ? "mcp" : null;
}

/** The header this entry's deployment token is sent in, when it is not `Authorization`. */
export function tokenHeaderFor(
  entry: CatalogueEntry | null,
): string | undefined {
  return entry?.auth.kind === "deployment-bearer"
    ? entry.auth.header
    : undefined;
}

export function catalogueEntry(key: string): CatalogueEntry | null {
  return BY_KEY.get(key) ?? null;
}

/**
 * Is this host one this entry is allowed to be pointed at?
 *
 * Compares the RAW host string, case-sensitively, and returns false for anything it does not
 * positively recognise. Every branch that cannot prove admissibility returns false rather than
 * falling through, because the failure mode of the opposite arrangement is a deployment reaching an
 * address nobody chose.
 */
export function hostAdmissible(entry: CatalogueEntry, host: string): boolean {
  if (entry.host !== null) return entry.host === host;
  const pattern = PATTERNS.get(entry.key);
  if (!pattern) return false;
  return pattern.test(host);
}

/**
 * The URL this server is reached at, or null if the request is not admissible.
 *
 * `instanceHost` is only consulted for a per-instance vendor, and only after the pattern accepts it.
 * The path is always the catalogue's, never the caller's, so an admissible host cannot reach some
 * other endpoint on the same machine.
 */
export function resolveServerUrl(
  key: string,
  instanceHost?: string,
): { url: string; entry: CatalogueEntry } | null {
  const entry = catalogueEntry(key);
  if (!entry) return null;

  const host = entry.host ?? instanceHost ?? null;
  if (host === null) return null;
  if (!hostAdmissible(entry, host)) return null;

  // The path is joined rather than concatenated blindly so a root path does not produce a double
  // slash, which some servers treat as a different route.
  const path = entry.path === "/" ? "" : entry.path;
  return { url: `${host}${path}`, entry };
}

/**
 * What this tool does, in the only two categories a policy author cares about.
 *
 * A RECORDED EFFECT MAY NARROW WHAT A BOT MAY DO AND MAY NEVER WIDEN IT. That is the criterion the
 * order below is built from, and it is why the reviewed write list is consulted FIRST. Both sources
 * are trusted to make an action a write; only the reviewed one is trusted to make an action a read
 * where the other says write. `writeTools` was read by a person before it shipped. A recorded effect
 * arrives from a vendor listing into a plain `text` column with no check constraint, so it is
 * whatever was last written there, by a refresh or by a hand on a psql prompt. A value in that column
 * therefore cannot take an action off the reviewed list.
 *
 * THREE SOURCES, CONSULTED IN THIS ORDER. Whether the server advertised the name at all: it did not,
 * the name came from a model and the answer is write, and nothing later overrides that. Then the
 * reviewed write list, which settles a name it holds as a write. Then what the vendor recorded, where
 * exactly `read` is a read and every other value it holds — a recorded write, an unrecognised label,
 * a different case, the empty string — is a write. Where the column holds nothing at all the reviewed
 * list finishes the job: an advertised name it declines to call a read is a write.
 *
 * Unknown counts as a write throughout. A server with no catalogue entry behind it is a write unless
 * the vendor recorded a read for that action — there is no reviewed list to consult, so an unlabelled
 * action of theirs has nothing saying it is safe.
 *
 * So there are two ways to earn a read, and both require somebody to have said so. Either the vendor
 * labelled the action a read for a tool a hub hosts (and its name carries no safety word), or a
 * reviewed read list names it. Everything else is a write (D33): an entry's advertised tool that its
 * read list does not name asks, however complete the write list looked.
 */
export function classifyTool(
  entry: CatalogueEntry | null,
  toolName: string,
  advertised: boolean,
  /**
   * What the vendor said about this action when it was listed, or null when nothing did.
   *
   * Consulted AFTER the entry's write list, so it can only agree with review or add to it. It is the
   * only source that can exist for a broker's catalogue — Composio labels every one of Gmail's
   * sixty-three actions, and no reviewed list here could keep pace with several hundred apps that
   * change weekly — so where review said nothing it is the whole answer.
   *
   * PRESENCE, NOT TRUTHINESS, is what makes it consulted, and only the exact string `read` produces a
   * read. A recorded write, an unrecognised value, a different case and the EMPTY STRING are all
   * writes: the empty string is a value the column holds rather than a silence, and reading it as
   * "nothing was recorded" would send an advertised action no reviewed list names down the read
   * branch. Null and undefined are the column saying nothing, and fall through to the reviewed list.
   * So a column somebody typed into by hand, or a label a vendor adds later that this code has never
   * heard of, cannot widen what a Bot may do unasked.
   */
  recorded?: string | null,
): "read" | "write" {
  // A name the server never listed came from a model, and nothing reviewed says it only reads —
  // checked first, so neither later source can rescue a name that was never advertised.
  if (!advertised) return "write";
  // The reviewed list outranks the column, and only in this direction: a name a person reviewed as a
  // write stays a write whatever the listing recorded about it.
  if (entry?.writeTools.includes(toolName)) return "write";
  // D33: an entry names ALL of its reads, so anything else it advertises is a write. This used to
  // hold only for an entry that happened to carry a read list; for the others an advertised name
  // the write list had missed was a read, and ran without asking.
  if (entry && !entry.readTools.includes(toolName)) return "write";
  // Anything the column holds settles the rest. `typeof` rather than truthiness so the empty string
  // is treated as the value it is instead of as an absence of one.
  if (typeof recorded === "string") {
    if (recorded !== "read") return "write";
    // D33: for a tool a hub hosts (no entry) the recorded read is the provider's own word and nothing
    // reviewed backs it. A name that carries the words of a credential, a security setting or money is
    // not taken as a read on that word alone: it is a write, and the built-in safety floor handles it.
    return !entry && toolNameHitsSafetyWords(toolName) ? "write" : "read";
  }
  // A server an administrator added by URL has no reviewed tool catalogue behind it, so nothing here
  // can say a tool of theirs only reads. Everything it offers is a write.
  if (!entry) return "write";
  // Advertised, named by the reviewed read list, and nothing recorded against it.
  return "read";
}

/**
 * Why approving a request cannot give a Bot this tool, so it is the person's own choice in settings.
 *
 * `send` — the entry's own {@link CatalogueEntry.sendTools} names it.
 * `unreviewed` — there is no entry, so no list says what the tool does, and the vendor did not
 * label it a read either. It is treated as a send for this rule, and for this rule only.
 */
export type SettingsOnly = "send" | "unreviewed";

/**
 * Whether approving a request in the inbox may give a Bot this tool: null when it may, and the
 * reason it may not when it may not.
 *
 * DECIDED BY THE MAINTAINER ON 14 NOVEMBER 2026: approving from the inbox NEVER grants a tool that
 * sends. A send is given from the settings page, by the person, and nowhere else. The inbox row
 * says so and links there, and the approve route refuses such a tool when it is called directly,
 * because the row is only a view of what the server decides.
 *
 * WHAT A SEND IS, FROM WHAT THE CODE CAN KNOW AND NEVER FROM A NAME. For a catalogue entry it is a
 * name on the entry's own `sendTools`, written by a person who read the vendor's tools. Nothing
 * here looks for a word like send, post or mail: a tool that is neither a listed read nor a listed
 * send stays what D33 made it, a write that asks, and the inbox still gives it when it is named.
 *
 * AN APP WITH NO ENTRY HAS NO LIST, AND NOBODY CAN SAY WHAT ITS WRITES DO. That is a server an
 * administrator added by URL, and an app a broker hosts. The strict default is the answer for it:
 * only what its vendor labelled a read is given from the inbox, and every other tool is `unreviewed`
 * and goes to settings. The recorded label is read the way {@link classifyTool} reads it, so the
 * exact word `read` and nothing else counts, and a name with the words of a credential, a security
 * setting or money is not taken as a read on that word alone.
 *
 * PURE, AND ONLY EVER NARROWING. It reads no row and grants nothing: a tool it names is simply left
 * out of what a press may give, and the write list, the gate and Full access are not consulted and
 * not changed. A recorded effect cannot take a tool off an entry's send list, as it cannot take one
 * off the write list.
 */
export function settingsOnlyBecause(
  entry: CatalogueEntry | null,
  toolName: string,
  recorded?: string | null,
): SettingsOnly | null {
  if (entry) return entry.sendTools.includes(toolName) ? "send" : null;
  return classifyTool(null, toolName, true, recorded) === "read"
    ? null
    : "unreviewed";
}

/**
 * Words that make a parameter name a credential, wherever they appear in it.
 *
 * A containment test rather than a list of exact names, because the exact-name version of this rule
 * refused `?token=` and accepted `?auth_token=`, `?api_token=`, `?session_token=` and every other
 * spelling one word away. An operator has no way to know which of those the check happens to hold,
 * so a rule that only refuses the names somebody thought of reads as a guard while behaving like a
 * gap.
 *
 * Not shared with `sensitiveKeys` in `audit.ts`: that module reaches the database and this function
 * deliberately imports nothing that does. The two also want different contents, since audit redacts
 * `content`, `prompt` and `result`, which are payload field names and mean nothing here.
 */
const CREDENTIAL_WORDS = [
  "token",
  "secret",
  "password",
  "passwd",
  "passphrase",
  "credential",
  "signature",
  "bearer",
];

/**
 * Names that are a credential on their own but are too short to contain safely.
 *
 * `sig` is the reason this list is separate from the one above: "design" contains it. These are
 * compared whole, so an ordinary word carrying the same three letters is left alone.
 */
const CREDENTIAL_NAMES = new Set([
  "auth",
  "authorization",
  "pass",
  "pwd",
  "sig",
]);

/**
 * Does this parameter name say it holds a credential?
 *
 * Names are compared with their separators dropped, so `api_key`, `apiKey` and `x-api-key` are one
 * question rather than three. A name ending in "key" is a credential and a name merely containing it
 * is not, which is what keeps `keyword` and `monkey` apart; "author" is likewise not "auth".
 *
 * It over-refuses in one direction on purpose. A parameter this rule misreads costs an operator a
 * rename, and one it misses is written to an append-only audit row that cannot be deleted.
 */
function readsAsCredential(name: string): boolean {
  const normalized = name.replaceAll(/[^a-zA-Z0-9]/g, "").toLowerCase();
  if (CREDENTIAL_NAMES.has(normalized) || normalized.endsWith("key")) {
    return true;
  }
  return CREDENTIAL_WORDS.some((word) => normalized.includes(word));
}

/**
 * Is this a URL an administrator may point the deployment at?
 *
 * A curated entry is reviewed in code; this is the other path, and it needs its own floor because
 * "add an MCP server" is otherwise a request-forgery primitive aimed at whatever the server can
 * reach: cloud metadata endpoints, databases on the same network, admin panels bound to localhost.
 * The rules are deliberately blunt.
 *
 * HTTPS only, because the credential is a bearer token and plaintext is not negotiable.
 * No address literals, localhost or internal suffixes, because those point at the deployment rather
 * than a vendor service.
 *
 * This is static URL validation: it checks the literal host string and scheme before storage. DNS
 * resolution and per-request network policy are separate deployment controls.
 */
export function customUrlRefusal(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return "That is not a URL.";
  }

  if (url.protocol !== "https:") {
    return "An MCP server must be reached over https.";
  }

  // Userinfo is not part of the host, so none of the host rules below would look at it, and what is
  // typed here is stored verbatim: addCustomServer writes the string into mcp_servers.url and into
  // the configuration.changed audit payload, whose redaction keys on the field name rather than the
  // value. A secret written this way would sit in the trail in clear text. The refusal deliberately
  // does not echo the URL back.
  if (url.username || url.password) {
    return "Put the credential in the token field rather than in the address.";
  }

  /*
   * The query is the other half of the same hole, and the fragment is the half after that.
   *
   * No host rule below reads either one, and both are stored and audited with the rest of the
   * string, so a token written here is as durable and as readable as one written into the userinfo.
   * The fragment never reaches the server at all, which is why it is not a request-forgery concern
   * and is still a disclosure one: what this rule is about is where the string ends up, not where
   * the request goes.
   *
   * The test is on the parameter name rather than on the presence of a query, because vendors
   * legitimately route and version with parameters. A floor that refused every one of them would be
   * one an operator works around rather than with, and an ordinary `#section` is left alone for the
   * same reason.
   */
  const hash = url.hash.replace(/^#/, "");
  const marker = hash.indexOf("?");
  const fragment =
    marker === -1 ? [hash] : [hash.slice(0, marker), hash.slice(marker + 1)];
  const named = [
    ...url.searchParams.keys(),
    ...fragment.flatMap((part) => [...new URLSearchParams(part).keys()]),
  ];
  if (named.some(readsAsCredential)) {
    return "Put the credential in the token field rather than in the address.";
  }

  // A trailing dot is the root-anchored spelling of the same name and resolves to the same place, so
  // they are stripped here rather than added to each comparison below. Without it "localhost."
  // misses the equality test, "vault.internal." misses the suffix tests, and "database." picks up
  // the dot that the single-label test keys on, so the fully qualified form of every name this
  // function refuses walks straight through it.
  const host = url.hostname.toLowerCase().replace(/\.+$/, "");

  // Bracketed IPv6 arrives with the brackets already stripped by URL, so the colon test catches it.
  if (host.includes(":") || /^[0-9.]+$/.test(host)) {
    return "Give a hostname rather than an IP address.";
  }
  /*
   * The cloud metadata endpoint, by name rather than by luck.
   *
   * `metadata.goog` is Google's own short alias for it, published beside `metadata.google.internal`,
   * and it carries a dot and none of the suffixes below, so it read as an ordinary vendor name. The
   * long spelling was refused only incidentally, by the `.internal` test.
   *
   * Asked of the list browsing already uses rather than a second copy here. That list holds the
   * aliases somebody has already had to think about, including the ones Alibaba and ECS answer on,
   * and a new alias added there should not have to be remembered here as well.
   */
  if (isNeverAllowedHostname(host)) {
    return "That address holds this deployment's own cloud credentials.";
  }
  if (host === "localhost" || host.endsWith(".localhost")) {
    return "That address is local to the deployment.";
  }
  if (
    host.endsWith(".internal") ||
    host.endsWith(".local") ||
    host.endsWith(".localdomain") ||
    // How a Kubernetes service is addressed from inside the cluster. It carries dots and none of
    // the suffixes above, so without this it reads as an ordinary vendor name.
    host.endsWith(".svc") ||
    !host.includes(".")
  ) {
    return "That address is not reachable from outside this network.";
  }

  return null;
}
