/**
 * "Connect your AI", phase 1 (D285, docs/design/connect-your-ai.md sections 3, 4 and 10): the seven tiles of the first-start page,
 * and the small pure rules the page needs. No React and no request here, so each rule is tested on its own.
 *
 * What the page writes, it writes through the Engines page's own routes (`/api/freeduet/engines/providers/...`, D109, D112,
 * D115), so the same guards (D106: the administrator at the computer, or a live computer pairing) decide who may. Nothing in
 * this file handles a key, a code or a sign-in: phase 1 has no sign-in code.
 */

import type { ProviderId } from "./engines-providers-text";
import type { MessageId } from "./i18n/catalogs";
import type { T } from "./i18n/provider";

export const CONNECT_PATH = "/settings/connect";

export type TileId =
  | "claude"
  | "chatgpt"
  | "gemini"
  | "grok"
  | "glm"
  | "free"
  | "look";

export type TileTag = "plan" | "key" | "free" | "try";

/** How a tile counts what the person does: clicks (typing and pasting are not clicks), or that it cannot be done yet. */
export type TileCount =
  | { kind: "clicks"; n: number }
  | { kind: "clicksPaste"; n: number }
  | { kind: "clicksTerminal"; n: number }
  | { kind: "one" }
  | { kind: "soon" }
  | { kind: "elsewhere" };

export type Tile = {
  id: TileId;
  tag: TileTag;
  /** A product's name is never translated, so it is written here; the two tiles that are sentences read the catalogue. */
  product?: string;
  name?: MessageId;
  line: MessageId;
  count: TileCount;
};

/**
 * The seven tiles, in the order of the approved preview. The counts are the real ones of what is built, counted from the open
 * page as D125 counts (a click on the tile is the first): Claude is still Claude's own sign-in in a terminal (design section 4's
 * "no paste" flow is phase 3), so it is four clicks and a terminal, not three; ChatGPT, Grok and "Look around first" cannot be done yet, and say so (D286, D287: Grok's key card is a paid card with a monthly cap, shown on the Engines page; "Look around first" is not built).
 */
export const TILES: readonly Tile[] = [
  {
    id: "claude",
    tag: "plan",
    product: "Claude",
    line: "connect.claude.line",
    count: { kind: "clicksTerminal", n: 4 },
  },
  {
    id: "chatgpt",
    tag: "plan",
    product: "ChatGPT",
    line: "connect.chatgpt.line",
    count: { kind: "soon" },
  },
  {
    id: "gemini",
    tag: "key",
    product: "Gemini",
    line: "connect.gemini.line",
    count: { kind: "clicksPaste", n: 3 },
  },
  {
    id: "grok",
    tag: "key",
    product: "Grok",
    line: "connect.grok.line",
    count: { kind: "elsewhere" },
  },
  {
    id: "glm",
    tag: "key",
    product: "GLM",
    line: "connect.glm.line",
    count: { kind: "clicksPaste", n: 2 },
  },
  {
    id: "free",
    tag: "free",
    name: "connect.free.name",
    line: "connect.free.line",
    count: { kind: "clicks", n: 2 },
  },
  {
    id: "look",
    tag: "try",
    name: "connect.look.name",
    line: "connect.look.line",
    count: { kind: "soon" },
  },
];

const TAG_IDS: Record<TileTag, MessageId> = {
  plan: "connect.tag.plan",
  key: "connect.tag.key",
  free: "connect.tag.free",
  try: "connect.tag.try",
};

/** The tile's name: a product's own name, or the catalogue's sentence for "I have none" and "Look around first". */
export function tileName(tile: Tile, t: T): string {
  return tile.product ?? (tile.name ? t(tile.name) : tile.id);
}

export function tagLabel(tag: TileTag, t: T): string {
  return t(TAG_IDS[tag]);
}

export function countLabel(count: TileCount, t: T): string {
  switch (count.kind) {
    case "clicks":
      return t("connect.count.clicks", { n: count.n });
    case "clicksPaste":
      return t("connect.count.clicksPaste", { n: count.n });
    case "clicksTerminal":
      return t("connect.count.clicksTerminal", { n: count.n });
    case "one":
      return t("connect.count.one");
    case "soon":
      return t("connect.count.soon");
    case "elsewhere":
      return t("connect.count.elsewhere");
  }
}

/** The key page of each provider the page opens in a new tab. The page opens it; it never reads it. */
export const KEY_PAGES = {
  google: "https://aistudio.google.com/apikey",
  zai: "https://z.ai/manage-apikey/apikey-list",
  openrouter: "https://openrouter.ai/keys",
  ollama: "https://ollama.com/download",
} as const;

/** The model written when the key is saved, so the switch can be turned on with no second box. Test says if it is wrong. */
export const KEY_MODELS: Partial<Record<ProviderId, string>> = {
  google: "gemini-3.8-flash",
  zai: "glm-4.7-flash",
  openrouter: "openrouter/free",
};

export type OllamaLook =
  | { state: "found"; model: string }
  | { state: "no_model" }
  | { state: "missing" };

/** What `POST /providers/ollama/models` said, as one of three states. Anything that is not a clear list is "missing". */
export function ollamaLook(status: number, body: unknown): OllamaLook {
  if (status !== 200 || !body || typeof body !== "object")
    return { state: "missing" };
  const raw = body as { ok?: unknown; models?: unknown };
  if (raw.ok !== true) return { state: "missing" };
  const models = Array.isArray(raw.models)
    ? raw.models.filter((name): name is string => typeof name === "string")
    : [];
  return models.length > 0
    ? { state: "found", model: models[0] }
    : { state: "no_model" };
}
