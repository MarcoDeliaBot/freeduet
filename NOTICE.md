# Notices and attributions

## Code we build on

| Project | License | What FreeDuet uses |
|---|---|---|
| [CopilotKit/OpenDuet](https://github.com/CopilotKit/OpenDuet) | MIT, © 2026 CopilotKit | Not the fork source (that is OpenBot, D150): the layer FreeDuet keeps from OpenDuet, the morning brief, triage, tasks, pages, channels and the tenant-package layout. Upstream `skills.yaml` entries are reused unchanged. |
| [CopilotKit/OpenBot](https://github.com/CopilotKit/openbot) (inside `openbot/`) | MIT, © 2026 CopilotKit | The repository FreeDuet is forked from (D150): server, app, worker, a computer per agent, the action gateway, approvals, audit, credentials and connectors. |
| [Anil-matcha/open-duet](https://github.com/Anil-matcha/open-duet) | Apache-2.0 | Three files are ported from open-duet into `openbot/agent-freeduet/freeduet/`: the Claude CLI launch and outcome (`claude_cli.py`), the limit patterns (`engine_errors.py`) and the stream parser (`stream_json.py`). Ported files keep the Apache-2.0 license text in `openbot/agent-freeduet/`, carry a header naming the original file, and state that they were changed. |
| [CopilotKit's SqliteAgentRunner](https://github.com/CopilotKit/CopilotKit) (`@copilotkit/sqlite-runner` 1.77.0) | MIT, © Atai Barkai | Ported to Postgres as FreeDuet's agent runner for conversations kept without CopilotKit Intelligence (#42), in `openbot/server/src/freeduet/threads/pg-runner.ts`, which carries the MIT notice, names the original file and lists the changes. |
| OpenBot `claude_sign_in.rs` and `loopback_redirect.rs` (commit 184dbc824045f895adbd672b0c4bed0adde4bf60) | MIT, © 2026 CopilotKit | Ported to TypeScript (D383) in `openbot/server/src/freeduet/claude-sign-in.ts`, which names the upstream files and lists the changes: the Claude plan sign-in's constants, PKCE S256, `state`, the authorize URL, the code exchange, the plan-token shape check, the manual `code#state` path and the one-shot loopback listener rules. |
| Code by the same author (not published) | MIT, © 2026 Marco D'Elia | The checkpoint writer behind members' work reports and the handoff between engines (F14, F24), ported into `openbot/agent-freeduet/freeduet/checkpoints.py` with its MIT notice, the original files named and the changes listed. |
| [python-websockets](https://github.com/python-websockets/websockets) (`websockets` 17.4, a Python package, not copied into the repository) | BSD-3-Clause, © Aymeric Augustin and contributors | The WebSocket client of agent-freeduet's Gemini Live route (D277). Installed from PyPI at the pinned version in `openbot/agent-freeduet/requirements.txt`; none of its code is carried. |
| [prompt-master](https://github.com/nidhinjs/prompt-master) | MIT, © nidhinjs | Source of ideas only (D179): the nine points of a complete brief, constraints first, scope and stop conditions, asking for conclusions and not hidden reasoning. Written from scratch in the `delegate-work` skill and in Iris's prompt; no text copied, the skill is not imported. |
| [mattpocock/skills](https://github.com/mattpocock/skills) | MIT (commit 8497ce4) | Source of ideas only (D342): a throwaway prototype that answers one design question, and an interview that walks a decision tree with a recommended answer for each question. Written from scratch as the skills `prototype` and `get-to-know-you`; no text copied, nothing imported. |
| [Humanizer](https://github.com/blader/humanizer) 4.0.0 | MIT, © 2025 Siqi Chen | Wren's `humanizer` skill: the body of the upstream `SKILL.md` (commit b48c832), copied unchanged into `openbot/examples/freeduet/skills.yaml`. |
| [Marketing Skills](https://github.com/coreyhaines31/marketingskills) | MIT, © 2025 Corey Haines | Mark's 53 marketing skills, granted to him only: the body of each upstream `skills/<name>/SKILL.md` (commit 64d38bd, 2026-12-11, version 2.0; first copied from commit 1f83744 of 2026-11-11), copied unchanged into `openbot/examples/freeduet/skills.yaml`, with `tools: []`. The upstream `references/`, `evals/`, `assets/`, `tools/` and `scripts/` folders are not carried. Mark's prompt names references files, scripts and command-line tools as things he does not have; it does not name `evals/` or `assets/`. |
| [emilkowalski/skills](https://github.com/emilkowalski/skills) | MIT, © 2026 Emil Kowalski ([permission notice](#mit-permission-notice)) | The skills `review-animations`, `break-ui` and (D342) `animation-performance`, granted to Lumi, Ada and Kai: the body of each upstream `skills/<name>/SKILL.md` (commit 8191efe, 2026-12-10), copied unchanged into `openbot/examples/freeduet/skills.yaml`, with `tools: []`. Not carried: the frontmatter, the files beside each skill (`STANDARDS.md`, `CATALOG.md`), and the other skills of that repository. |
| [obra/superpowers](https://github.com/obra/superpowers) | MIT, © 2025 Jesse Vincent ([permission notice](#mit-permission-notice)) | The skills `test-driven-development`, `verification-before-completion` and (D342) `systematic-debugging`, granted to Ada and Kai: the body of each upstream `skills/<name>/SKILL.md` (commit 522986d, 2026-12-11), copied unchanged into `openbot/examples/freeduet/skills.yaml`, with `tools: []`. Not carried: the frontmatter, the files beside each skill, the other skills, and the plugin, its hooks and its scripts (the plugin is not installed). |
| [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | MIT, © 2026 DietrichGebert ([permission notice](#mit-permission-notice)) | The skill `ponytail`, granted to Ada and Kai: the body of the upstream `skills/ponytail/SKILL.md` (commit 542ac6b, 2026-12-13), copied unchanged into `openbot/examples/freeduet/skills.yaml`, with `tools: []`. Not carried: the frontmatter, the plugin, its hooks, its commands (including the import of past sessions), its `AGENTS.md` and the other skills. |
| [Impeccable](https://github.com/pbakaus/impeccable) | Apache-2.0, © 2025 Paul Bakaus | Mark's `design-craft-floor` skill: the body of one upstream reference file, `skill/reference/craft-floor.md` (commit d41d986), copied unchanged into `openbot/examples/freeduet/skills.yaml`, with no tools key, which the loader reads as an empty list, granted to him only. Its scripts, hooks, engine and other files are not carried. The Apache-2.0 licence text is in `openbot/agent-freeduet/LICENSE-APACHE-2.0`, the copy this repository keeps. |
| [ai-design-skills](https://github.com/elayadesign/ai-design-skills) | MIT, Copyright (c) 2026 Elaya ([permission notice](#mit-permission-notice)) | Mark's `landing-page-design` skill: the body of one upstream `skills/landing-page-design/SKILL.md` (commit 456d9e0), from its first heading to its last checklist item, copied unchanged into `openbot/examples/freeduet/skills.yaml`, with `tools: []`, granted to him only. Not carried: the frontmatter, the Credits section (its two credits are in the next two rows), the other skill in that repository (`figma-designer`), its scripts, tests, plugin files and images, and the companion skill `redesign-existing-projects` that the body links to. |
| [taste-skill](https://github.com/Leonxlnx/taste-skill) by Leon Lin | MIT, Copyright (c) 2026 Leonxlnx, as quoted in the upstream Credits section ([permission notice](#mit-permission-notice)) | Named by the upstream `landing-page-design` file as the source of parts it was adapted from. Those parts are in Mark's `landing-page-design` skill, granted to him only. |
| [allen-baler](https://github.com/allen-baler) | None stated (credit only) | The upstream `landing-page-design` Credits section names them for suggesting the no-invented-facts rule and the reduced-motion support for the tagline reveal, in [PR #1](https://github.com/elayadesign/ai-design-skills/pull/1). Both are in the body of Mark's `landing-page-design` skill, as the upstream file has them. |
| [Instagram agent skill](https://github.com/Jakeschincariol/instagram-agent-skill) | MIT, Copyright (c) 2026 Jake Schincariol ([permission notice](#mit-permission-notice)) | Mark's ten skills `ig-carousel`, `ig-story`, `ig-reply`, `ig-dm`, `ig-reel`, `ig-caption`, `ig-human`, `ig-plan`, `ig-viral` and `ig-profile`: the body of each upstream `skills/<name>/SKILL.md` (commit d03c56bb598be770c60b201f94237e5d1a4268a6), from its first heading to its last line, copied unchanged into `openbot/examples/freeduet/skills.yaml`, with `tools: []`, granted to him only. Not carried: the front matter, the three other skills in that repository (`ig-audit`, `ig-comment` and `ig-repurpose`), its `templates/` folder, the scripts and data files beside its skills (for example `caption.py` and `rubric.json`), its plugin manifests and its README. Its LICENSE file is not copied; that file's permission paragraph is the same text as the permission notice below. |
| [ruvnet/ruflo](https://github.com/ruvnet/ruflo) | MIT, © 2024-2026 ruvnet ([permission notice](#mit-permission-notice)) | Portions adapted from ruvnet/ruflo (MIT, (c) 2024-2026 ruvnet): the horizon-tracker and deep-researcher prompts, rewritten (D231, D232). Ideas only: Iris's `long-goal` skill and the evidence rules of `research-public-web` and `check-a-claim`, in our own words; no code is carried. |
| [ScrapeCreators/social-media-research-skills](https://github.com/ScrapeCreators/social-media-research-skills) | MIT, © 2026 ScrapeCreators ([permission notice](#mit-permission-notice)) | Structure adapted, text rewritten (D246): the section layout (when to use, workflow, output format, common pitfalls) and the idea of each of four research procedures, in Mark's skills `ad-library-teardown`, `competitor-social-research`, `comment-mining` and `social-listening-brief` (text only, no tools). No code, no script, no API route, no key and no paid service is carried: the four work with Mark's own browser and the read-only Agent Reach commands. |
| [mankidev/antialgorithm](https://github.com/mankidev/antialgorithm) | MIT, © 2026 mankidev ([permission notice](#mit-permission-notice)) | The skill `antialgorithm` (D398), granted to Lumi, Mark and Wren: the body of the upstream `SKILL.md` (commit c40b602, 2026-12-18), copied unchanged into `openbot/examples/freeduet/skills.yaml` behind one short FreeDuet note, marked as ours, that says its scripts and `visuals.md` are not in the member's computer; `tools: []`. Not carried: the scripts (`seed.py`, `moves.py`, `check.py`, `rough.py`, `history.py`), `visuals.md`, the translated READMEs and the images. The skill `antialgorithm-when-stuck` (D409) is the same body, unchanged, behind a note that limits it to when the person calls the ideas average or obvious, after a refused proposal, or when stuck; granted to Iris, Kai and Cam. |
| [unclejobs-ai/motion-video-skill](https://github.com/unclejobs-ai/motion-video-skill) | MIT, © 2026 unclejobs-ai ([permission notice](#mit-permission-notice)) | Ideas and structure only (D398), commit e26b9d4 (2026-11-17), the folder `skills/motion-video-production` (its text is Korean): the staged order, a check after each stage, the beat grid, the mix at -14 LUFS with a true peak of at most -1 dBFS and the written review after a contact sheet. Cam's skill `motion-video` is written in English for what his computer has; no text, script, gate or engine file is copied. The Remotion engine in that folder is not used (its licence asks a paid company licence from for-profit organisations with four or more employees); the skill names HyperFrames only. |
| [bradautomates/claude-video](https://github.com/bradautomates/claude-video) | MIT, © 2026 Bradley Bonanno ([permission notice](#mit-permission-notice)) | Method only (D406), commit 03ceb42 (2026-09-25), its `/watch` skill: ffmpeg frames at scene changes read together with a timestamped transcript. Our skill `reel-split` (Cam and Mark) is written here; no text or code of that repository is copied. Not taken: downloading with yt-dlp, the cloud transcription fallbacks and their keys, the Gemini engine, the setup scripts. |
| [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) (skills for Kai's `/` menu) | Apache-2.0, Copyright 2026 Abhishek Barali and contributors (its LICENSE and NOTICE are in `/opt/gamedev-skills` in the computer; both files are the same at commits c6ca6c4 and 2edd54a) | The skills `phaser-core`, `phaser-arcade-physics` and `game-feel` (D406), granted to Kai: the body of each upstream `skills/<group>/<name>/SKILL.md`, re-synced by D409 from commit c6ca6c4 to commit 2edd54a, unchanged, in `openbot/examples/freeduet/skills.yaml` behind one FreeDuet note that gives the source, the commit, the licence and the copyright line, says where the `references/` files are, and tells him not to install Playwright or a browser. Added by D409 with the same rules, commit 2edd54a, bodies unchanged: `game-loop` (Ultra only when the person asks in words, and the checkpoint helper is not in his computer) and `web-game-playtest` (no runner script, because `scripts/playtest.mjs` is not in his computer). The computer's copy stays at c6ca6c4 until its pin is moved in `openbot/agent-computer/Dockerfile`, which this change does not touch. Not carried: the other skills of the library (they stay readable at `/opt/gamedev-skills`). |
| [unclejobs-ai/motion-video-skill](https://github.com/unclejobs-ai/motion-video-skill), reference analysis | MIT, © 2026 unclejobs-ai ([permission notice](#mit-permission-notice)) | Method only (D409), commit e26b9d4 (2026-11-17): measuring a reference video into numbers (`scripts/ref-analyze.py`, `references/reference-analysis.md`), taking the targets from the reference, measuring the finished file the same way, and refusing "done" outside the tolerances (`harness/gate.py`). Our skill `reel-study` (Cam and Mark) and its script `openbot/examples/freeduet/reel-study/reel_measure.py` (copied into the computer image at `/opt/reel-study`, D485) are written here with ffmpeg and the Python standard library, with their own numbers and tolerances. No script, text or OpenCV code of that repository is copied. Not taken: OpenCV, the Remotion and HyperFrames engines, the Korean documents. |
| [fahniazz/claude-shorts-skills](https://github.com/fahniazz/claude-shorts-skills) | MIT, Copyright (c) 2026 Fahni ([permission notice](#mit-permission-notice)), as written in its LICENSE | Method only (D409), commit e744eb1: a format kept as numbers in a file per shipped video, a critic that scores against a written rubric, and a lessons file written from results. Used in `reel-study` (Cam and Mark) for the measured targets, the rubric scores and `lessons.md`. No text, rubric wording or script of that repository is copied. |
| [Jakeschincariol/youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill) | MIT, Copyright (c) 2026 Jake Schincariol ([permission notice](#mit-permission-notice)) | Method only (D409), commit a2feb21: a hook written in five versions and scored by fixed rules, keeping the top two; a title checked against the length at which desktop search and a phone feed cut it; dead air trimmed from the middle of a gap; the audience-retention chart read to find where viewers leave. Used in `hook-and-title-check` (Mark and Cam) and `reel-study` (Cam and Mark). No text, scoring table or script of that repository is copied. |
| [cth9191/animate](https://github.com/cth9191/animate) | MIT, Copyright (c) 2026 cth9191 ([permission notice](#mit-permission-notice)) | Method only (D409), commit 7e5eb56: a look taken from one or two references (palette, line, texture, motion, cut rhythm), a test frame set beside the reference, the person's thumbs-up before a look is saved, and no more than three check-ins, each one skippable. Used in `reel-study` (Cam and Mark), step 10. No style, kit or text of that repository is copied. |
| [Shubhamsaboo/awesome-llm-apps](https://github.com/Shubhamsaboo/awesome-llm-apps) (skill `thinking-out-loud`) | Apache-2.0 (its LICENSE; the skill's frontmatter says Apache-2.0, author Shubham Saboo) | The skill `thinking-out-loud` (D409), granted to Iris only: the body of `agent_skills/thinking-out-loud/SKILL.md` at commit 103bd4e, unchanged, in `openbot/examples/freeduet/skills.yaml` behind one FreeDuet note with the source, the commit and the licence. Not carried: its `references/` folder (the echo template is in the body). |
| [rebelytics/one-skill-to-rule-them-all](https://github.com/rebelytics/one-skill-to-rule-them-all) (task-observer), by Eoghan Henn / rebelytics.com | CC BY 4.0 | Ideas only (D407), commit bd8c798: one stored note per observed mistake, and "a mistake that comes back needs a structural fix, not a louder sentence". FreeDuet's text and code are its own; nothing is copied. |
| [yetone/magpie](https://github.com/yetone/magpie) | MIT, Copyright (c) 2026 yetone ([permission notice](#mit-permission-notice)) | Idea only (D407), commit 757c20d, its `LESSONS.md`: a lesson counted by the days it was seen, promoted after three. No code or text is copied. |
| [hindsightai/hindsight](https://github.com/hindsightai/hindsight) | MIT | Ideas only (D446, D447), its `hindsight-docs/docs/developer/observations.mdx` and `retrieval.md`: a belief keeps its evidence with exact quotes and a count and is refined, not overwritten; recall picks what fits the question. FreeDuet uses a keyword score of its own, and a rule changes only with the person's approval. Text and code are its own; nothing is copied. |
| [modelscope/ultron](https://github.com/modelscope/ultron) | Apache-2.0 | Ideas only (D449, D454, D455), its `docs/en/Components/SkillHub.md`, "Skill self-evolution": a skill from five similar memories and a revision at three new ones, a second model that labels each step, and a score a new version must beat. FreeDuet has its own text and code: Iris names the kinds, the server counts and checks the quotes, and only the person activates. Nothing is copied. |
| [lobehub/lobehub](https://github.com/lobehub/lobehub) | LobeHub Community License | Ideas only (D407), commit d09b0fa: an agent declares what it learned (a few times per task, with evidence), a later review applies only safe changes and proposes the rest. Its licence does not allow copying its code into FreeDuet, and none is copied. |

## MIT permission notice

The licence text below is the MIT permission notice, copied unchanged from the MIT licence of the ai-design-skills repository. Where a row of this file whose licence is MIT gives a copyright line, that line is the copyright notice that goes with this permission notice.

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Libraries added to the server for Gmail and Calendar with an app password (D24)

Installed from npm and used as they are, not copied into this repository. The first three are the direct dependencies of `openbot/server`; the rest come with them. None is MPL or copyleft: the one dual-licensed package, `@zone-eu/mailsplit`, offers MIT and is used under MIT. nodemailer's licence, MIT-0, is permissive but not literally MIT, Apache-2.0 or BSD: the maintainer accepted it by name on 17 November 2026.

| Library | Version | License | What it does here |
|---|---|---|---|
| [imapflow](https://github.com/postalsys/imapflow) | 2.11.0 | MIT, © Postal Systems OÜ | Reads the person's Gmail over IMAP, read-only (`EXAMINE`, `BODY.PEEK`) |
| [nodemailer](https://github.com/nodemailer/nodemailer) | 10.4.0 | MIT-0, © Andris Reinman | Sends an approved reply over SMTP |
| [node-ical](https://github.com/jens-maus/node-ical) | 0.27.6 | Apache-2.0 | Parses the calendar's secret iCal address, with recurring events |
| `@zone-eu/mailsplit` 5.4.30, `libmime` 5.6.4, `libqp` 3.0.1, `libbase64` 1.4.1 | as listed | MIT (`@zone-eu/mailsplit` is "MIT OR EUPL-1.1+", used under MIT) | Pulled in by imapflow: message and header decoding |
| `encoding-japanese` | 2.5.0 | MIT | Pulled in by imapflow and libmime: character-set conversion |
| `rrule-temporal` 2.2.8, `temporal-polyfill` 1.0.8, `temporal-utils` 1.0.4 | as listed | MIT | Pulled in by node-ical: recurrence rules and time zones |
| `temporal-spec` | 1.0.1 | Apache-2.0 | Pulled in by `rrule-temporal` and `temporal-polyfill`: types |
| `@types/nodemailer` | 8.0.2 | MIT | Development only: type declarations |

## Libraries added to the server to read a mail's HTML (D465)

Installed from npm and used as they are, not copied into this repository. Both were already in `openbot/bun.lock` through the app.

| Library | Version | License | What it does here |
|---|---|---|---|
| [parse5](https://github.com/inikulin/parse5) | 8.1.1 | MIT, © 2013-2019 Ivan Nikulin | Parses a mail's HTML as a browser would |
| [entities](https://github.com/fb55/entities) | 9.0.0 | BSD-2-Clause, © Felix Böhm | Pulled in by parse5: character references |
| [tldts](https://github.com/remusao/tldts) and tldts-core | 7.4.11 | MIT, © 2017 Thomas Parisot, 2018 Rémi Berson | The public list of names under which others register, to compare a link's words with its address |

## Python libraries in the member's computer image, for office files (D58)

Installed from PyPI when the `agent-computer` image is built and used as they are, not copied into this repository. `openbot/agent-computer/office-requirements.txt` pins every one to an exact version and to the hashes of its release files. The first seven are the libraries the members use; the rest come with them. Versions and licences are read from each installed package's own metadata (the licence of reportlab from its `license.txt`). As far as was checked, none of the installed libraries is used under a copyleft licence; the ones offered under more than one licence are used under the permissive one: cryptography (Apache-2.0 OR BSD-3-Clause), and, inside the compiled wheels, FreeType (FreeType License, the GPL-2 alternative is not used) and zstd (BSD). Where a licence is permissive but is not literally MIT, Apache-2.0 or BSD, the maintainer accepted it by name on 16 November 2026: Pillow, typing_extensions, defusedxml and cffi.

| Library | Version | License | What it does here |
|---|---|---|---|
| [python-docx](https://github.com/python-openxml/python-docx) | 1.2.0 | MIT | Makes, reads and changes Word (.docx) files (Wren) |
| [openpyxl](https://foss.heptapod.net/openpyxl/openpyxl) | 3.1.5 | MIT | Makes, reads and changes Excel (.xlsx) files; writes formulas but never calculates them (Penny) |
| [python-pptx](https://github.com/scanny/python-pptx) | 1.0.2 | MIT | Makes, reads and changes PowerPoint (.pptx) files (no member holds a skill for it yet) |
| [pypdf](https://github.com/py-pdf/pypdf) | 7.2.0 | BSD-3-Clause | Reads, merges, splits PDF files; used by `office-inspect` for a PDF's page count |
| [reportlab](https://www.reportlab.com/opensource/) | 5.1.0 | BSD (three-clause; text in its `license.txt`, © ReportLab Inc.) | Makes PDF files |
| [pdfplumber](https://github.com/jsvine/pdfplumber) | 0.11.10 | MIT | Reads the text and tables of a PDF. Installed without its `pypdfium2` requirement, so it cannot draw a page as a picture |
| [defusedxml](https://github.com/tiran/defusedxml) | 0.7.1 | PSF-2.0 (the package says "PSFL") | Installed so that openpyxl guards its XML parsing against entity attacks, which it does only when this is present |
| pdfminer.six | 20260107 | MIT | Pulled in by pdfplumber: reads PDF text |
| lxml | 6.1.3 | BSD-3-Clause | Pulled in by python-docx and python-pptx: XML. The wheel carries libxml2 and libxslt compiled in (MIT licences in its `LICENSES.txt`) |
| Pillow | 13.0.0 | MIT-CMU | Pulled in by python-pptx, reportlab and pdfplumber: images. The wheel carries compiled libraries, among them FreeType (used under the FreeType License; the GPL alternative is not used), libjpeg-turbo, libpng, libtiff, libwebp, libavif, lcms2, HarfBuzz, zstd and liblzma, with their licence texts in the wheel's `LICENSE`. Those texts were listed, not audited line by line |
| XlsxWriter | 3.3.1 | BSD-2-Clause | Pulled in by python-pptx: charts inside a presentation |
| et_xmlfile | 2.0.0 | MIT | Pulled in by openpyxl |
| typing_extensions | 4.16.0 | PSF-2.0 | Pulled in by python-docx and python-pptx |
| charset-normalizer | 3.5.2 | MIT | Pulled in by pdfminer.six |
| cryptography | 50.0.2 | Apache-2.0 OR BSD-3-Clause | Pulled in by pdfminer.six and pypdf: encrypted PDFs. The wheel carries OpenSSL compiled in |
| cffi, pycparser | 2.1.1, 3.12 | MIT-0, BSD-3-Clause | Pulled in by cryptography |

What was checked, and what was not. The search and the licence-file reading in this paragraph were made on 16 November 2026 in a sandbox install of the same packages, not in a built image; the check script is not in the repository. After the install, the image deletes three kinds of file, because they carry a copyleft licence: the reportlab wheel's sample font DarkGarden (GPL-2+ with a font-embedding exception, with its `copying-gpl` text), and the lxml wheel's two C header files `libcharset.h` and `localcharset.h` (LGPL-2+, build headers that nothing links or loads; python-docx, openpyxl and lxml were run again after deleting them). **pypdfium2** is not installed: its wheel bundles libraries nobody has audited. A search of the whole installed set for the words "GNU General Public License", "Lesser General Public License", "LGPL" and "GPL-2/3" in files outside the packages' own `dist-info` folders found, after those deletions, two lines in one file: comments in Pillow's `PIL/ImageCms.py` (lines 7 and 56) that say the code was "originally released under LGPL" and was donated to PIL; the file is part of Pillow under Pillow's own licence. The `dist-info` folders of Pillow, lxml, et_xmlfile, typing_extensions, charset-normalizer and cryptography mention GPL or LGPL, each as the alternative licence of a bundled library or as history, not as a licence we use: Pillow's licence file (texts of its bundled libraries), lxml's `LICENSES.txt`, the Python licence text in et_xmlfile and typing_extensions (which recounts that older Python releases were distributed under the GPL), charset-normalizer's `METADATA` (a note that chardet's historical implementation was LGPL and has been replaced), and cryptography's Rust software bill of materials (one crate offered as "Apache-2.0 OR GPL-2.0-only", of which Apache-2.0 is the one we use). Two things were read in Pillow's metadata and not resolved: its software bill of materials lists FriBiDi (LGPL-2.1+), which Pillow loads from the system only if a system copy exists, and no copy is in the wheel; and libimagequant (GPL-3+), which the metadata mentions and which is not in the wheel. Whether the finished image has a system FriBiDi is not known, because no image was built. The compiled libraries inside the Pillow, lxml and cryptography wheels were listed from their licence files, not audited line by line. reportlab also carries the Bitstream Vera fonts under their own free licence (`bitstream-vera-license.txt`, in the wheel). `office-inspect` itself, in `openbot/agent-computer/office-inspect/`, is FreeDuet's own code, written from scratch.

## LibreOffice in the member's computer image, for office files (D61)

Installed by `apt` when the `agent-computer` image is built, as a separate program that a member runs through a command (`office-convert`, FreeDuet's own script). None of its code is copied into this repository, linked with FreeDuet code, or modified, and its source is not redistributed by FreeDuet; it is the distribution's package from Ubuntu 24.04's own archive. **Rule, decided by the maintainer on 16 November 2026:** no GPL code is copied into or linked with FreeDuet; packages the distribution installs as separate programs, including LibreOffice's dependencies, are accepted and listed here.

| Project | License | What it does here |
|---|---|---|
| [LibreOffice](https://www.libreoffice.org/) 24.2 from the Ubuntu 24.04 archive (24.2.7 in the tests of 16 November 2026; the image does not pin the version), the Ubuntu packages `libreoffice-writer`, `libreoffice-calc`, `libreoffice-impress` and the `libreoffice-core`, `-common`, `-draw` and related packages they depend on | MPL-2.0 for LibreOffice's own code; the packages' copyright files also list the licences of the libraries bundled in them (Apache-2.0, BSD, MIT, LGPL-3+, MPL-1.1 and others, and GPL-2 and GPL-3+ for some of them) | Recalculates the formulas of a spreadsheet and converts a Word, Excel or PowerPoint file to PDF, headless, on a profile made for each call |
| `libpoppler134`, the distribution's package, a dependency of `libreoffice-core` | GPL-2, GPL-3, with Apache-2.0 parts, as its copyright file lists | Linked only by LibreOffice's separate helper program `xpdfimport` (PDF import); `soffice.bin` itself does not load it (checked with `ldd` on 16 November 2026 in the sandbox, not in a built image). FreeDuet does not use, copy or link it |
| `fonts-liberation` | SIL OFL-1.1 for the fonts; the GPL-2+ in its copyright file covers the Debian packaging files only | A font a PDF is drawn with |
| `fonts-dejavu-core` | Bitstream Vera licence (with the DejaVu changes in the public domain) | A font a PDF is drawn with |

**GPL-only programs that arrive as dependencies of the distribution's LibreOffice packages** (through libgpgme and the poppler library), all installed by the distribution as separate programs, not linked with FreeDuet code and not copied into this repository: `gnupg`, `gpg`, `gpg-agent`, `gpgsm`, `gpgconf`, `gnupg-utils`, `gpgv`, `dirmngr`, `keyboxd` and the poppler library named above. Further dependencies (PAM, adduser, ucf, libraries under LGPL and permissive licences) are listed in their own copyright files under `/usr/share/doc/<package>/copyright` in the image. The 116 packages were downloaded and their copyright files read on 16 November 2026 in the sandbox, not in a built image; no script for that reading is in the repository.

## Programs the images install

The Dockerfiles below install these packages and programs. Versions are given only where the Dockerfile pins them. Each row is listed under the rule in the LibreOffice section above. The image names match the folders under `openbot/`. Python libraries are listed in the Python section, and LibreOffice and its fonts in the LibreOffice section. The system packages that `playwright install --with-deps chromium` pulls in are not enumerated. The `server` image and the `agent-*` images not named in the table install no separate program, only language libraries (`bun install`, `pip install -r requirements.txt`), so they are not listed. The all-in-one image (`openbot/Dockerfile`) is not in `openbot/.github/published-images.json`.

| Image | Package or program | Version | Installed by | License |
|---|---|---|---|---|
| `agent-computer` | ca-certificates, curl, unzip, xz-utils | not pinned | the first `apt-get install` of the final stage | licence in the package's own copyright file |
| `agent-computer` | FFmpeg (`ffmpeg`, `ffprobe` and their libraries) | 8.1.4 (`FFMPEG_VERSION`, commit in `FFMPEG_SHA`) | built from the official source in the `ffmpeg-build` stage (D478) | GPL-2.0-or-later: built with `--enable-gpl`, without `--enable-version3` or `--enable-nonfree` (the section "FFmpeg in the member computer" below) |
| `agent-computer` | the libraries that FFmpeg links | not pinned | the first `apt-get install` of the final stage, from the Ubuntu 24.04 archive | listed in the section "FFmpeg in the member computer" below |
| `agent-computer` | git, python3, python3-venv | not pinned | the first `apt-get install` of the final stage | licence in the package's own copyright file |
| `agent-computer` | Node.js and npm | 24.18.1 (image tag) | copied from the `node` image | MIT for Node.js's own code (© Node.js contributors); the components it bundles keep their own licences, listed in Node's LICENSE file |
| `agent-computer` | Bun | 1.4.3 (image tag and digest) | copied from the `oven/bun` image | to confirm |
| `agent-computer` | Playwright | 1.62.1 (`PLAYWRIGHT_VERSION`; locked in `openbot/agent-computer/bun.lock`) | `bunx --bun "playwright@${PLAYWRIGHT_VERSION}"` | Apache-2.0 (the LICENSE file in the npm package) |
| `agent-computer` | Chromium | not pinned in the Dockerfile | `playwright install --with-deps chromium` | to confirm |
| `agent-computer` | LibreOffice and two fonts | not pinned | the `apt-get install` step for LibreOffice, which also deletes its launcher links from `/usr/bin` (D85) | listed in the LibreOffice section above |
| `agent-computer` | Python toolkit | pinned in `office-requirements.txt` | the `pip install --require-hashes` step for the office toolkit | listed in the Python section above |
| all-in-one | ca-certificates, curl, unzip, xz-utils | not pinned | `apt-get install`, lines 34-35 | licence in the package's own copyright file |
| all-in-one | Node.js and npm | 24.18.1 (image tag, line 20) | copied from the `node` image, line 32 | MIT for Node.js's own code (© Node.js contributors); the components it bundles keep their own licences, listed in Node's LICENSE file |
| all-in-one | Bun | 1.4.3 (image tag and digest, line 21) | copied from the `oven/bun` image, line 33 | to confirm |
| all-in-one | Playwright and Chromium | 1.62.1 (`PLAYWRIGHT_VERSION`, line 26) | `bunx --bun "playwright@${PLAYWRIGHT_VERSION}" install --with-deps chromium`, line 37 | to confirm |
| all-in-one | s6-overlay | 3.2.1.0 (`S6_OVERLAY_VERSION`, line 100) | downloaded from GitHub, lines 105 and 111-115 | to confirm |
| all-in-one | postgresql-16, postgresql-16-pgvector | major version 16, as named | `apt-get install`, lines 174-175 | licence in the package's own copyright file |
| all-in-one | sudo | not pinned | `apt-get install`, line 200 | licence in the package's own copyright file |
| `whisper` | ffmpeg | not pinned | `apt-get install` in the runtime stage, line 40 | LGPL-2.1+ or GPL-2+, depending on the build Debian ships (line 104) |
| `whisper` | libgomp1 | not pinned | `apt-get install` in the runtime stage, line 40 | licence in the package's own copyright file |
| `whisper` | build-essential, cmake, git, ca-certificates | not pinned | `apt-get install` in the build stage, line 25 | none: not in the runtime image (only `whisper-server` is copied, line 43) |
| `agent-freeduet` | Node.js and npm | 24.18.1 (image tag, line 12) | node binary and global modules copied, lines 16-17; npm and npx linked, lines 18-19 | MIT for Node.js's own code (© Node.js contributors); the components it bundles keep their own licences, listed in Node's LICENSE file |
| `agent-freeduet` | @anthropic-ai/claude-code | 2.1.311 (`CLAUDE_CODE_VERSION`, line 22) | `npm install -g`, line 23 | to confirm |
| `supervisor` | SPIRE (`spire-server` binary) | 1.15.1 (image tag, line 8) | copied from `ghcr.io/spiffe/spire-server:1.15.1`, line 19 | to confirm |
| Compose only (not published) | BusyBox (`busybox:1.37`, the `spire-init` service) | 1.37 (image tag) | pulled as an image | GPL-2.0 (busybox.net) |

## Python libraries in the `agent-freeduet` image

Installed with `pip` from `openbot/agent-freeduet/requirements.txt`. Each licence below was read in the package's own metadata or licence file on 17 November 2026.

| Library | Version | License | What it does here |
|---|---|---|---|
| fastapi | 0.162.2 | MIT | The service's web framework |
| uvicorn | 0.38.0 | BSD-3-Clause | Runs the service |
| httpx | 0.28.1 | BSD-3-Clause | Calls to the server and to engines |
| PyYAML | 6.0.3 | MIT | Reads `engines.yaml` |
| pytest | 9.2.0 | MIT | Tests only |

## Local Whisper for dictation (D25)

Fetched or built on the person's own computer when they switch `FREEDUET_DICTATION=local` on, and used as they are. None of it is copied into this repository or shipped in an image FreeDuet publishes: `openbot/whisper/Dockerfile` downloads the source at a pinned tag and builds it there, and the model is downloaded on first start.

| Project | License | What it does here |
|---|---|---|
| [ggml-org/whisper.cpp](https://github.com/ggml-org/whisper.cpp) `v1.9.5` (commit `d1be6fde11ac6e0407606b4e42fe72d34add8037`) | MIT, © 2023-2026 The ggml authors | Built from source in the `whisper` image; its `whisper-server` transcribes the recordings on the CPU |
| [Whisper model files](https://huggingface.co/ggerganov/whisper.cpp) (`ggml-large-v3-turbo-q5_0.bin`, `ggml-large-v3-turbo.bin`, `ggml-small.bin`, `ggml-base.bin`), converted by whisper.cpp from [OpenAI Whisper](https://github.com/openai/whisper) | MIT, © 2022 OpenAI (the repository's own licence tag is MIT) | Downloaded on first start into a Docker volume and checked against a SHA-256 pinned in `openbot/shared/whisper-models.ts` |
| [Silero VAD](https://github.com/snakers4/silero-vad) v5.1.2, as `ggml-silero-v5.1.2.bin` from [ggml-org/whisper-vad](https://huggingface.co/ggml-org/whisper-vad) | MIT (the Silero VAD project's licence; the model card is to be checked) | Voice-activity detection for the local service, downloaded on first start and checked against a SHA-256 pinned in `openbot/shared/whisper-models.ts` |
| [FFmpeg](https://ffmpeg.org/), the Debian package | LGPL-2.1+ or GPL-2+, depending on the build Debian ships | Installed by `apt` while the `whisper` image is built, as a separate program the server calls (`--convert`), to read the browsers' WebM/Opus and MP4/AAC. Nothing links to it |
| [Google FLEURS](https://huggingface.co/datasets/google/fleurs), Italian test split | CC BY 4.0, © Google | The test audio and sentences for the proofs in `evals/dictation/`. Downloaded on the maintainer's computer into a folder git ignores; none of it is in this repository, except that a report can quote its ten worst lines |

The `whisper` image is listed in `openbot/.github/published-images.json`. Once an image is published, its FFmpeg (the Debian package, installed with `apt-get` in `openbot/whisper/Dockerfile`) brings GPL obligations that must be stated in this file at that time, if the Debian build is the GPL one (to confirm).

Until D478 the `agent-computer` image installed the Ubuntu 24.04 package `ffmpeg` 7:6.1.1-3ubuntu5 (checked on 18 November 2026 to be the GPL build). It now builds its own: see "FFmpeg in the member computer". The `whisper` and `voice` images install the `ffmpeg` package of their own base image, and their builds were not checked.

## FFmpeg in the member computer (D478)

The `agent-computer` image builds [FFmpeg](https://ffmpeg.org/) 8.1.4, unmodified, from [its source](https://github.com/FFmpeg/FFmpeg) at commit `b591b1fc0f69af869a2462963b96ef8aeeb456b6` (tag `n8.1.4`). It is a separate program the members run; no FreeDuet code is linked with it (D61). Built with `--enable-gpl`, because libx264, libx265 and vid.stab are GPL, so **these binaries and libraries are GPL version 2 or later**; without `--enable-gpl` FFmpeg's own code is mostly LGPL-2.1-or-later. No `--enable-nonfree`. The image holds `LICENSE.md`, `COPYING.GPLv2` and the source address and commit in `/usr/local/share/doc/ffmpeg/`. Whoever passes a built image on has the GPL's duties, including giving the corresponding source.

The libraries it links are the Ubuntu 24.04 packages, installed and never modified. The licences below were read in each package's copyright file on 31 December 2026:

| Library (package) | Licence | Used for |
|---|---|---|
| libx264 (`libx264-164`) | GPL-2.0-or-later | H.264 video |
| libx265 (`libx265-199`) | GPL-2.0-or-later | H.265 video |
| vid.stab (`libvidstab1.1`) | GPL-2.0-or-later | stabilizing |
| libvpx (`libvpx9`) | BSD-3-Clause | VP8 and VP9 video |
| SVT-AV1 (`libsvtav1enc1d1`) | BSD-3-Clause-Clear and BSD-2-Clause, with the AOM patent licence | AV1 encoding |
| dav1d (`libdav1d7`) | BSD-2-Clause | AV1 decoding |
| Opus (`libopus0`), Vorbis (`libvorbis0a`, `libvorbisenc2`) | BSD | audio |
| LAME (`libmp3lame0`) | LGPL-2.0-or-later | MP3 |
| libwebp (`libwebp7`, `libwebpmux3`) | BSD-3-Clause | WebP |
| Snappy (`libsnappy1v5`) | BSD-3-Clause | the HAP codec |
| libass (`libass9`) | ISC | burned-in subtitles |
| FreeType (`libfreetype6`) | FreeType Licence or GPL-2.0-or-later | text in the picture |
| HarfBuzz (`libharfbuzz0b`), Fontconfig (`libfontconfig1`) | MIT-style | text shaping, fonts |
| FriBidi (`libfribidi0`) | LGPL-2.1-or-later | right-to-left text |
| zimg (`libzimg2`) | WTFPL-2 | colour conversion (`zscale`) |
| GnuTLS (`libgnutls30t64`) | LGPL-2.1-or-later | HTTPS |
| zlib, bzip2, liblzma (`zlib1g`, `libbz2-1.0`, `liblzma5`) | Zlib, BSD-style, public domain | compression |

## Libraries added to the app for moving an engine by drag and drop (D275)

Used in `openbot/app/src/freeduet/engines-order-editor.tsx`. Pointer and touch dragging comes from the library; nothing of it is copied into the repository.

| Library | Version | License | What it does here |
|---|---|---|---|
| [@dnd-kit/core](https://github.com/clauderic/dnd-kit) | 6.3.1 | MIT, © Claudéric Demers | The mouse and touch sensors, the drag state and the collision detection |
| [@dnd-kit/sortable](https://github.com/clauderic/dnd-kit) | 10.0.0 | MIT, © Claudéric Demers | The sortable row of engine chips |
| [@dnd-kit/utilities](https://github.com/clauderic/dnd-kit) | 3.2.2 | MIT, © Claudéric Demers | The CSS transform helper |
| `@dnd-kit/accessibility` | 3.1.1 | MIT, © Claudéric Demers | Pulled in by `@dnd-kit/core`: the hidden instructions and the live region (`tslib`, already in the lockfile, is its only other requirement) |

## Font used by the app

Installed from npm and used as it is, not copied into this repository. No font file is tracked by git.

| Font | License | What FreeDuet uses |
|---|---|---|
| Inter (variable), through [`@fontsource-variable/inter`](https://www.npmjs.com/package/@fontsource-variable/inter) 5.3.0 | SIL Open Font License 1.1, Copyright 2016 The Inter Project Authors (the LICENSE file in the npm package) | The app's sans-serif face (`--font-sans` in `openbot/app/src/styles.css`), imported in `openbot/app/src/routes/__root.tsx` and `openbot/app/src/styles.css`, pinned in `openbot/bun.lock` |

The public site (`site/`) loads two more fonts from Google Fonts; neither is in the repository.

| Font | License | Where |
|---|---|---|
| Schibsted Grotesk | SIL Open Font License 1.1 | `site/tools/build.py` |
| IBM Plex Sans | SIL Open Font License 1.1 (read in the Debian `fonts-ibm-plex` copyright file, not upstream) | `site/tools/build.py` |

## The launch video

`site/video/freeduet-launch.mp4`, the video on the public site, and `assets/freeduet-launch.gif`, its preview in the README, were made again on 14 December 2026. The pictures are built from the site's own stylesheet, mascots and demo in `site/`, with a few task labels written for the opening scene. The sound track is synthesized by a script written for this video (sine waves, noise and filters in Python with NumPy and SciPy): it uses no samples, loops or third-party generator. The text in the pictures is set in Schibsted Grotesk, Plus Jakarta Sans and JetBrains Mono (each under the SIL Open Font License 1.1); no font file is in the video. The earlier video's sound track, made with a free generator whose terms were never checked, is no longer used.

## Crates of the desktop shell under MPL-2.0 (to confirm)

These are transitive dependencies locked in `openbot/desktop/src-tauri/Cargo.lock`; none is named in `openbot/desktop/src-tauri/Cargo.toml`. The lock file carries no licences, so each licence is to confirm with `cargo-license`.

| Crate | Version | License | What FreeDuet uses |
|---|---|---|---|
| `cssparser` | 0.36.0 | MPL-2.0 (to confirm) | Locked as a transitive dependency |
| `cssparser-macros` | 0.6.1 | MPL-2.0 (to confirm) | Locked as a transitive dependency |
| `dtoa-short` | 0.3.5 | MPL-2.0 (to confirm) | Locked as a transitive dependency |
| `option-ext` | 0.2.0 | MPL-2.0 (to confirm) | Locked as a transitive dependency |
| `selectors` | 0.36.1 | MPL-2.0 (to confirm) | Locked as a transitive dependency |

## Projects we studied but deliberately did not copy from

| Project | License | Why no code was taken |
|---|---|---|
| [nightly-labs/openbot](https://github.com/nightly-labs/openbot) | PolyForm Noncommercial 1.0.0 (from v0.1.12) | Not compatible with an MIT project that people may use commercially. Ideas such as importing agents from Grok Bot are implemented independently. |
| [browser-use/open-duet](https://github.com/browser-use/open-duet) | No license file | Without a license, the code is all rights reserved. Only the general idea of one-click decision cards informed our design. |

## Local brain for Windows (D298)

The native Windows version can run a model on the person's own PC. We build one program, `llama-server.exe`, in our CI from a pinned commit, and the launcher downloads the model from its own source. What is and is not shipped:

| Item | Licence | Shipped by FreeDuet? |
|---|---|---|
| [llama.cpp / ggml](https://github.com/ggml-org/llama.cpp) | MIT, Copyright (c) 2023-2026 The ggml authors | Yes, inside `llama-server.exe` (built from the fork below). The licence text travels with the build as `LICENSE-llama.cpp-fork`. |
| [PrismML's llama.cpp fork](https://github.com/PrismML-Eng/llama.cpp), commit `e3de715222b2667c54a267441159a5729f11155e` | MIT (it keeps the ggml authors' licence) | Yes, the binary built from that commit by `.github/windows/brain-build.ps1`. The source is not copied into this repository. It adds the PTQ1_0 ternary type and the Bonsai-2 runtime support. |
| [openset-llm](https://github.com/opensetlabs/openset-llm), commit `521d8b00edf08819373840da448897244a384678` | MIT, Copyright (c) 2026 Open Set Labs | Only in the optional "openset" CI variant of the build (its patch set and kernels, fetched at that commit and applied in CI, never copied here); its licence and NOTICE travel with that build. Its install script was read to take the fork commit and the model source. |
| Ternary-Bonsai-2-27B GGUF weights (PrismML), file `Ternary-Bonsai-2-27B-PTQ1_0.gguf` | Apache-2.0, Copyright 2026-present Prism ML, Inc. Its notice asks for attribution when the software is publicly deployed or redistributed ("Created using Bonsai by Prism ML.") | **No.** The weights are never in this repository, in a release or in an artifact of ours. The launcher downloads them from Hugging Face on the person's own command, pinned by revision and SHA-256 (`openbot/scripts/windows/brain-model.json`). The licence would allow redistribution with its text and notices; we do not rehost 6 GB. |
| LFM2.5-24B-A2B GGUF weights (Liquid AI), file `LFM2.5-24B-A2B-Q4_K_M.gguf` (D312) | [LFM Open License v1.0](https://huggingface.co/LiquidAI/LFM2.5-24B-A2B-GGUF/blob/f97fc8a443da86c71818adf91baecde5b7ef4c50/LICENSE), based on Apache 2.0. Section 5 ("Threshold") does not license commercial use by a company with annual revenue of 10 million US dollars or more; that binds each person who uses the model through FreeDuet. The launcher says so in its offer and tells the person how to choose Bonsai-2-27B instead. We did not read the licence text ourselves for this entry: check it at the link before relying on this summary | **No.** Never in this repository, a release or an artifact of ours. The launcher downloads it from Hugging Face on the person's own command, pinned by revision and SHA-256 (`openbot/scripts/windows/brain-model-lfm25.json`). It runs on mainline llama.cpp (MIT, the first row), commit `de96f03cdc2114d6f00a2eae251e8ec800957907`. |
| [Qwen3.8-27B](https://huggingface.co/Qwen) (Alibaba Cloud), the model Bonsai-2-27B is derived from | Apache-2.0, Copyright 2026 Alibaba Cloud | No (same as the row above: not shipped). |
| stories260K (a 1.2 MB test model, Karpathy's tinyllamas, GGUF copy in [ggml-org/models](https://huggingface.co/ggml-org/models)), loaded once by the launcher's load test | MIT, declared by the upstream model page [karpathy/tinyllamas](https://huggingface.co/karpathy/tinyllamas), read on 4 December 2026. The ggml-org copy's README states no licence ("Various models to be used in llama.cpp CI workflow. Do not use it in production."), so the copy's licence is **not verified** | **No.** Downloaded on the person's command, pinned by revision `96f460f9c1e2ca43d0adc1c682b832525a2c0ea3` and SHA-256 (`openbot/scripts/windows/brain-probe.json`). |

The licences above were read on 3 December 2026 from the projects' own pages and files (the Hugging Face page of the weights through a web fetch, so its text was summarised, not read byte for byte).

## Software FreeDuet connects to and may ship in member computers

| Project | License | Use |
|---|---|---|
| [ArtCraft apps](https://github.com/storytold) (PhotoCraft, PdfCraft and others) | Apache-2.0; PhotoCraft MIT or Apache-2.0 | Planned, not shipped: no image carries them today. When they are added they will be installed unmodified in member computer images and driven through their own CLI or MCP server, with their license and NOTICE files. |
| Lemo-Opuscar (outside library, named by the `film-in-code` skill) | Code MIT; its `*.md` guides CC BY-NC, as `CLAUDE.md` states | Optional, installed by the person; the member installs nothing until the person agrees. Its guides are never copied or paraphrased into this repository (`CLAUDE.md`). |
| [HyperFrames](https://hyperframes.heygen.com/introduction) (outside tool, named by the `motion-video` skill) | Apache-2.0, as the source skill states; GSAP's own free licence for the animation | Optional, installed by the person; Cam installs nothing until the person agrees. Not copied into the repository. Licence taken from the unclejobs-ai skill's engine table, not re-read at the HyperFrames repository (D398). |
| [ffmpeg-skill](https://github.com/kajisho5/ffmpeg-skill) (editing tools for Cam, D423) | MIT, Copyright (c) 2026 kajisho5 (its LICENSE is in `/opt/ffmpeg-skill` in the computer) | Installed in the member computer image, unmodified and read-only, from commit 6e452fe: `scripts/`, `templates/`, `mcp/` (not wired to any member), `SKILL.md`, `README.md`, `LICENSE`, `package.json`, `docs/contract.md` and ten files of `references/`. Not carried: benchmarks, demos, fuzz, tests, evals, site, brand and the changelog. None of its text is copied into this repository; the skill `video-tools` is ours. |
| [Archify](https://github.com/tt-a1i/archify) (read for the diagram maker of Ada, Vera and Sofia, D439) | Apache-2.0 (its LICENSE, read at v3.4.0, commit 50e924b) | A reference only: no code, text or asset of it is carried, installed or run. `examples/freeduet/diagrams/` and the skill `diagram` are written for FreeDuet. |

## Planned reuse (not yet in the code)

| Project | License | Planned use |
|---|---|---|
| [The Agency](https://github.com/msitarzewski/agency-agents) | MIT | Starting profiles for some pack members, adapted, with the source and license named in each member |
| [OpenMausBot](https://github.com/milind-soni/OpenMausBot) | Apache-2.0 | Grok Build CLI driver and team playbook format, ported with attribution |
| [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) | Apache-2.0, © 2026 Abhishek Barali and contributors | 79 game-development skills and their router, installed unmodified at a pinned commit for the game-development role of the catalogue (Kai, D149). Its LICENSE and NOTICE files ship with it. |
| [ai-continuity](https://github.com/MarcoDeliaBot/ai-continuity) | MIT, © 2026 Marco D'Elia | The checkpoint schema (objective, constraints, completed, decisions, in_progress, changed_files, verification, blockers, next_steps; phases planned, in-progress, blocked, complete) and the `.ai/handoff/<run>/history/*.json` layout, for the whiteboard file in a member's computer (D248). Our own small writer and reader; no script of theirs is carried |

## Ideas adapted for Sofia's skills (D320)

Sofia, the teacher, holds four skills. The text of each is written for FreeDuet and no file of the projects below is copied; three take an idea from a project that is MIT licensed, and the licences were read in each project's own LICENSE file on 10 December 2026.

| Skill | Idea taken from | License |
|---|---|---|
| `mastery-tutor` | [sanyuan0704/sanyuan-skills](https://github.com/sanyuan0704/sanyuan-skills), the `sigma` skill: diagnose, ask, advance only on mastery, a learner profile and a session file for each topic | MIT, Copyright (c) 2025 sanyuan0704 |
| `spaced-review` | [NousResearch/hermes-agent](https://github.com/NousResearch/hermes-agent), the `memento-flashcards` skill: cards kept in files, free-text answers graded by the tutor, a next review date | MIT, Copyright (c) 2025 Nous Research |
| `blind-spots` | [RoundTable02/tutor-skills](https://github.com/RoundTable02/tutor-skills): one file for each area with the attempts, the correct answers and notes on the errors | MIT, Copyright (c) 2026 tak |
| `language-tutor` | Written for FreeDuet from the general idea of a language tutor. Two public language-tutor skills were looked at, and no text was taken from them, because no licence could be read in either (one repository has no licence file, the other could not be read) | None needed |

## A local voice, referenced and not bundled (D321)

FreeDuet can read a member's reply aloud through any speech server in the OpenAI format that the person runs on their own machine or home network (`docs/VOICE.md`). We ship no speech code and no model. The reference server and model are named in the guide; the person pulls them from their own sources.

| Component | License | Shipped by FreeDuet? |
|---|---|---|
| [Kokoro-FastAPI](https://github.com/remsky/Kokoro-FastAPI) (image `ghcr.io/remsky/kokoro-fastapi-cpu`) | Apache-2.0 | No. Referenced in `docs/VOICE.md`; the person runs the image. |
| [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M), the voice model | Apache-2.0 | No. The image downloads it. |

## Sofia's local voice (D410)

FreeDuet can read Sofia's replies aloud with OmniVoice on the person's own computer (`openbot/voice/`, `docs/design/voice.md` S5). The service pins the OmniVoice library as a dependency (`openbot/voice/requirements.txt`). **FreeDuet ships no model weights.** The person downloads them from Hugging Face, after the app has shown the notice below and the person has confirmed.

| Component | License | Shipped by FreeDuet? |
|---|---|---|
| [OmniVoice](https://github.com/k2-fsa/OmniVoice) (`omnivoice` 0.2.1, the code) | Apache-2.0 | Installed as a dependency into the `voice` image (with torch 2.13.0 and torchaudio 2.11.1, CPU builds, under their own licenses) |
| [k2-fsa/OmniVoice](https://huggingface.co/k2-fsa/OmniVoice), the model weights (`model.safetensors`) | CC-BY-NC: non-commercial use only, because of the data they were trained on (the model card's words) | No. The person downloads it at a pinned revision; every file is checked against a pinned SHA-256 |
| `audio_tokenizer/` in that repository, a copy of [bosonai/higgs-audio-v2-tokenizer](https://huggingface.co/bosonai/higgs-audio-v2-tokenizer) | Boson Higgs Audio 2 Community License Agreement (its own terms; its LICENSE file is downloaded and kept beside the weights). The file's header says it is based on the Meta Llama 3 Community License. Its terms are not summarised here: read the file | No. Same download, same checks |

The notice the person confirms before the download (in English and Italian) is in `openbot/voice/models.json` and names both licenses. The non-commercial weights make this voice a personal, optional download: a person or company who uses FreeDuet commercially has to check the licenses, or keep the browser voice.

## Loop guard (D392)

Paperclip (github.com/paperclipai/paperclip), MIT, Copyright (c) 2025 Paperclip AI — loop guard logic adapted from server/src/services/native-runtime/repeated-tool-failure-guard.ts

The idea and the two limits (a call refused twice is not run again; six stops end the turn) come from that file. The code in `openbot/agent-freeduet/freeduet/loop_guard.py` is written from scratch in Python for this runtime and shares none of its text. The MIT permission notice above applies.

## Team prompts

The starter team's prompts, all test cases and the documentation were written from scratch for this project. Pack members adapted from a public library name their source and license in their own description.

## Trademarks

FreeDuet is an independent project and is not affiliated with, endorsed by or sponsored by Anthropic, OpenAI, Google, xAI, Z.ai, OpenRouter or CopilotKit. Claude, Claude Code and Duet are trademarks of Anthropic. ChatGPT and Codex are trademarks of OpenAI. Gemini is a trademark of Google. Grok is a trademark of xAI. These names are used only to describe compatibility.
