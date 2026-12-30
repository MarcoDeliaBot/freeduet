/**
 * The address behind a link a person sees, written after its words (D468).
 *
 * An address is the sender's text like any other. It is written as a browser would open it, with no
 * name or password in it and nothing that could pass for a line or a mark of the reader's, so that it
 * stays data: nothing here opens it.
 */
import { getPublicSuffix } from "tldts";
import { cutAt } from "../well-formed";
import { plainAddress } from "./mail-address";

/** The longest address written; a longer one ends in `…`. */
export const LINK_ADDRESS_CHARS = 200;
/** What all the addresses of one mail may add, apart from the room of its text. */
export const LINKS_CHARS = 3_000;
/** An `href` this long was cut on the way in, and what is left may name another place. */
const HREF_CHARS = 2_000;
const HOST_CHARS = 100;

export type Target = {
  /** The whole address, to compare by. */
  full: string;
  /** As it is written: cut when long. */
  written: string;
  /** The host of a web address, or the address of a `mailto:`. */
  site: string;
  mail: boolean;
};

const encoded = (address: string) =>
  address.replace(/[<>"`\s\p{Cc}]|[^\x20-\x7e]/gu, (char) =>
    encodeURIComponent(char),
  );

/** Cut with a mark, and never inside the host of a web address: its end says whose it is. */
function shorten(full: string, url: URL): string {
  if (full.length <= LINK_ADDRESS_CHARS) return full;
  const host = url.host;
  if (host.length > HOST_CHARS)
    return `${url.protocol}//…${host.slice(-HOST_CHARS)}/…`;
  return `${full.slice(0, LINK_ADDRESS_CHARS)}…`;
}

/** What an `href` opens, or `null` for anything but a web address or a plain `mailto:`. */
export function targetOf(href: string): Target | null {
  if (href.length >= HREF_CHARS) return null;
  let url: URL;
  try {
    // No base: a relative address has nowhere to lead from in a mail.
    url = new URL(href.replace(/\p{Surrogate}/gu, ""));
  } catch {
    return null;
  }
  if (url.protocol === "mailto:") {
    // The address alone: a subject or a body in the link would be the sender's words to the member.
    let address: string | null = null;
    try {
      address = plainAddress(decodeURIComponent(url.pathname));
    } catch {
      return null;
    }
    if (!address) return null;
    const full = `mailto:${address}`;
    return { full, written: full, site: address, mail: true };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  url.username = "";
  url.password = "";
  const full = encoded(url.href);
  return {
    full,
    written: shorten(full, url),
    site: url.hostname,
    mail: false,
  };
}

/** An address as it is compared, however it was written; `null` when it is not one. */
export function sameForm(address: string): string | null {
  const full = targetOf(
    /^www\./i.test(address) ? `https://${address}` : address,
  )?.full;
  return full?.replace(/^http:\/\//, "https://").replace(/\/$/, "") ?? null;
}

/* What ends a name of a site often enough that words ending in it are read as one. */
const ENDINGS = new Set(
  "com net org it de fr es uk eu io co ai app info biz gov edu example test ch at nl be pt pl us ru cn in br jp au ca se no dk ie me tv shop online site xyz top bank pay dev".split(
    " ",
  ),
);
/** A run that could be an address: a scheme, or names joined by dots, with what may follow. */
const CANDIDATE = /[^\s<>()[\]{}"'“”«»,;|]+/gu;
const DOMAIN = /^(?:[\p{L}\p{N}_-]+\.)+\p{L}{2,24}$/u;

const hostOf = (name: string): string | null => {
  try {
    return new URL(`http://${name}`).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
};

/* Product names written like hosts, on the pages of the one who makes them. */
const PRODUCTS = new Set(["ASP.NET", "ADO.NET", "VB.NET"]);
/* Names under which others get names of their own, that the public list does not have. */
const ALSO_SHARED = new Set(
  "sharepoint.com onmicrosoft.com wordpress.com".split(" "),
);

/** Whether the names under this one belong to whoever takes them, as under `co.uk` or `github.io`. */
const shared = (host: string) =>
  ALSO_SHARED.has(host) ||
  getPublicSuffix(host, { allowPrivateDomains: true }) === host;

const under = (host: string, parent: string) =>
  host.endsWith(`.${parent}`) && !shared(parent);

/**
 * Whether what the words name stands for the host a link opens: that host, or one under it. A name
 * with neither a scheme nor `www` is often only a name, so it may also be a part of the named one,
 * `example.co` may be `example.co.uk`, and a product may be on its maker's pages.
 */
function standsFor(claim: Claim, host: string): boolean {
  if (claim.site === host || under(host, claim.site)) return true;
  if (!claim.bare) return false;
  if (under(claim.site, host)) return true;
  const country = /\.[a-z]{2}$/.exec(host)?.[0];
  if (country && claim.site.endsWith(".co") && shared(`co${country}`)) {
    const before = host.slice(0, -country.length);
    if (before === claim.site || under(before, claim.site)) return true;
  }
  return (
    PRODUCTS.has(claim.shown) &&
    (host === "microsoft.com" || under(host, "microsoft.com"))
  );
}

type Claim = {
  shown: string;
  site: string;
  /** Written with neither a scheme nor `www`: a name such as this is often only a name. */
  bare: boolean;
};

/** What in a link's words reads as an address: what a person would think the link is. */
function* claims(words: string): Generator<Claim> {
  for (const [run] of cutAt(words, 500).matchAll(CANDIDATE)) {
    const token = run.replace(/[.:!?]+$/, "");
    const scheme = /^https?:\/\//i.test(token);
    const bare = !scheme && !/^www\./i.test(token);
    const rest = token.replace(/^https?:\/\/|^mailto:/i, "");
    const name = rest.split(/[/?#:\\]/, 1)[0] ?? "";
    if (name.includes("@")) {
      const address = plainAddress(rest);
      if (address) yield { shown: token, site: address, bare };
      // A name before an `@` in a web address hides where it leads.
      else if (scheme) yield { shown: token, site: "", bare };
      continue;
    }
    const ending = name.slice(name.lastIndexOf(".") + 1).toLowerCase();
    if (!DOMAIN.test(name)) continue;
    if (bare && !ENDINGS.has(ending)) continue;
    const site = hostOf(name);
    if (site) yield { shown: token, site, bare };
  }
}

/**
 * What is written after a link's words. Nothing when the words are the address itself; a warning in
 * plain words when they read as another address than the one behind them.
 */
export function afterLink(text: string, target: Target): string {
  // A browser takes these for the dot of an address too.
  const words = text.replace(/[\u3002\uff0e\uff61]/g, ".");
  const written = `<${target.written}>`;
  const bare = words.trim().replace(/[.,;:!?]+$/, "");
  const scheme = /^https?:\/\/|^www\./i.test(bare);
  // Words with an `@` are not the web address itself, whatever a browser makes of them.
  const twice = target.mail
    ? `mailto:${bare.toLowerCase()}` === target.full
    : !bare.includes("@") &&
      sameForm(scheme ? bare : `https://${bare}`) === sameForm(target.full);
  if (bare && twice) return "";
  const site = target.site.replace(/^www\./, "");
  for (const claim of claims(words)) {
    // A mail address is compared whole; a site's name, with the host that is opened.
    const same = claim.site.includes("@")
      ? claim.site === site
      : target.mail
        ? claim.bare && standsFor(claim, site.slice(site.lastIndexOf("@") + 1))
        : standsFor(claim, site);
    if (!same)
      return `${written} (this link goes to ${site.slice(-HOST_CHARS)}, not to ${cutAt(claim.shown, HOST_CHARS)})`;
  }
  return written;
}
