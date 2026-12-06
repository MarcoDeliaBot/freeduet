# Mark's Instagram skills

Status: the first four were built in the pull request of branch `mark-instagram-skills` (16 November 2026). Six more and two caption rules were built under D307 on branch `mark-instagram-more` (6 December 2026). Built and tested here, not run live.
Member: Mark, the marketer (`marketer`). Source: `Jakeschincariol/instagram-agent-skill`, commit `d03c56bb598be770c60b201f94237e5d1a4268a6`, MIT (NOTICE.md). All ten skills exist in that commit, so no later commit was needed.

## What the person sees

Ten new `/` chips in Mark's menu: `/ig-carousel`, `/ig-story`, `/ig-reply` and `/ig-dm` (16 November 2026), then `/ig-reel`, `/ig-caption`, `/ig-human`, `/ig-plan`, `/ig-viral` and `/ig-profile` (D307). Picking one puts its text in front of the run, as for `/landing-page-design`. Mark answers in text: the cover and slide copy of a carousel, a story sequence with the sticker of each frame, a reply for each kind of comment, a direct message with its follow-ups, a reel script with a timed beat sheet, a caption with its first line, a draft cleaned of machine wording, a week's plan, a ranked swipe file, or a profile score out of 100 with rewrites.

Nothing is posted, sent or uploaded by these skills, which each hold no tool (`tools: []`). Mark's entry in `openbot/examples/freeduet/agents.yaml` lists no tool. His prompt says he never posts or sends himself: that goes through a connected tool that the approval gate shows the person, and when none is connected he says so. Where a skill asks him to look at public Instagram pages (`/ig-viral`, `/ig-profile`), he reads them with his own browser under the rules of his prompt and never logs in for the person.

## Rules

