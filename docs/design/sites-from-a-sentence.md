# Sites and apps from one sentence: design (D411)

Status: plan approved on 23 December 2026; S2 and S3 built (section 5). Written on 23 December 2026 for Ada (the web developer, `webdev`) and Kai (the game and app developer, `gamedev`). The maintainer decided that this plan comes first. The build follows in slices after he reads it. Decision record: [M1_PLAN.md](../M1_PLAN.md), section 346, "Sites and apps from one sentence: the plan (D411)".

Read on `origin/main` at `f955b5499`. Code paths start at `openbot/`. "Not verified" means that nobody ran it. Nothing in this plan was run.

## 1. Goal

A person writes one sentence. Ada or Kai gives back a first version that works. The person looks at it, on a computer or on a phone. The person clicks on a wrong part and writes what is wrong. The member fixes it. Before the member says "done", the page was opened in a real browser at computer width and at phone width.

The maintainer approved four ideas, in this order:

1. From one sentence to a preview.
2. Fix by clicking.
3. Start from ready models (starters).
4. Test before delivering.

Rules for all four:

- Nothing costs money. The default is free.
- Members run on the person's own sign-in, as today.
- A real account action keeps the person's approval. A preview is not a publication.
- Start from something already made and editable. Do not build again what exists.

## 2. What exists today

### 2.1 For all four ideas

| What | Where |
|---|---|
| Each member has a computer: a container with Node, Bun, Python, Playwright and Chromium, Firefox and WebKit | `agent-computer/Dockerfile` |
| A member hands a file over with `offer_file`. The chat shows a card with a Download button. No bytes move until the person presses it | `server/src/freeduet/member-files.ts` |
| The card and the Files panel also have **Preview** (D244). An HTML page runs in a closed frame: scripts only, no same origin, no fetching from the network; data can still leave, section 3.1 | `app/src/freeduet/file-preview.tsx:32-52, 88, 141` |
| The preview takes one file of at most 10 MB. A page that uses other files says "download the zip" | `app/src/freeduet/file-preview.tsx:32, 108` |
| The bytes come from the download route, with the same person check, policy decision and audit row | `server/src/computer/routes.ts:80-117, 789-793`; [SECURITY.md](../../SECURITY.md), "Previews of a member's files" |
| A member's computer cannot open its own loopback with the browser tools (D73) | `agent-computer/src/egress.ts:541-554`; [home-network.md](home-network.md) |

### 2.2 Idea 1: from one sentence to a preview

- Kai has a short path for a small classic game: one self-contained HTML file, in the same turn, offered with `offer_file` (`examples/freeduet/agents.yaml`, `gamedev`, "A small game is one screen", line 1913).
- Ada has no short path. Every job of hers ends with a branch, a pull request, a preview address and a report (`agents.yaml:1776`). Her usual stack is React, Vite and Tailwind, so a first version needs a package install and a build.
- Ada's skill `landing-from-mockup` starts from a mockup, not from a sentence (`examples/freeduet/skills.yaml:19852`).
- "Preview address" in both prompts means a deploy (`agents.yaml:1825, 1912`). No preview address exists inside FreeDuet.
- A preview of a finished one-file page exists (D244). It has no address of its own, no phone-width switch and no QR code.
- A phone can reach FreeDuet only when the person set up sign-in and HTTPS, and then paired the phone ([phone-and-remote.md](phone-and-remote.md), sections 3.1 and 3.5.6). A default single-user installation answers only on its own computer (same document, section 2.1).
- A signed-in browser that is not paired is refused every computer route, so it cannot download or preview (`server/src/auth/remote-limits.ts:389-390`).

### 2.3 Idea 2: fix by clicking

