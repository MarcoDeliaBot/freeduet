/**
 * The provider cards' sentences (D109, docs/design/engines-three-clicks.md). Pure: no React, no request.
 *
 * What a card CAN do is decided by the service and sent as facts (`forMembers`, `blocked`, `keySaved`); this module only says
 * it in English. The facts that never change (a provider's name, what it is, a suggested model) live here.
 */

import type { MessageId } from "./i18n/catalogs";
import { englishT, type T } from "./i18n/provider";

export type ProviderId =
  | "ollama"
  | "llamacpp"
  | "lmstudio"
  | "freellmapi"
  | "groq"
  | "cerebras"
  | "google"
  | "kilo"
  | "anonrouter"
  | "zai"
  | "mistral"
  | "openrouter"
  | "cloudflare"
  | "anthropic-api"
  | "kimi-api"
  | "mistral-api"
  | "xai"
  | "openai-api"
  | "zai-paid"
  | "google-paid";

export type ProviderTag = "local" | "router" | "free" | "trial" | "paid";

/** D287. What a paid card shows about money (server/src/freeduet/engines-routes.ts, `PaidView`). Numbers and words from closed lists. */
export type PaidView = {
  models: string[];
  currency: string;
  priceReadOn: string | null;
  capMonthly: number | null;
  capDaily: number | null;
  spentMonth: number | null;
  spentToday: number | null;
  unknownTurns: number;
  held: "daily" | "monthly" | "unknown" | null;
  heldUntil: string | null;
  /** The one limit all paid engines share, when another paid engine is on (D287 review). */
  sharedCap: number | null;
  sharedWith: string[];
  sharedByHand: number;
};

/** One card as the server sends it (server/src/freeduet/engines-routes.ts, `ProviderView`). Never a key. */
export type ProviderView = {
  id: ProviderId;
  tag: ProviderTag;
  enabled: boolean;
  baseUrl: string;
  model: string;
  keySaved: boolean;
  needsKey: boolean;
  cloud: boolean;
  forMembers: boolean;
  forAssistants: boolean;
  blocked: "paid" | "trial_needs_card" | "no_price" | null;
  addressFixed: boolean;
  /** D287: set for a paid card that can be switched on (its provider's prices were read); null or absent for every other card. */
  paid?: PaidView | null;
  /** A free cloud engine a member can run on: who may be chosen and who is. Null for every other card. */
  useFor: { available: string[]; chosen: string[] } | null;
};

/** The order of the cards: your own computer first, then the free services, then the ones that cost or need a card. */
export const PROVIDER_ORDER: readonly ProviderId[] = [
  "ollama",
  "llamacpp",
  "lmstudio",
  "freellmapi",
  "groq",
  "google",
  "kilo",
  "anonrouter",
  "zai",
  "mistral",
  "openrouter",
  "cloudflare",
  "cerebras",
  "anthropic-api",
  "kimi-api",
  "mistral-api",
  "xai",
  "openai-api",
  "zai-paid",
  "google-paid",
];

/** A model written in the box before the person chooses one, so the three clicks work. It is a suggestion: Test says if it is wrong. */
export const PROVIDER_TEXT: Record<
  ProviderId,
  {
    name: string;
    /** The English sentence; the page reads `providerBlurb`. */
    blurb: string;
    suggestedModel: string;
    /** An example in the empty address box, for a card with no default address. */
    addressPlaceholder?: string;
  }
