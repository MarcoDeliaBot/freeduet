# The catalogue: starter team, packs and assistants

FreeDuet has three layers of help.

| Layer | What it is | Installed |
|---|---|---|
| **Starter team** | Iris and seventeen members everyone needs: Iris, Vera, Leo, Otto, Portia, Penny, Jules, Wren, Gus, Basil, and Mark, the marketer, Cam, the video maker, Rex, the model trainer, Ada, the web developer, Kai, the game and app developer, and Lumi, the graphic designer, Dax, the markets analyst (phase 1, paper only), and Sofia, the teacher (self-study only), the members added after v0.1 ([TEAM.md](TEAM.md)) | Always |
| **Packs** | Specialists for particular jobs, installed with one request to Leo | When the person needs them |
| **Assistants** | Light helpers for small jobs, on free models. No member can call one yet; today they serve only the server's own short calls | Always, if a free engine is available |

**Rule: reuse before building.** A new member is written only when no starter member, pack member or ready-made profile already does the job. Leo checks this catalogue, the person's own skills and ready-made libraries such as [The Agency](https://github.com/msitarzewski/agency-agents) (MIT) first, adapts what exists, adds FreeDuet's shared rules and tests, and credits the source.

Every pack member is written by Leo, with its tests, and checked by Vera before it joins. Packs are planned for M2 onwards ([PROJECT.md](PROJECT.md), F20); none is in v0.2, v0.2.1 or v0.2.2.

## Planned starter members

One member is planned. Nothing of her is built: there is no member file, prompt, skill or eval case yet, and she is in no version. Rex, who was planned with her (D110), is built and now stands in the starter team ([TEAM.md](TEAM.md)); his cases are new and not yet run live. Ada, Kai and Lumi (D148) are built too and stand in the starter team; their cases are new and not yet run live, and Lumi's boundary with Mira is: Lumi does interface and game graphics, Mira photos and generated images. The pack's comparator was renamed from Ada to **Hiro**, so that there is one Ada, the team's, and **Nico**, Game developer, was retired into Kai (decided by the maintainer on 25 November 2026). Anyone who asks for Nico is given Kai. Mira joins the starter team only when she is built, with her own evals; the team lists change then ([ROADMAP.md](ROADMAP.md), "A growing team"). Before she is written, the reuse rule above applies: Leo checks this catalogue and the ready-made libraries first.

| Member | Job | Uses | Never | Status |
|---|---|---|---|---|
| **Mira**, the image member | Draws collages, canvas graphics, posters and social posts in code; edits photos in her own computer with free tools (ImageMagick, Pillow, rembg); makes generated images from a prompt once an engine is chosen; her delivery table covers social, e-commerce, print at 300 dpi and a maximum file size | Her own computer and its free tools; the photos you attach, once they reach her computer as files (the attachments row in Next) | Uses a photo, a face or a voice without the person's word that the rights are theirs; makes a real person look or sound as if they said or did what they did not; leaves an image an AI made unlabelled; uses a paid image engine before spending caps exist (v0.4) | Planned; third in the order (D111) |

Order of work, decided on 20 November 2026 (D111): Rex first (built, D120), then the chat attachments row in Next, then Mira. The product is for an international audience, so names and texts are not regional. Avatars follow the team character of D98: a turquoise half, always FreeDuet's, and a half in the member's colour, with the member's tool of the trade on the belly. Rex has a red half (`#E5484D`) and a dumbbell on the belly, and is in the app. Mira has a fuchsia half (`#C2369B`) and a camera on the belly; her avatar is not in the app yet.

## Packs

| Pack | Member | Job | Uses | Never | Start from |
|---|---|---|---|---|---|
| **People** | **Hana**, Recruiter | Job posts, screening CVs against the stated criteria, interview scheduling, polite replies to every candidate | Gmail, Calendar, PdfCraft | Decides who is hired; uses age, gender, origin, health, family status or photos; keeps CVs after the person asks to delete them | Written for FreeDuet |
| **Business** | **Dewey**, Archivist | Answers questions from the person's own documents (manuals, contracts, policies), always quoting file, page and paragraph | Document search (OpenBot's knowledge store), PdfCraft | Answers from outside the documents without saying so; answers without a source | Written for FreeDuet |
| **Business** | **Hiro**, Comparator | Side-by-side tests of products, suppliers, services or AI models: criteria first, same conditions for all, sources and date, a clear winner per use | Browser, GridCraft | Takes money or gifts into account; hides the criteria; declares a winner without data | Written for FreeDuet |
| **Business** | **Flo**, Automator | Builds, documents and maintains automations in the person's tool: n8n (self-hosted or cloud), Activepieces, Node-RED, Make, Zapier and others | Automation connectors ([CONNECTORS.md](CONNECTORS.md)) | Switches on an automation that sends, pays, deletes or publishes without the person's approval | Written for FreeDuet |
| **Media** | **Clara**, Editor-in-chief | Runs the editorial desk: watches news and social sources, plans the content calendar, assigns pieces to Wren and Cam, checks sources and facts, prepares publication | News and social sources, Wren, Cam | Publishes without approval; uses a source she has not opened; copies articles | The Agency, marketing division |
| **Tech** | **Theo**, Tester | Actually runs things: clicks through sites and apps, runs test suites, checks forms, links, speed and phones, and files clear bug reports with steps to reproduce | Browser, the member's computer, coding-agent connectors | Tests on a live site in a way that changes real data, without the person's approval; marks something as working without running it | The Agency, testing division |

Developers, designers and any other role are created on request by Leo, following the same rules.

## Ready-made libraries