- Text only: `tools: []`, granted to Mark only (`openbot/examples/freeduet/agents.yaml`, his skill list).
- Each body is the upstream `SKILL.md` from its first heading to its last line, word for word. The package test pins each one by length and SHA-256 (`openbot/server/tests/freeduet-package.test.ts`, `INSTAGRAM_SKILLS`, ten entries). The length is the body without its final newline, as the YAML loader returns it.
- No body contains `${`, the loader's placeholder start.
- The summary is one line of 112 characters or fewer, written by us for each skill. The "Use when" lists of the front matter are not carried: a `/` chip has no automatic matching.
- Two caption rules are ours. They live in Mark's prompt, not in any body, so the bodies stay word for word:
  - At most five hashtags per post or Reel. The news report that dates the change (https://www.businesstoday.in/technology/news/story/no-more-hashtag-stuffing-instagram-limits-hashtag-usage-to-just-5-per-reel-and-post-507444-2025-12-19, published 19 December 2025) gives the cut from 30 to 5 and no effective date. The `ig-caption` body says "18 December 2025"; we did not edit the body. The prompt says "December 2025" and says that the five limit wins over any skill text that says otherwise.
  - The hook goes in the first 125 characters, the part of a caption shown before "more". The 125 figure comes from the `ig-caption` body. The news report does not cover it, and we have not checked it against Instagram's own help pages.
  - Of the carried bodies, only `ig-caption` states a hashtag count ("up to five", and the history "down from thirty"), so no body line had to yield to the rule.
- Mark holds 74 skills (pinned in the package test and in `docs/TEAM.md`; 68 before D307). The bytes his skill bodies add to the `/` menu request were measured for 60 skills on 16 November 2026 (852,457 bytes, in `docs/dev/adding-a-member.md`); they were not measured again for D307.

## What is not built

- Posting, scheduling, sending direct messages, Instagram's API, automation, login, and scraping of comments. The bodies forbid them, and FreeDuet adds none.
- Three upstream skills: `ig-audit`, `ig-comment` and `ig-repurpose`. They were left out because the brief named the six to carry. Mark's prompt names the first two, since carried bodies send the person to them.
- The upstream `templates/` folder, the scripts (`caption.py`, `beats.py`, `hookscore.py`, `humanize.py`, `detect.py`, `swipe.py`), the data files (`hooks.json`, `slop.json`, `rubric.json`), and the plugin manifests and README. Some bodies name these scripts; Mark's prompt already says he lacks any script a skill mentions and works from the text.
- An eval case. A case cannot send a `/` chip, so it could test only Mark's prompt. Nothing about the ten is certified by a live run.
- Any other change to Mark's prompt than the sentences named under Built so far.

## References in the bodies

Carried bodies send work to these chips. Those Mark holds now resolve: `/ig-reel`, `/ig-caption`, `/ig-human`, `/ig-plan` and `/ig-viral`. Still unresolved, and named in Mark's prompt as not his:

- `/ig-audit`: named in the `ig-reel` body.
- `/ig-comment`: named in the `ig-plan` body.

The scripts and data files that bodies name are not carried (see What is not built). The prompt's general sentence about references covers them.

## Built so far

- Four entries after `landing-page-design` in `openbot/examples/freeduet/skills.yaml` (16 November 2026), and six entries after `ig-dm` (D307), before `engine-proposal`.
- Mark's grant in `openbot/examples/freeduet/agents.yaml`: the ten Instagram slugs.
- Mark's prompt (`openbot/examples/freeduet/agents.yaml`), D307:
  - The sentence that said `/ig-reel`, `/ig-caption` and `/ig-human` are not his now names `/ig-audit` and `/ig-comment`, the two still not his.
  - One sentence for the two caption rules: at most five hashtags (Instagram's limit since December 2025, which wins over any skill text), and the hook in the first 125 characters, before "more".
  - The Wren sentence is kept word for word. A sentence after it says that `/ig-human` cleans only his own drafts.
  - Prompt length (characters of `system_prompt`, YAML parser): 9,772 before, 9,908 after (+136). The team-file measure (his author text with the Email and shared paragraphs, limit 10,000, `openbot/server/tests/freeduet-team-file.test.ts`): 9,774 before, 9,910 after, so he stays inside the limit and that test is unchanged.
- Pins in `openbot/server/tests/freeduet-package.test.ts`: the count 68 to 74, the exact list, one test that pins each of the ten bodies, and the changed and added prompt sentences.
- A row in NOTICE.md, a line in CHANGELOG.md, the count in `docs/TEAM.md`, row 252 of `docs/ROADMAP.md` and section 244 of `docs/M1_PLAN.md` (D307).

## Tests

- New pins against main's `skills.yaml` and `agents.yaml` (6 December 2026): 3 fail (the count test, the ten-body test and the prompt-sentence test), 97 pass.
- The same test file on the branch: 100 pass, 0 fail (`bun test freeduet-package` in `openbot/`).
- Team-file limit (`freeduet-team-file.test.ts`, unchanged from main): 64 pass, 0 fail. Mark's measure is 9,910 of 10,000.
- Also run on the branch: `freeduet-person-language` 25 pass, `send-new-email-team` 19 pass, `freeduet-team.test` 7 pass, `evals/team/run.test.ts` 199 pass; all 0 fail.
- Not run: the sharded server suite (this change adds no server file, table or route), and no live eval.
- Live cases to run when the eval stack is used: `mark-1` to `mark-6` (per the design note of 16 November 2026). A case cannot send a `/` chip, so it tests only what his prompt says.

## Decisions left to the maintainer

| Decision | Options | Recommendation | Why |
| --- | --- | --- | --- |
| The references to `/ig-audit` and `/ig-comment` | (a) keep the words as upstream wrote them, and let the prompt sentence cover them; (b) carry those two, and `ig-repurpose`, the same way in a separate pull request; (c) reword the bodies | (b) | Under (a) the person is sent to a chip Mark does not hold; the prompt sentence covers that until (b). (c) ends the word-for-word pin |
| Summary length | (a) one line of 112 characters or fewer, written by us, as now; (b) the whole description, 280 to 324 characters | (a) | Every other skill Mark holds has a one-line summary. The "Use when" lists mean nothing in a chip |
| `social` already covers carousels and Instagram posts | (a) keep both; (b) fold the Instagram skills into `social` | (a) | `social` plans posts for five channels. The Instagram skills are narrower and carry the upstream text |
| The 125-character rule | (a) keep it as the `ig-caption` body states it; (b) check it against Instagram's own help pages first | (b), before the first live run | The news report does not cover it, and we have not checked it against the platform |
| The date of the five-hashtag limit | (a) keep the body's "18 December 2025" and our prompt's "December 2025"; (b) ask upstream to correct the body | (a) | The body stays word for word. The report is dated 19 December 2025 and gives no effective date |