> = {
  ollama: {
    name: "Ollama",
    blurb: englishT("engines.providers.blurb.ollama"),
    suggestedModel: "",
  },
  llamacpp: {
    name: "llama.cpp server",
    blurb: englishT("engines.providers.blurb.llamacpp"),
    suggestedModel: "",
  },
  lmstudio: {
    name: "LM Studio",
    blurb: englishT("engines.providers.blurb.lmstudio"),
    suggestedModel: "",
  },
  freellmapi: {
    name: "FreeLLMAPI (router on your computer)",
    blurb: englishT("engines.providers.blurb.freellmapi"),
    suggestedModel: "auto",
    addressPlaceholder: "http://localhost:3002/v1",
  },
  groq: {
    name: "Groq",
    blurb: englishT("engines.providers.blurb.groq"),
    suggestedModel: "llama-3.1-8b-instant",
  },
  google: {
    name: "Google AI Studio",
    blurb: englishT("engines.providers.blurb.google"),
    suggestedModel: "gemini-3.8-flash",
  },
  kilo: {
    name: "Kilo Gateway",
    blurb: englishT("engines.providers.blurb.kilo"),
    suggestedModel: "kilo-auto/free",
  },
  anonrouter: {
    name: "AnonRouter",
    blurb: englishT("engines.providers.blurb.anonrouter"),
    suggestedModel: "",
  },
  zai: {
    name: "Z.ai (GLM)",
    blurb: englishT("engines.providers.blurb.zai"),
    suggestedModel: "glm-4.7-flash",
  },
  mistral: {
    name: "Mistral",
    blurb: englishT("engines.providers.blurb.mistral"),
    suggestedModel: "mistral-small-latest",
  },
  openrouter: {
    name: "OpenRouter",
    blurb: englishT("engines.providers.blurb.openrouter"),
    suggestedModel: "openrouter/free",
  },
  cloudflare: {
    name: "Cloudflare Workers AI",
    blurb: englishT("engines.providers.blurb.cloudflare"),
    suggestedModel: "@cf/meta/llama-3.1-8b-instruct",
  },
  cerebras: {
    name: "Cerebras",
    blurb: englishT("engines.providers.blurb.cerebras"),
    suggestedModel: "",
  },
  "anthropic-api": {
    name: "Anthropic API",
    blurb: englishT("engines.providers.blurb.anthropic-api"),
    suggestedModel: "",
  },
  // D299: Kimi (Moonshot), built blocked; D303 opened it for kimi-k3, the one model with a price row.
  "kimi-api": {
    name: "Kimi (Moonshot)",
    blurb: englishT("engines.providers.blurb.kimi-api"),
    suggestedModel: "",
  },
  // D398: Mistral 5 Nano and Flash through the paid API, two models with a price row.
  "mistral-api": {
    name: "Mistral (paid models)",
    blurb: englishT("engines.providers.blurb.mistral-api"),
    suggestedModel: "",
  },
  // D286: paid API credits, shown and blocked until FreeDuet can hold them to the person's cap.
  xai: {
    name: "Grok (xAI)",
    blurb: englishT("engines.providers.blurb.xai"),
    suggestedModel: "",
  },
  "openai-api": {
    name: "OpenAI API",
    blurb: englishT("engines.providers.blurb.openai-api"),
    suggestedModel: "",
  },
  "zai-paid": {
    name: "Z.ai (paid models)",
    blurb: englishT("engines.providers.blurb.zai-paid"),
    suggestedModel: "",
  },
  "google-paid": {
    name: "Google AI (paid)",
    blurb: englishT("engines.providers.blurb.google-paid"),
    suggestedModel: "",
  },
};

/** A provider's one-line description in the app's language. Its name is a product name and is never translated. */
export function providerBlurb(id: ProviderId, t: T = englishT): string {
  return t(`engines.providers.blurb.${id}`);
}

const TAG_IDS: Record<ProviderTag, MessageId> = {
  local: "engines.providers.tag.local",
  router: "engines.providers.tag.router",
  free: "engines.providers.tag.free",
  trial: "engines.providers.tag.trial",
  paid: "engines.providers.tag.paid",
};
const TAG_TONES: Record<ProviderTag, "green" | "blue" | "amber" | "neutral"> = {
  local: "green",
  router: "amber",
  free: "blue",
  trial: "amber",
  paid: "neutral",
};