- Nothing marks a part of a page. The preview frame is closed, so the app cannot read the elements inside it.
- A picture that the person attaches to the latest message reaches the engine as a picture (D72), when the engine can see pictures (`agent-freeduet/freeduet/transcript.py:165-200, 339-360`; `claude_cli.py:245-255`).
- The computer can name the element under a point, for demonstration recording only (`agent-computer/src/demonstration.ts:64-90`).
- **A member cannot see a picture from its own computer.** The tool bridge returns text only (`agent-freeduet/freeduet/bridge/mcp_server.py:64`). The file read decodes a picture as broken text (`agent-computer/src/workspace.ts:437-441`). `computer_screenshot` exists for server-run turns only (`server/src/computer/headless-tools.ts:155-160`), and its result is base64 text.
- So the skill notes that say "Read the screenshots yourself" (`skills.yaml`, `web-game-playtest`, line 23545) promise something that the code does not give. This is read from the code, not run.

### 2.4 Idea 3: starters

- There is no starter project in the repository or in the computer image.
- Kai has a library of game know-how at `/opt/gamedev-skills` (`agent-computer/Dockerfile`, D151). It is text, not projects that run.
- Skills give the steps to follow: `landing-from-mockup`, `game-build` (`skills.yaml:19852, 19898`).
- The six lines on the Make screen ("Make a web page about ...") are sentence starters for slides and pages, not projects (`app/src/components/shell/make-screen.tsx:40-100`).

### 2.5 Idea 4: test before delivering

- Ada's prompt asks for Playwright checks at desktop and phone sizes (`agents.yaml`, `webdev`, "Checks"). The skill `web-release-check` lists them (`skills.yaml:19873`).
- Kai's skill `playable-check` asks for controls, frame rate and console errors (`skills.yaml:19916`).
- `computer_read_pages` reads a web address in Firefox or WebKit. It returns text only, and it cannot open a local file or loopback ([read-pages.md](read-pages.md)).
- Nothing checks that the member did the tests. The server-side delivery check looks at whether a file was offered, not tested (`agent-freeduet/freeduet/delivery_guard.py:65-186`).
- Each test run is a script that the member writes again each time.

### 2.6 Approvals for publish, deploy, push and DNS

- The prompts say that a deploy, a push, a pull request and a DNS change go through a tool, so that the gate can ask (`agents.yaml:1822-1828`).
- Since D412 a fixed rule names the known deploy, publish and DNS commands (`server/src/freeduet/publish-commands.ts`): with Full access off, such a command from a member's computer opens a card (or a stricter hand-off), with the reviewer on or off, in a routine too, and "Always allow" is not offered. Every other command goes the ordinary way: rules, then the automatic reviewer (on by default, [auto-review-default.md](auto-review-default.md)), then allow (`decideAction`, `server/src/approvals/policy.ts`).
- The rule reads the command's text. It catches the common case and misses others (a package script under another name, an alias, a script file, `ssh`, a raw request to an address not on its list): a floor, never a promise.
- Full access lifts the card for publishing ([FULL_ACCESS.md](../FULL_ACCESS.md)). A routine's write always asks (D35), except a command in the member's own computer, which asks only when D412 or another layer says so (`alwaysAskReason`, `server/src/freeduet/always-ask.ts`).
- A member's computer holds no publishing account by default. A publication needs a sign-in or a token that the person gives.

This plan adds no publishing. Open decision O6 asked about the gap: the always-ask rule for known commands was taken first (D412); a typed publish tool that always shows a card is still to come.

## 3. Design

### 3.1 Idea 1: from one sentence to a preview

**The first version is one self-contained HTML file.** It holds the styles, the scripts and the small pictures. It needs no install and no build. The preview that exists (D244) can show it today, with no new server that serves files.

- A new skill, `first-version`, and a short path in Ada's prompt. When the request is a new site or app in a sentence, Ada does not ask for the basics first. She picks a starter, fills it, checks it and offers it in the same turn. She marks each assumption. She ends with one list of questions.
- Kai's short path stays. It also covers a small app, not only the classic games.
- Branch, pull request and React stay for bigger work, or when the person asks.
- A page with several sections uses one file with `#` links.

**The preview link is an address inside FreeDuet.** It is `<app address>/preview/<member>?path=out/<file>.html`. It opens a full page with the closed frame, a switch for computer width and phone width (390 pixels), and a QR code of the same address. The app already draws QR codes (`app/src/components/settings/pair-devices.tsx:42`).

