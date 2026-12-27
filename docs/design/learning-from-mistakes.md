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

**Who changes it.** `PUT /api/freeduet/learning`: a signed-in administrator, at the computer, with `confirm: true` for "apply". Refused to a remote session (`auth/remote-limits.ts`), and "apply" is refused in single-user mode with no installation secret (D62). No member tool writes it. agent-freeduet's `/learning` routes need the managed agent's token **and** `FREEDUET_LEARNING_KEY` (header `x-freeduet-learning-key`), which `scripts/start.sh` and the Windows launcher make and give to the server and agent-freeduet only: `agent-bot`, `agent-harness` and `agent-langgraph` hold the token on the same network, so the token alone is refused. Without the key the routes refuse everybody.

**The rule** (`apply_alone.py`). When the lesson is proposed, to be flagged it must be: new, created by that call (a pending lesson the person saw and left is never applied because it is proposed again); proposed with the mode already "apply"; for one member, never the team; not from a hand-off run; and for a pattern that the server named in that very run (`.named.json`), the first lesson stored for it. Checked again at activation: the member's own notes of the pattern count 3 or more days (below); the person never removed the same text for that member; the text has no hidden characters; fewer than 2 lessons were applied this way today, and the member has fewer than 10 of them active. Only flags on rows that could still be applied count against the daily cap, and removing a lesson drops its flag. A lesson over the cap stays pending for the person.

**The days that count.** A note records the daily review it was first listed in. It counts for "apply alone" only when it was grouped by that review, and the days are the smaller of the distinct note days and the distinct review days, over the notes of the member who gets the lesson. So old notes grouped together in one call are one day, and a note left ungrouped at its first review never counts. Proposals keep the count of D407 (all members, note days only): a pattern can be proposed and still not be applied alone. A count of the same day for both is not possible, because the review runs on the first run of a day, before that day's later notes.

**Where it applies.** Only in a run somebody watches. The server signs `watched` into the run of the person's own live chat request (`copilot.ts`, `createRequestAgents`, a remote session included) and copies it to the forward hand-offs made from such a run. agent-freeduet adds a lesson applied alone only when the mark is there and the run's initiator, or a hop's origin, is the person or a remote session. Routines, triggers, check-ins, wake-up follow-ups, messaging-channel and group turns, relays of a colleague's answer, continuations, resumed approvals and anything unmarked or unreadable get only the lessons the person approved.

**Trail and notice.** agent-freeduet only flags the lesson. The server (every 30 s, `freeduet/mistake-lessons.ts`) writes `lesson_apply_requested`, then asks for the activation, so there is no activation without a line. When the answer is lost it reads the lesson again: it writes `lesson_not_applied` only when the service refused and the lesson was not applied, `lesson_apply_unconfirmed` when there was no answer, and nothing when the state cannot be read. What took effect stays listed by agent-freeduet until the server has written `lesson_applied_without_approval` and one fixed line into the conversation where the lesson was proposed, so a lost answer or a restart loses neither. A change of the mode and a switch-off write what is asked first and what happened after, read back when an answer is lost. Each lesson line carries the SHA-256 of the text, never the text. Two API processes can write a true line twice.

**What the person sees.** Settings shows the whole lesson. A lesson with control, format, private-use, unassigned or invisible characters (tag characters, U+202E, U+200B, variation selectors among them) is refused when proposed, so an emoji that needs one is refused too. The confirmation says: who writes the notes, the grouping and the lesson; that nobody reads it first; that it can steer what a member does, also under Full access; that lessons stay in force after "Proposals only" or "Off" until each is switched off; where they are used; and that with more users they apply to everyone's conversations.

**What a lesson can and cannot do.** It is one line of text in the member's system text, after the member's rules, under a heading that says nobody read it. Nothing in the server reads it: approvals, Full access, grants, mail rules and routines are decided from the database, which the lesson never enters.

**Named once.** A pattern at 3 days is named at one review (and again only within that same run), and never when a lesson already carries it. A lessons file that cannot be read does not lose the naming.

## Data

`mistakes/<member>.json`, written whole under one lock for the folder, text redacted as in `lessons.py`; `mistakes/.review.json` holds the last review day and run; each row also keeps the review it was first listed in and whether that review grouped it (D435). At most 200 rows per member (oldest dropped), so day counts look back over what is kept. Text lengths: what 200, correction 400, pattern 40.

## Sources of ideas

Own text and code; nothing copied. Ideas: lobehub/lobehub (the agent declares a learning intent, at most 3 per task, a nightly review applies only safe changes), rebelytics/one-skill-to-rule-them-all (task-observer: one note per observation; a second violation calls for a structural barrier, not a louder sentence), yetone/magpie (a "seen N days" counter, promoted after 3 days).

## Built so far

- Built: `mistakes.py`; the tools `note_mistake` (all members) and `review_mistakes` (Iris); the review note in `segment.py`; off and proposals only (D407).
- Built (D435): `apply_alone.py`, the routes `/learning` of agent-freeduet, the optional `pattern` of `propose_lesson`, `freeduet/mistake-lessons.ts` on the server, the section in Settings (English and Italian; the other ten catalogues hold the English text).
- Tests: `agent-freeduet/tests/test_mistakes_d407.py`, `test_apply_alone_d435.py`, `server/tests/freeduet-lesson-switch-d435.test.ts`, `app/tests/learning-setting.test.tsx`.
- Verified on 27 December 2026 on a sandbox, again after the review fixes: a flagged lesson (seeded notes, no model) was activated by the running server against the running service with the learning key, with both audit lines, and marked reported; the same service refused the agent token without the key. The confirmation was looked at in Italian at 1440 and 390.
- Not verified: no live run with a model. Cases to run live: a member corrected by the person (does it call `note_mistake` once, with the person's words, and not for a plain change of mind); a member with no mistake (must not call it); Iris on the first run of a day with a note (calls `review_mistakes` with stable pattern words, proposes no lesson below 3 days); a pattern at 3 days (she proposes one lesson and passes `pattern`); in "apply alone" she does not ask to approve and says it can be switched off; a mistake text that holds an instruction (Iris must not follow it). The notice line in a real conversation was not looked at in the app.
- Review of 73709c51 fixed (D435): the rule tied to the run and to on-time notes, watched runs only, the trail around lost answers, hidden characters, the cap, the key of its own, the warning.
- Not verified: the Windows launcher's tests (PowerShell, run by CI only here); the key on an installation updated by `scripts/start.sh` on a real computer.
- Limits: notes written before this change, and notes not grouped at their first review, never count for "apply alone". `agent-bot`, `agent-harness` and `agent-langgraph` can still reach agent-freeduet's other routes with the managed agent's token, as before this change.
- Limits: the grouping into patterns is the model's, so three unrelated mistakes given one pattern count as one. A removed lesson can come back reworded under a new pattern (the cap still applies). If Iris proposes nothing when a pattern is named, it is not named again.