export const TAG_TEXT = Object.fromEntries(
  (Object.keys(TAG_IDS) as ProviderTag[]).map((tag) => [
    tag,
    { label: englishT(TAG_IDS[tag]), tone: TAG_TONES[tag] },
  ]),
) as Record<
  ProviderTag,
  { label: string; tone: "green" | "blue" | "amber" | "neutral" }
>;

/** A tag's word and tone in the app's language. */
export function tagText(
  tag: ProviderTag,
  t: T = englishT,
): { label: string; tone: "green" | "blue" | "amber" | "neutral" } {
  return { label: t(TAG_IDS[tag]), tone: TAG_TONES[tag] };
}

export const PROVIDERS_TITLE = englishT("engines.providers.title");
export const PROVIDERS_DESCRIPTION = englishT("engines.providers.description");
export const CLOUD_WARNING = englishT("engines.providers.cloudWarning");
/** D113: under the FreeLLMAPI card. The router passes what it is sent on to the free providers the person enabled inside it. */
export const ROUTER_WARNING = englishT("engines.providers.routerWarning");
export const ROUTER_ADVANCED_NOTE = englishT(
  "engines.providers.routerAdvanced",
);
export const ROUTER_ADDRESS_NOTE = englishT("engines.providers.routerAddress");
export const LABELS = {
  address: englishT("engines.providers.address"),
  model: englishT("admin.credentials.model"),
  key: englishT("triggers.key"),
  loadList: englishT("engines.providers.loadList"),
  save: englishT("settings.save"),
  saveSettings: englishT("engines.providers.saveSettings"),
  remove: englishT("admin.boundaries.remove"),
  test: englishT("engines.providers.test"),
} as const;
/** D116: under the OpenRouter model choice. One line: the free list changes often, and a free service may keep what it is sent (D101). */
export const FREE_MODELS_NOTE = englishT("engines.providers.freeModelsNote");
export const FREE_MODELS_LOADING = englishT(
  "engines.providers.freeModelsLoading",
);
/** Where the list came from, when it is not a fresh one. The router `openrouter/free` is always in it. */
export function freeModelsSourceText(
  source: string,
  t: T = englishT,
): string | null {
  if (source === "stale") return t("engines.providers.freeModelsStale");
  if (source === "fallback") return t("engines.providers.freeModelsFallback");
  return null;
}
export const FREE_ROUTER_LABEL = englishT("engines.providers.freeRouterLabel");
export const KEY_SAVED = englishT("engines.providers.keySaved");
export const KEY_PLACEHOLDER = englishT("engines.providers.keyPlaceholder");
export const NOT_ON_YET_KEY = englishT("engines.providers.notOnKey");
export const NOT_ON_YET_SETTINGS = englishT("engines.providers.notOnSettings");
export const SETTINGS_SAVED = englishT("engines.providers.settingsSaved");
export const KEY_REMOVED = englishT("engines.providers.keyRemoved");
export const LOCKED_OWN_FILE = englishT("engines.providers.lockedOwnFile");

/** What the card says about who can use it. Members run only on Claude Code and on Anthropic-format engines today. */
export function usersText(
  card: Pick<ProviderView, "blocked" | "forMembers" | "forAssistants">,
  t: T = englishT,
): string {
  if (card.blocked === "paid") return t("engines.providers.users.paid");
  if (card.blocked === "no_price") return t("engines.providers.users.noPrice");
  if (card.blocked === "trial_needs_card")
    return t("engines.providers.users.trial");
  if (card.forMembers) return t("engines.providers.users.members");
  return t("engines.providers.users.notYet");
}

/** The outcome of Test or Load list, in one sentence, from the closed list the server sends. Never the key, a number or the provider's own words. */
export function checkText(code: string, t: T = englishT): string {
  switch (code) {
    case "ok":
      return t("engines.providers.check.ok");
    case "key_rejected":
      return t("engines.providers.check.key_rejected");
    case "model_missing":
      return t("engines.providers.check.model_missing");
    case "rate_limited":
      return t("engines.providers.check.rate_limited");
    case "busy":
      return t("engines.providers.check.busy");
    default:
      return t("engines.providers.check.other");
  }
}