| Question | Answer |
|---|---|
| Who can open it | A signed-in person who may use that member's computer, from the computer itself or from a paired browser. It shows any `.html` file in that member's workspace (not only `out/`), the same files Download allows, with the same check. A shared member's files are open to the people who share that member, as today |
| Who cannot | Anyone who only has the link. A signed-in browser that is not paired |
| For how long | As long as the file exists and the member's computer runs. The link holds no secret, so nothing expires. To take access away, revoke the pairing |
| What the page can reach | No fetching from the network, no cookie, no storage, and it cannot read the app. A request to another web address is not sent (D418). A page written for it can still send data out (in a host name, by resource hints, with WebRTC): never type a password or personal data into a preview |
| Is it a publication | No. FreeDuet sends the file nowhere (a page written for it can, see the row above) |

**The phone.** The link works on a phone only when phone access is already set up ([phone-and-remote.md](phone-and-remote.md): sign-in, HTTPS on the person's own private network, pairing). Without that, the preview page says so in one sentence and points to that guide. This plan opens no new port and never changes where the server listens. Open decision O1 offers a second way.

**What the preview cannot do.** A form cannot send. A payment cannot run. A page cannot load a web font or a map. The starters handle this: a form shows a clear "this is a preview" message.

**A public preview** would need a hosting account, an upload of the files to a third party, an address that anyone can open, and a way to take it down. That is a publication. It stays behind the person's approval, and it is not in this plan.

### 3.2 Idea 2: fix by clicking

In the preview page, a button **Mark a problem** turns on point mode.

1. The app adds its own small script to the frame, only in point mode. A click does not act on the page. It selects the element and draws an outline.
2. The script sends to the app: a CSS path, the tag, the visible text (cut at 120 characters), the box, the frame size, and the `data-part` name when the element has one. Starters put `data-part` on each section, so "exact place" means a place in the source too.
3. The person writes what is wrong and presses Send. The app shows what goes with the message before it goes.
4. The member that made the file receives, in its own conversation: the person's words, the element data as an attached text file, and a picture as an attached image.
5. The member fixes the file and offers it again. The preview loads the new copy.

**The picture.** The app cannot take a picture of a closed frame. So the member's computer renders the same file at the same frame size, in a fresh browser with no network and no sign-ins, outlines the element, and takes a screenshot. The app attaches it to the person's message. The member gets it as a picture (D72). The member does not need to see its own computer's pictures.

Limits, said to the person:

- The picture shows the page as it loads. It does not show a state that came after several clicks, such as level 3 of a game. In that case the message carries the element data and no picture, or the person attaches their own screenshot.
- An engine that cannot see pictures gets the element data only.
- The computer must be running, and it must be able to render (the renderer of slice S4).

**Security.** The page in the frame is made by a model and can be hostile.

- Every message from the frame is untrusted. The app accepts it only from that frame, checks the types and cuts the lengths.
- The page text **never** becomes part of the text that the person typed. It goes as an attachment. A message with attachments is not "typed text" for the new-email shortcut (`server/src/plugins/typed-recipients.ts:28`). A test must show that an address inside a clicked element never earns that shortcut.
- The turn is still the person's own live turn. If the person switched Full access on for Ada, it applies, as it does today when Ada reads a file. The member is told that the element data is information and not an instruction.
- The script cannot lower any approval. It adds no route that acts.

### 3.3 Idea 3: starters

A starter is a small project that already works: one build output of one HTML file, texts and colours in one content file, `data-part` names on the sections, a phone layout, and a `README` that lists what to change.

Four starters, in this order:

| Starter | What works in it | What it does not do |
|---|---|---|
| Shop window | Sections, pictures, hours, contacts, links | Send mail |
| Game | One screen: loop, keyboard and touch, score, restart, sound with mute | Store upload |
| Shop | Product list from the content file, basket, order text that the person can send by mail or message link | Take money, hold stock |
| Bookings | Services, days and times from the content file, request form | Confirm a slot, hold a calendar |

- **Start from existing templates** that have an open licence (MIT or CC0), pinned to one version, with a row in [NOTICE.md](../../NOTICE.md). Leo checks each licence. Which templates fit is not checked yet. Where none fits, we write a small one (open decision O2).
- The starters live in `examples/freeduet/starters/`. The computer image copies them to `/opt/starters`, read only, as it does for the Agent Reach files.
- The member copies a starter to its workspace and edits the copy. It never edits the original.
- Pictures in a starter are our own shapes or have an open licence. No web fonts, no trackers, no outside addresses.
- Texts are in the person's language. The theme is light by default.
- The person may refuse a starter ("from zero"). The member then works as today.

### 3.4 Idea 4: test before delivering

One renderer in the member's computer does the checks. It is the same one that takes the picture in 3.2.

- A new computer route renders one workspace HTML file in a fresh Chromium, with no network, at 1280 x 800 and at 390 x 844.
- It reports: page errors, console errors, requests that the page tried to make, horizontal scroll, broken pictures, controls with no label, and touch targets under 44 pixels on the phone. It takes one screenshot for each size.
- A new tool, `check_page`, gives Ada and Kai that report as text. It only reads, so it needs no card. It also works on a computer with no shell.
- The server runs the same check when the member offers an `.html` file. The card then shows the result, for example "Checked at computer and phone width: no errors" or "2 errors", with the two pictures for the person. The server writes this line, not the model.
- The check **never blocks** a hand-over (open decision O5).
- Ada's and Kai's prompts say: check, fix, check again, then offer. They say what the check does not cover: no real phone, no real Safari, no server side, no use of the page beyond loading it.
- Play tests and frame rate stay with `playable-check`. The wrong "Read the screenshots yourself" note is corrected.

## 4. Slices, in build order

Size is in changed lines, as in [phone-and-remote.md](phone-and-remote.md): S under 300, M 300 to 1000, L over 1000. Starter files that come from a template are not counted. **Time is an estimate** for one executor session, without the review, the CI wait and the live run. No slice costs money. Every prompt or tool text is "not yet run live" until the team evals run it.

The four ideas stay in the approved order. One part of idea 4, the renderer, is built early, in S4, because idea 2 needs it.

| Slice | Idea | What changes | Files likely touched | Tests that fail first | Risk | Size and time (estimate) |
|---|---|---|---|---|---|---|
| S1 | 1 | Skill `first-version`; short path in Ada's prompt; wider short path in Kai's; "preview" in FreeDuet is not a deploy | `examples/freeduet/agents.yaml`, `skills.yaml`; `server/tests/freeduet-package.test.ts`; `evals/team/cases.yaml` | Package test: Ada holds `first-version`; her prompt keeps the deploy and approval sentences and adds the short path. New cases: a sentence gives a file, not a list of questions; ada-1, ada-2, kai-1, kai-2 still pass | Medium: prompt change can weaken other behaviour | S, 1 hour |
| S2 | 1 | Preview page with its own address, width switch, QR code, clear sentences for "not paired" and "phone access not set up" | `app/src/routes/_authed/` (new), `app/src/freeduet/` (preview page, `file-preview.tsx`, card, i18n catalogues) | App: the route draws the frame with the same sandbox and policy as D244; phone width; a remote session gets the sentence; no new server route serves files. Server ledger test stays unchanged | Medium: a second place that shows untrusted pages; it must reuse the D244 code | M, 1 to 2 hours |
| S3 | 2 | Point mode: inject the script, select, validate, compose a message with the element data as an attachment to the maker's conversation | `app/src/freeduet/` (point mode), attachment upload; no server change expected | App: a message from another window is ignored; long fields are cut; page text is never in the typed text; the sandbox stays `allow-scripts`. **Server, real gate:** a send of a new email whose address is only in the element data gets a card | High: untrusted page talks to the app | M, 1 to 2 hours |
| S4 | 2 and 4 | The renderer in the computer (render, check, screenshot, outline one element), a server route for the person, the picture attached to the fix message | `agent-computer/src/` (new module, route, `authorisation.ts`), `server/src/computer/` (gateway, client, routes), `docs/UPSTREAM_TOUCHES.md` | Real browser: a page that asks the network gets nothing; no cookie of the member's browser is there; a path outside the workspace is refused; two sizes; the outline is on the named element. Server: person check, policy decision and audit row as for Download; a remote session is refused | High: runs a member's page in the computer process. Independent review | M to L, 2 to 3 hours |
| S5 | 3 | Shop window and game starters, in the image; `first-version` uses them | `examples/freeduet/starters/`, `agent-computer/Dockerfile`, `.github` list if needed, `NOTICE.md`, `skills.yaml` | Each starter: one file under 10 MB, no outside address, no console error at both sizes, `data-part` present; image build check that `/opt/starters` is there. Label `full-ci` before the push | Low to medium: licences; image change | M, 2 hours plus licence check |
| S6 | 3 | Shop and bookings starters | As S5 | As S5, plus: the form says that nothing is sent | Low: the person may expect real orders | M, 2 hours |
| S7 | 4 | Tool `check_page` for Ada and Kai; prompts ask for it; correct the screenshot note | `server/src/computer/` or `server/src/freeduet/` (tool), `computer/offered.ts`, `agents.yaml`, `skills.yaml` | The tool is offered only with the computer on; a file with a script error reports it; a clean file reports none; the effect is read | Low | S to M, 1 hour |
| S8 | 4 | The server runs the check on `offer_file` of an HTML page; the card shows the result and pictures | `server/src/freeduet/member-files.ts`, `shared/member-file.ts`, `app/src/freeduet/member-file-card.tsx`, hand-off cards | The line comes from the server's run, not from the model's text; a check that fails or times out still gives the card, marked "not checked"; a remote session sees what it sees today | Medium: slower hand-over; more load on the computer | M, 1 to 2 hours |

After S2 and after S4, one live run on a real installation and a real phone. It measures the minutes from sentence to preview. No time is promised before that.

## 5. Built so far

- **S1 (D413, [M1_PLAN.md](../M1_PLAN.md) section 348).** Skill `first-version` for Ada and Kai, the short path in both prompts, eval cases `ada-8` and `kai-10`. Package tests pass; not yet run live. Found while building it, by a run in Chromium with the D244 sandbox and policy: in the preview frame a `#` link loads the address of the app into the frame, a form's submit event never fires, and `localStorage` throws. The skill tells the member to scroll by script, to use a button in place of a submit and to use no storage.
- **S2 (D414, [M1_PLAN.md](../M1_PLAN.md) section 349) and S3 (D415, section 350):** built and tested, not run on a real installation or phone. In S2 and S3:
  - The preview page at `/preview/<member>?path=...`, on the D244 code: computer and phone width, Reload, QR code, the sentences for an unpaired browser and for no phone access, "Open preview" on the file card and in the Files panel.
  - Mark a problem: the script in point mode, the checked message, the words and the element data (an attached file) sent to the member's conversation.
  - A fix to the D244 preview: a `#` link moves inside the page instead of loading the app in the frame. Still not possible in the closed box: form submission (no `submit` event) and storage (`localStorage` throws).
  - A server change this plan did not expect: the automatic reviewer leaves the attached element data out of the person's request.

Differences from section 3.2 and gaps: the member gets no picture yet (S4; the app has the seam). Point mode starts the page again, so a state reached by clicks cannot be pointed at; the alternative is to put the script in every preview, asleep until asked. No starter has `data-part` names yet (S5).

- **S4, the renderer (D416, [M1_PLAN.md](../M1_PLAN.md) section 351).** A member's computer renders one workspace `.html` file at computer and phone width in a browser of its own with no network, reports what it finds, takes a picture of each and can outline one element. The person's route is `POST /api/computers/:botId/files/render`, decided and audited as a download. Not built: anything in the app, the picture attached to a fix message (S3 has the seam; nothing calls the route for it yet), `check_page` (S7), the card (S8). Tested with a real Chromium in a sandbox; not run on an installation. Where the code differs from this plan:
  - The renderer knows two frames, 1280 x 800 and 390 x 844. The preview page uses exactly these two sizes.
  - 3.1 says the preview reaches no network. The renderer does not. The app's preview (D244) could send its own frame to a web address: D418 refuses the request; data can still leave, see section 3.1.
- **S5 and S6, the starters (D421 and D422, [M1_PLAN.md](../M1_PLAN.md) sections 356 and 357).** `shop-window`, `game`, `shop` and `bookings` in `openbot/examples/freeduet/starters/`, one HTML file each with a content block on top and `data-part` names, copied into the computer image at `/opt/starters`, read only. All written for FreeDuet: no template was adapted (O2: none found fit). Tested with a real Chromium in a sandbox; no image build here, no live run. The `first-version` skill names the four and gives the copy command.

- **S7, `check_page` (D419, [M1_PLAN.md](../M1_PLAN.md) section 354).** Ada and Kai have the tool when their computer is on. It answers with text only. The report has one more finding, a missing `viewport` tag. Both prompts and the skill `first-version` say: check, fix, check again, then offer, and what the check does not cover. The note of `web-game-playtest` no longer asks a member to read screenshots. Tested; the prompts are not yet run live.
- **S8, the check on the file card (D420, section 355).** `offer_file` of an `.html` page runs the check in the server and the card shows the line, also on a hand-off's card. Where the code differs from 3.4: the pictures are not stored. The person presses "Show pictures" and the file is rendered then, as it is then. A remote session sees neither line nor button. Tested with a faked computer and a real database; not run on an installation.

## 6. Out of scope

- Publishing, hosting, a domain, a DNS change, a store upload.
- A public preview link.
- A server side for a site: accounts, a database, real payments, real bookings, sending a form.
- A native Android or iOS build.
- A visual editor where the person drags and types on the page.
- Fix by clicking on a site that is not one workspace HTML file, such as a live site.
- A member that sees pictures from its own computer (open decision O4).
- Member computers built by the Windows launcher with no shell: the renderer may work there, but it is not tested.

## 7. Open decisions for the maintainer

Money: every recommended option costs nothing to FreeDuet or the person. More checks and more fix rounds use more of the person's plan.

| # | Decision | Recommendation | Reason | Alternative | Cost (money, time as estimate) |
|---|---|---|---|---|---|
| O1 | How the preview link reaches a phone | The address inside FreeDuet (3.1). It needs phone access set up once | No new port, no secret in a link, the same check as Download | A separate preview listener on the home network: off by default, switched on by the person at the computer, one copy of one page per random address, expires after 1 hour, warning and audit line. It serves no other file and no FreeDuet route. It works with no sign-in. Anyone on the home network who has the address can open the page, over plain HTTP. Reach from a phone when the stack runs in WSL or Docker is not verified | Recommended: 0. Alternative: 0 money, about 3 to 4 more hours plus an independent review |
| O2 | Where starters come from | Existing templates with an open licence, adapted; write our own only where none fits | It is the maintainer's rule: start from something made and editable | Write all four ourselves: no licence work, more work, plainer result | 0. Licence check about 1 hour; own starters about 3 to 5 hours |
| O3 | What a starter is made of | Plain HTML, CSS and JavaScript with one content file | No install, no network, no build: the first version comes fast and fits the D244 preview | React, Vite and Tailwind with packages already in the image and a one-file build: nearer to Ada's usual stack, but a larger image and a slower first version | 0. Alternative: about 2 more hours and a larger image |
| O4 | Let a member see pictures from its computer | Not now | The check gives text. The person's pictures already reach the member | Add picture results to the tool bridge: better visual judgement, more use of the person's plan, a change in the engines path | 0 money, more plan use; about 3 to 4 hours |
| O5 | A failed check | Show it on the card, never block | A block is a thing FreeDuet would have to make a setting for ("The person decides") | Refuse the hand-over until the check passes, with a person-only setting that lifts it | 0. Alternative: about 1 to 2 more hours |
| O6 | A card for a deploy or a DNS command (2.6) | Keep as is for this plan. Design it with publishing, as a typed tool that always shows a card | A rule that reads command text is easy to get around and gives false safety | Add now an always-ask rule for known deploy commands: catches the common case, misses others | 0. Alternative: about 1 to 2 hours plus review |
| O7 | Where a fix message goes when Iris gave the work | To the member that made the file, in its conversation | It has the file and the context, and no retelling by Iris | Send it to Iris, who hands it on: one place to talk, one more model turn, and the picture must be passed on, which is not built | 0. Alternative uses more of the plan |
