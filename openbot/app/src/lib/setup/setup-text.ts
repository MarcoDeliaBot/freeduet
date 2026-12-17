import type { MessageId } from "@/freeduet/i18n/catalogs";
import type { T } from "@/freeduet/i18n/provider";
import type { SetupRow } from "@/lib/setup/queries";

/**
 * The setup checklist's row texts in the person's language (D387).
 *
 * The server writes each row's title, sentence and page label in English (server/src/openduet/setup.ts). The browser
 * knows each sentence it can say, and says it through the catalogues. A sentence it does not know is shown as the server
 * wrote it, so a new server sentence is never lost, only English until it is added here and to the catalogues.
 */

/** Each sentence the server writes, with its catalogue id and the names of its `{placeholders}`, in order. */
const SENTENCES: ReadonlyArray<
  readonly [MessageId, string, readonly string[]]
> = [
  ["setup.s.notChecked", "Set up, not checked yet.", []],
  ["setup.s.adminSets", "Your admin sets this up.", []],
  [
    "setup.s.intelReady",
    "Keeps your conversations and what {product} remembers.",
    ["product"],
  ],
  ["setup.s.off", "Off.", []],
  [
    "setup.s.intelOff",
    "{product} keeps your conversations and what it remembers on its own server.",
    ["product"],
  ],
  [
    "setup.s.intelUnreachable",
    "{product} couldn't reach Intelligence, so conversations and memory may fail.",
    ["product"],
  ],
  [
    "setup.s.intelRetry",
    "Check again in a moment, or check its address and key.",
    [],
  ],
  ["setup.s.modelReady", "Lets {product} answer you.", ["product"]],
  [
    "setup.s.modelNoKey",
    "Without a model key, {product} can't answer.",
    ["product"],
  ],
  [
    "setup.s.modelRefusedKey",
    "{provider} refused the model key, so {product} can't answer.",
    ["provider", "product"],
  ],
  [
    "setup.s.modelRefusedModel",
    "The model key can't use {model}, so {product} can't answer.",
    ["model", "product"],
  ],
  ["setup.s.keySet", "Key set.", []],
  [
    "setup.s.customEndpoint",
    "It uses a custom endpoint, which {product} can't check.",
    ["product"],
  ],
  ["setup.s.keySetNotChecked", "Key set, not checked yet.", []],
  ["setup.s.checkToAsk", "Check again to ask {provider}.", ["provider"]],
  ["setup.s.googleReady", "People can connect Gmail and Google Calendar.", []],
  [
    "setup.s.googleGap",
    "Without it, nobody can connect Gmail or Google Calendar.",
    [],
  ],
  [
    "setup.s.gmailReady",
    "{product} can read your mail and calendar.",
    ["product"],
  ],
  ["setup.s.gmailReconnect", "Your connection needs reconnecting.", []],
  [
    "setup.s.gmailUntil",
    "Until then, it can't read your mail or calendar.",
    [],
  ],
  [
    "setup.s.gmailWithout",
    "Without it, {product} can't read your mail or calendar.",
    ["product"],
  ],
  ["setup.s.googleFirstAdmin", "Set up Google apps first.", []],
  ["setup.s.googleFirstMember", "Your admin has to set up Google first.", []],
  [
    "setup.s.gmailNotGranted",
    "{product} hasn't been given Gmail and Calendar yet.",
    ["product"],
  ],
  ["setup.s.adminHasToGive", "Your admin has to give it.", []],
  ["setup.s.sharedNeedsAdmin", "Its shared account needs an admin.", []],
  ["setup.s.adminHasToSet", "Your admin has to set this up.", []],
  [
    "setup.s.compBrowserOnlyReady",
    "Members have browser-only computers: they can browse the web and work with files, with no shell on this PC.",
    [],
  ],
  ["setup.s.compReady", "Bots can browse the web and work with files.", []],
  [
    "setup.s.compStarts",
    "Each Bot's computer starts the first time it's needed.",
    [],
  ],
  [
    "setup.s.compNone",
    "This version of FreeDuet has no computer for the team yet, so members can't browse the web or work with files.",
    [],
  ],
  [
    "setup.s.compGap",
    "Without it, Bots can't browse the web or work with files.",
    [],
  ],
  [
    "setup.s.compBrowserOnly",
    "Members have browser-only computers, with no shell on this PC.",
    [],
  ],
  [
    "setup.s.compNoAnswer",
    "Set up, but the computer service didn't answer.",
    [],
  ],
  [
    "setup.s.compCauses",
    "It may not be running, the network between the containers may be down, or its address or token may be wrong.",
    [],
  ],
  [
    "setup.s.appsReady",
    "People can connect apps beyond Gmail and Calendar.",
    [],
  ],
  [
    "setup.s.appsGap",
    "Without it, people can connect only the apps an admin adds.",
    [],
  ],
  [
    "setup.s.chatReady",
    "People can talk to {product} in Slack and Microsoft Teams.",
    ["product"],
  ],
  [
    "setup.s.chatGap",
    "Without it, people can talk to {product} only here.",
    ["product"],
  ],
];

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const MATCHERS = SENTENCES.map(([id, english, names]) => ({
  id,
  names,
  pattern: new RegExp(
    `^${escapeRegExp(english).replace(/\\\{\w+\\\}/g, "(.+?)")}$`,
  ),
}));

/** One sentence in the person's language, or null when it is not one the server is known to write. */
function sentenceIn(sentence: string, t: T): string | null {
  for (const { id, names, pattern } of MATCHERS) {
    const found = pattern.exec(sentence);
    if (!found) continue;
    const values: Record<string, string> = {};
    names.forEach((name, index) => {
      values[name] = found[index + 1] ?? "";
    });
    return t(id, values);
  }
  return null;
}

/**
 * A row's sentence in the person's language. The server joins its sentences with one space, so the text is read one sentence
 * at a time; if any sentence is unknown the whole text stays as the server wrote it.
 */
export function setupDetailText(detail: string, t: T): string {
  const parts = detail.split(/(?<=[.!?])\s+/);
  const said: string[] = [];
  for (const part of parts) {
    const own = sentenceIn(part, t);
    if (own === null) return detail;
    said.push(own);
  }
  return said.join(" ");
}

/** A row's title: the id says which one it is, so the title is the catalogue's. Intelligence is a product name and a row the browser adds has its own title: both keep it. */
export function setupTitleText(
  row: Pick<SetupRow, "id" | "title">,
  t: T,
): string {
  switch (row.id) {
    case "model":
      return t("setup.title.model");
    case "google":
      return t("setup.title.google");
    case "gmail":
      return t("setup.title.gmail");
    case "computer":
      return t("setup.title.computer");
    case "apps":
      return t("setup.title.apps");
    case "chat":
      return t("setup.title.chat");
    default:
      return row.title;
  }
}

/** A page link's label ("Gmail and Google Calendar", "Credentials", "<product>'s Gmail and Calendar tools"). */
export function setupLabelText(label: string, t: T): string {
  if (label === "Gmail and Google Calendar") return t("setup.label.google");
  if (label === "Credentials") return t("setup.label.credentials");
  const tools = /^(.+?)'s Gmail and Calendar tools$/.exec(label);
  return tools
    ? t("setup.label.gmailTools", { product: tools[1] ?? "" })
    : label;
}