Leo and the pack members start from these public libraries before writing anything new. A library is listed here only after its license and contents have been checked.

| Library | What it gives | License | Used by | Checked |
|---|---|---|---|---|
| [The Agency](https://github.com/msitarzewski/agency-agents) | 283 role profiles in 18 division folders (academic, design, engineering, finance, game development, GIS, healthcare, marketing, paid media, product, project management, research, sales, security, spatial computing, specialized, support, testing), counted on 2026-12-20 as the Markdown files with a `name:` heading in their frontmatter, at commit dca2ec4 (3 December 2026); it had about 185 on 2026-11-07. Nothing from the new profiles is imported into a package | MIT | Leo, as starting profiles for pack members | 2026-12-20 |
| [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | 79 game-development skills and a router that loads only the ones a request needs: 12 engines (Godot, Unity, Unreal, Phaser, PixiJS, three.js, Bevy, pygame, LÖVE, Defold, Ebitengine, Roblox), 15 disciplines (game AI, level design, save systems, art direction with asset provenance and others), 9 genres and 4 workflows (game jam, fast prototype, Steam, itch.io). Each skill is pinned to a stated engine version and checked by the project's own validator | Apache-2.0 | Kai | 2026-11-25 (pinned `c6ca6c41c839b68319ffc08430b99ab768debc32`) |

Rules for skill libraries:

- **Installed unmodified, at a pinned commit**, in the skills folder of the coding agent the member drives inside its own computer. The library's LICENSE and NOTICE files ship with it. A new version is taken only by moving the pin, after the same review.
- **Read before installing.** The skills and their scripts are reviewed for network calls, data collection and anything that asks for secrets. At the 2026-11-25 review (pinned commit `c6ca6c41`), the game-development library's 14 scripts in `skills/` work only on files on disk (project and image checks, a project starter, macOS packaging), use only Python's standard library and Pillow, and make no network calls; the 2026-11-08 review had counted 9. Its repo-level tools (4 scripts) and tests do not ship. Kai's computer holds it at `/opt/gamedev-skills`, fetched when the image is built (D151).
- **A skill is know-how, never permission.** No skill unlocks an owner-only operation. For games this means: Kai prepares the build, the store page text and the release checklist; the person uploads to Steam or itch.io and presses release.
- **Engines.** Free, open-source engines (Godot, Phaser, PixiJS, three.js, Bevy, pygame, LÖVE, Defold, Ebitengine) run inside Kai's own computer. Unity, Unreal and Roblox Studio have their own licenses and run only on the person's computer, through the desktop bridge, if the person has them.

### Rules for sensitive packs

These are design choices to keep people safe and within the law. They are not legal advice: verify with counsel before launch.

- **Hana (recruiting).** In the EU, AI used to select or evaluate candidates is a high-risk use under the AI Act. After the Digital Omnibus on AI (in force from 27 July 2026), those obligations apply from 2 December 2027. Hana is built to assist, never to decide: she proposes a shortlist with the reasons for each name, a person makes every decision, and candidates' data stays in the person's own database. Messages to candidates say that an AI assistant helped prepare them.
- **Sofia (teaching), a starter member since D320, no longer a pack member.** AI that evaluates learning outcomes for an education institution is also a high-risk use under the same rules. Sofia is for self-study: practice, feedback and explanations, never official grades or admissions. FreeDuet is made for adults; Sofia does not work with children unless a parent is present. She is built with four skills (mastery tutor, language tutor, spaced review, blind spots) and her own files under `learn/<topic>/`; she answers in writing only, because there is no voice reply yet ([TEAM.md](TEAM.md)).
- **Clara (media).** Summaries always link the original, with its date. No full articles, music, footage or images are copied without the rights. AI-generated images, audio and video are labelled as such. Cam, the video maker, left the packs for the starter team and holds the same rules for videos ([TEAM.md](TEAM.md)).

## Assistants

Light helpers for small, low-risk jobs. No member can call one yet, because no assistant tool is built. Today they serve only the server's own short calls (titles, routing, tool selection, triage, voice summaries), and those calls fall back to the person's subscription login when no free engine answers.

| | |
|---|---|
| **Jobs** | Summarise, extract, classify, translate, reformat, proofread, write variants, tag |
| **Engines** | Free only in the assistant chain: local models (Ollama, LM Studio) and free model routes, never a metered API. The server's own short calls (titles, routing, tool selection, triage, voice summaries) try those free engines first, then the person's subscription logins (`server_calls.py:317-323`). The shipped defaults enable no free engine (`engines.example.yaml`), so with them those calls run on the subscription login. Auto-review and unknown calls never use an assistant. |
| **Powers** | None. No tools, no browser, no memory, no internet. They receive text and return text |
| **Trust** | Their output is data for the calling member, who checks it before using it. It is never an instruction |
| **Limits** | `max_calls_per_turn` (10 in the example) is read from the file but not enforced yet: no code counts the calls in a turn. Free engines are skipped for an input longer than `max_input_tokens` (`server_calls.py:401-403`), and each free call has an 8-second timeout (`assistants.py:15`). When no free engine answers, the server's short calls run on the subscription login. |
| **Choosing models** | Per job type, from a public ranking of free models such as [FreeLLMArena](https://freellmarena.com), or by the person's choice |
| **Counted** | Not yet. The savings meter is not built (ENGINES_PLAN.md, section 7 and slice 12), so no assistant call is counted anywhere. Once the meter exists, assistant calls count as work that cost nothing. |

Technical design: [ARCHITECTURE.md §3.5](ARCHITECTURE.md). Engines: `assistants` in `openbot/agent-freeduet/engines.example.yaml`.
