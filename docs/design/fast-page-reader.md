# A fast page reader as a read-only engine (D461, roadmap row 266)

Status: a proposal for the maintainer. No product code. The trial of D156 was run on 29 December 2026.

The candidate is [Obscura](https://github.com/h4ckf0r0day/obscura), a headless browser written in Rust. The question is whether
`computer_read_pages` should offer it as one more read-only engine, beside Firefox and WebKit.

**Recommendation: wait.** It is lighter than Chromium, but as built it tells sites it is Google Chrome, and our network
check refuses it.

## Built so far

Nothing in the product. What follows is what one trial measured and read.

### What was run

- The release archive was not downloaded: the session's GitHub access refused the repository (HTTP 403 on the releases
  list), and no other route was tried. So no published checksum was checked.
- Built instead from commit `d7f03a4` of the main branch (not a release tag), `--profile release-dist --locked`, without
  the `stealth` feature. Two variants: with `render` (layout and screenshots) and without.
- Run as an unprivileged user with a clean environment, in a network namespace with loopback only (with extra local
  addresses for the safety tests), a 3 GB memory cap and time limits. Pages were made for the trial.

### Licences

| Part | Licence | Note |
|---|---|---|
| The project | Apache-2.0 | |
| Rust crates of the build (396 with `render`, build dependencies included) | Mostly MIT or Apache-2.0 | No AGPL. MPL-2.0: `cssparser`, `cssparser-macros`, `selectors`, `dtoa-short`, `cooked-waker`. `self_cell` offers GPL-2.0 as an alternative to Apache-2.0 |
| `vendor/` (`taffy`, `cosmic-text`, `wreq-util`) | MIT, MIT or Apache-2.0, Apache-2.0 | `wreq-util` is for stealth only |
| JavaScript engine: V8, through `deno_core` 0.412 and the `v8` 150.4.0 crate | The crates say MIT | V8 itself and what it bundles come prebuilt; their licence files were not inspected |
| Fonts, `render` build only | Liberation 1.07.4: **GPL-2.0 with exceptions**. DejaVu 2.37: Bitstream Vera terms. Noto Color Emoji: OFL 1.1 | 15 of the 17 font files of the render crate are inside the program; none is in the build without `render` |
| Tracker list `pgl_domains.txt` (3,520 lines), **in both builds** | **Unclear.** It has no licence text in the repository; public filter-list indexes give it as "McRae GPL", non-commercial | Must be removed or cleared before FreeDuet ships the program |

### Stealth, proxies and identity

- The `stealth` feature is off by default. Its TLS imitation library is absent from both programs (no `wreq` or BoringSSL
  strings).
- **The rest is there without it.** With no flag at all the program sends `Chrome/143` on Windows as its user agent and
  the brand "Google Chrome" in `sec-ch-ua`; a page script sees `navigator.webdriver` false, five plugins and
  `window.chrome`. `--user-agent` changes the user agent, but the Google Chrome brand and `webdriver` false stay.
- `--stealth` is still accepted (it blocks the tracker list). `--proxy`, `--platform` and saved identities are accepted
  too.
- We found no Cargo feature, flag or setting that turns the disguise off. Keeping it out would need a change in their code: ours to carry
  as a patch, or theirs.

This alone stops adoption: FreeDuet does not get around another site's checks.

### Safety, compared with `egress.ts`

Run on the build with `render`; the direct loads and the filter tests were repeated without it, and the canary ran without it.

| Test | Result |
|---|---|
| Direct load of 26 private, loopback, link-local and metadata spellings, names included | All refused by Obscura's own guard; no request arrived. IPv6 listeners did not exist in the namespace, so for IPv6 only the refusal message is evidence |
| Redirect (302) and `location.href` to a private address | No request arrived |
| Sub-resources of a public page (image, script, module, frame, style, font, `fetch`, XHR, worker, redirects) | No request arrived. With private addresses allowed the same page requested them, so the test can fail |
| `198.18.0.0/15`, `192.0.0.0/24` | Obscura refuses them; `egress.ts` allows them under `allow_all` (the first on purpose, `private-network.ts`) |
| `file://` over CDP | Refused unless `--allow-file-access`. The `fetch` command line reads local files |
| Behind `egress.ts` as its proxy, its own guard switched off | All private targets got our filter's 403; a page's private sub-resources and redirects did not arrive. With the filter stopped, the load failed |
| **The D156 canary (`engine-check.ts`), run unchanged with this program as the engine** | **Refused both ways.** With its guard on, its own refusal arrives before our filter's 403. With the guard off, `WebSocket` in the page reports "open" although nothing connects |
| Per-context proxy (Playwright `newContext({ proxy })`) | Not honoured: a dead proxy still loaded the page. The proxy has to be set per process |
| CDP port | Loopback; a web `Origin` or a foreign `Host` is refused; no token unless `OBSCURA_CDP_TOKEN` is set |
| Page scripts | V8 in the engine's own process, with no operating-system sandbox. A time watchdog stopped an endless loop on the command line; over CDP that page timed out and another still answered. A page cannot be lost on its own: heavy memory use can end the whole process, where Chromium loses one tab |
| Telemetry and downloads | A start, idle and one failed load traced with `strace`: DNS lookups for the name asked, nothing else. CDP download requests are accepted and do nothing. That is one short trace, not a proof |