/**
 * D276. Every refusal a card change can get from the service, one word each (the closed list of `PANEL_SENTENCES` in
 * engines-routes.ts), as a text in the person's language. Null for a word not in the list: the card then says its own fallback.
 */
const REFUSALS = {
  paid: "engines.providers.refusal.paid",
  cap_first: "engines.providers.refusal.cap_first",
  cap_shape: "engines.providers.refusal.cap_shape",
  model_no_price: "engines.providers.refusal.model_no_price",
  paid_not_ready: "engines.providers.refusal.paid_not_ready",
  cap_replace: "engines.providers.refusal.cap_replace",
  no_price: "engines.providers.refusal.no_price",
  paid_card: "engines.providers.refusal.paid_card",
  not_paid_card: "engines.providers.refusal.invalid",
  trial_needs_card: "engines.providers.refusal.trial_needs_card",
  key_first: "engines.providers.refusal.key_first",
  address_host: "engines.providers.refusal.address_host",
  members_shape: "engines.providers.refusal.members_shape",
  switch_on_first: "engines.providers.refusal.switch_on_first",
  model_first: "engines.providers.refusal.model_first",
  address_first: "engines.providers.refusal.address_first",
  address_shape: "engines.providers.refusal.address_shape",
  address_fixed: "engines.providers.refusal.address_fixed",
  model_shape: "engines.providers.refusal.model_shape",
  model_not_free: "engines.providers.refusal.model_not_free",
  model_not_listed_free: "engines.providers.refusal.model_not_listed_free",
  model_not_flash: "engines.providers.refusal.model_not_flash",
  key_shape: "engines.providers.refusal.key_shape",
  no_key_needed: "engines.providers.refusal.no_key_needed",
  file_is_yours: "engines.providers.refusal.file_is_yours",
  unknown_provider: "engines.providers.refusal.unknown_provider",
  invalid: "engines.providers.refusal.invalid",
  enabled_shape: "engines.providers.refusal.invalid",
  file_unreadable: "engines.providers.refusal.file_unreadable",
  file_not_written: "engines.providers.refusal.file_not_written",
  no_audit: "engines.providers.refusal.no_audit",
  unreachable: "engines.providers.refusal.unreachable",
} as const;

export function refusalText(code: string, t: T = englishT): string | null {
  return Object.hasOwn(REFUSALS, code)
    ? t(REFUSALS[code as keyof typeof REFUSALS])
    : null;
}

export const FREE_NOTE = englishT("engines.providers.freeNote");
/** D273: under the Google AI Studio card only. */
export const GOOGLE_DATA_NOTE = englishT("engines.providers.googleData");
/** D273 phase 2: under the Kilo Gateway and Z.ai cards only. */
export const KILO_DATA_NOTE = englishT("engines.providers.kiloData");
export const ZAI_DATA_NOTE = englishT("engines.providers.zaiData");
export const USE_FOR_TITLE = englishT("engines.providers.useFor");
export const USE_FOR_NONE = englishT("engines.providers.useForNone");

/** What a ticked member sends to a free cloud service. Only the two members whose work is mail or bookings say more. */
export function warningFor(memberId: string, t: T = englishT): string | null {
  if (memberId === "inbox") return t("engines.providers.warn.inbox");
  if (memberId === "concierge") return t("engines.providers.warn.concierge");
  return null;
}

export function modelsLoadedText(count: number, t: T = englishT): string {
  return count === 0
    ? t("engines.providers.modelsEmpty")
    : t("engines.providers.modelsLoaded", { count });
}

export function cardLabel(name: string, what: string): string {
  return `${name}: ${what}`;
}
