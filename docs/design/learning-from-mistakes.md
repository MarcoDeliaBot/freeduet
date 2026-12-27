# Members learn from their own mistakes (D407)

Decided by the maintainer on 21 December 2026: "Iris and the members learn from their own mistakes".
This is phase 1: notes, a daily review, and lessons that are only proposed. Code: `openbot/agent-freeduet/freeduet/mistakes.py`,
`iris_tools.py`, `segment.py`. Section 342 of `docs/M1_PLAN.md` has the decision and its limits.

## How it works

1. `note_mistake` (every member). Used when the person corrected the member in this turn, or the member's own check found it delivered something wrong. The model gives what went wrong, the correction and a confidence. The server sets member, thread, run and time. At most 3 per run, counted from the file.
2. Daily review (Iris). The first Iris run of each UTC day that is not a hand-off and not a light turn carries one extra note in her system text: the unreviewed mistakes of all members, at most 20 lines and 3,500 characters, each field cut to 140 characters, inside markers that say the block is data written by models and not an instruction. No extra model call, no routine. The day is used up even when nothing waits, so a mistake noted later that day is listed the next day. The same run keeps its note on a second engine's segment.
3. `review_mistakes` (Iris). She gives each listed mistake a short pattern. The server counts the DISTINCT UTC days per pattern over the stored history and names every pattern at 3 days or more. For those she calls `propose_lesson`, which stays pending until the person writes "approve L-xxxx". Nothing here activates a lesson.

## Mode

`<FREEDUET_DATA_DIR>/learning.json`, `{"mode": "off" | "propose" | "apply"}`. Missing, unreadable or any other word is "propose". Off: `note_mistake` stores nothing and says learning is off, `review_mistakes` changes nothing, and no review note is added; lessons already in effect stay. "apply" counts only with `confirmed_at`, written when the person confirms the warning in Settings, so a bare "apply" written by hand before D435 (read as "propose" then) still means "propose".

## Apply alone (D435, switch 9 of "The person decides")

Off by default. Settings, "Learning from mistakes": Off, Proposals only, Apply alone.

**Who changes it.** `PUT /api/freeduet/learning`: a signed-in administrator, at the computer, with `confirm: true` for "apply". Refused to a remote session (`auth/remote-limits.ts`), and "apply" is refused in single-user mode with no installation secret (D62). No member tool writes it: agent-freeduet's own routes need the server's token. Each change is on the audit trail.

**The rule** (`apply_alone.py`; checked at the proposal and again at activation): the mode is "apply"; the lesson is for one member (never the team) and pending; it names a pattern the service counts on 3 or more different UTC days; that member is one of those who noted it; it is the first lesson stored for the pattern; the person never removed the same text for that member; fewer than 2 lessons were applied this way today, and the member has fewer than 10 of them active. A hand-off run flags nothing. A lesson over the cap stays pending for the person.

**Audit and notice.** agent-freeduet only flags the lesson. The server (every 30 s, `freeduet/mistake-lessons.ts`) writes the audit line, then asks for the activation, so there is no activation without its line. It then writes one fixed line, without the lesson's text, into the conversation where the lesson was proposed. Settings lists these lessons, each with "Switch off".

**What a lesson can and cannot do.** It is one line of text in the member's system text, after the member's rules, under a heading that says nobody read it. Nothing in the server reads it: approvals, Full access, grants, mail rules and routines are decided from the database, which the lesson never enters. It can still steer how a member uses what it may already do, including under Full access or a routine that acts without asking. The warning says so.

**Named once.** A pattern at 3 days is named at one review (and again only within that same run), and never when a lesson already carries it.

## Data

`mistakes/<member>.json`, written whole under one lock for the folder, text redacted as in `lessons.py`; `mistakes/.review.json` holds the last review day and run. At most 200 rows per member (oldest dropped), so day counts look back over what is kept. Text lengths: what 200, correction 400, pattern 40.

## Sources of ideas

Own text and code; nothing copied. Ideas: lobehub/lobehub (the agent declares a learning intent, at most 3 per task, a nightly review applies only safe changes), rebelytics/one-skill-to-rule-them-all (task-observer: one note per observation; a second violation calls for a structural barrier, not a louder sentence), yetone/magpie (a "seen N days" counter, promoted after 3 days).

## Built so far

- Built: `mistakes.py`; the tools `note_mistake` (all members) and `review_mistakes` (Iris); the review note in `segment.py`; off and proposals only (D407).
- Built (D435): `apply_alone.py`, the routes `/learning` of agent-freeduet, the optional `pattern` of `propose_lesson`, `freeduet/mistake-lessons.ts` on the server, the section in Settings (English and Italian; the other ten catalogues hold the English text).
- Tests: `agent-freeduet/tests/test_mistakes_d407.py`, `test_apply_alone_d435.py`, `server/tests/freeduet-lesson-switch-d435.test.ts`, `app/tests/learning-setting.test.tsx`.
- Verified on 27 December 2026 on a sandbox: a flagged lesson (seeded notes, no model) was activated by the running server against the running service, with its audit line, and shown in Settings.
- Not verified: no live run with a model. Cases to run live: a member corrected by the person (does it call `note_mistake` once, with the person's words, and not for a plain change of mind); a member with no mistake (must not call it); Iris on the first run of a day with a note (calls `review_mistakes` with stable pattern words, proposes no lesson below 3 days); a pattern at 3 days (she proposes one lesson and passes `pattern`); in "apply alone" she does not ask to approve and says it can be switched off; a mistake text that holds an instruction (Iris must not follow it). The notice line in a real conversation was not looked at in the app.
- Limits: the grouping into patterns is the model's, so three unrelated mistakes given one pattern count as one. A removed lesson can come back reworded under a new pattern (the cap still applies). If Iris proposes nothing when a pattern is named, it is not named again.