Advisories named in code comments as handled: GHSA-8v6v-g4rh-jmcm (redirects), GHSA-f22c-8v6q-v6h6 (cookies),
GHSA-q55h-vfv9-qcr5 (`file://`). They were not looked up. `deny.toml` accepts four "unmaintained" notices; `cargo deny`
was not run here.

### Fit

- Playwright connects with `chromium.connectOverCDP`; our `readablePageText`, link list and settle rules ran unchanged.
- WebRTC, `WebSocket`, `EventSource` and `sendBeacon` are stand-ins or did not request anything.
- A `meta` refresh was not followed.
- Size: 59 MB without `render`, 79 MB with it. The headless Chromium used here is 283 MB on disk, the full one 392 MB. An
  extra engine adds its size; it removes nothing.

### Measures

16 local pages, three runs each, medians of the pages' medians, both programs on the same 2 CPUs taking turns while
another job shared them (load 1.5 to 2.6). Chromium 158 headless shell, Playwright 1.62.1. "Cold" starts the program,
reads one page and stops; "warm" keeps one tab. Both use our reading steps, which wait 250 ms for the page to hold still,
so time differences are small beside it. Memory is the peak proportional set size.

| | Chromium | Without `render` | Chromium (same run) | With `render` |
|---|---|---|---|---|
| Cold time | 516 ms | 325 ms | 471 ms | 312 ms |
| Cold memory | 174 MB | 37 MB | 174 MB | 42 MB |
| Warm time | 327 ms | 278 ms | 304 ms | 279 ms |
| Warm memory | 386 MB | 57 MB | 328 MB | 370 MB |
| Big page (6,000 cards), cold | 1,137 ms, 290 MB | 515 ms, 79 MB | 1,024 ms, 290 MB | 1,357 ms, 562 MB |

Text:

- Article, long article, table, client-rendered page, fetched data, accents and five scripts, `windows-1252`, malformed
  HTML, consent overlay, frame, shadow DOM, scripts late by 100 ms and 1,500 ms: **the same text** from all three. Neither
  reads the late text, the frame or the shadow root.
- A page that fills a box when it scrolls into view: Chromium had filled it at read time, Obscura not yet. Chromium is
  right.
- With `render`, the big page lost **all** its links: a link after a paragraph inside an inline-block gets no box, so our
  link list drops it. Chromium is right.
- Without `render` there is no layout, so links that are not drawn are listed too. Chromium is right.

Not measured: the members' computer itself (full Chromium with a display), native Windows, real sites (on purpose).

### Maturity

Version 0.x. About 266,000 lines of Rust and a 26,000-line JavaScript layer that stands in for browser features. The
commit used is numbered 2155 in its title and the clone is shallow, so the pace was not counted here. Third-party pages
from December 2026 name 0.2.9 or 0.3.0 as the latest release; not verified. The build took 9 minutes on 2 CPUs; a local
build reports itself as `0.1.0-dev`.

## Seen on the way, about our own reader

`readablePageText` takes `innerText` from a copy of the page that is not on screen, which gives all its text. In the
trial, text hidden by `display:none`, `visibility:hidden` or a closed `details` reached the result in Chromium too. A
page's text is already treated as outside content, but a person does not see what the member reads. Not changed here.

## Decision proposed (D461)

Do not add it now. Look again when all of these hold, or when the light computer of row 241 is taken up:

1. A build or a setting in which it says what it is, in the headers and to page scripts, with no Google Chrome brand and
   `webdriver` true.
2. The tracker list is gone or its licence is clear, and the build without `render` is used.
3. The D156 canary can prove it against our filter without being made weaker.

Drop row 266 if the Chrome identity is kept by design: carrying a patched fork costs more than the memory it saves.

Size once 1 and 2 hold: one task with an independent review (it touches the network gate): a launcher in
`engine-check.ts` with one process per member's proxy credentials, the canary, the engine name on computer and server,
the tool text, a pinned build in the computer image, the link rule for a build without layout, and tests.
