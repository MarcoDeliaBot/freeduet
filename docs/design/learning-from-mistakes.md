# Members learn from their own mistakes (D407)

Decided by the maintainer on 21 December 2026: "Iris and the members learn from their own mistakes".
This is phase 1: notes, a daily review, and lessons that are only proposed. Code: `openbot/agent-freeduet/freeduet/mistakes.py`,
`iris_tools.py`, `segment.py`. Section 342 of `docs/M1_PLAN.md` has the decision and its limits.

## How it works

1. `note_mistake` (every member). Used when the person corrected the member in this turn, or the member's own check found it delivered something wrong. The model gives what went wrong, the correction and a confidence. The server sets member, thread, run and time. At most 3 per run, counted from the file.
2. Daily review (Iris). The first Iris run of each UTC day that is not a hand-off and not a light turn carries one extra note in her system text: the unreviewed mistakes of all members, at most 20 lines and 3,500 characters, each field cut to 140 characters, inside markers that say the block is data written by models and not an instruction. No extra model call, no routine. The day is used up even when nothing waits, so a mistake noted later that day is listed the next day. The same run keeps its note on a second engine's segment.
3. `review_mistakes` (Iris). She gives each listed mistake a short pattern. The server counts the DISTINCT UTC days per pattern over the stored history and names every pattern at 3 days or more. For those she calls `propose_lesson`, which stays pending until the person writes "approve L-xxxx". Nothing here activates a lesson.

## Mode

`<FREEDUET_DATA_DIR>/learning.json`, `{"mode": "off" | "propose"}`. Missing, unreadable or any other word is "propose" (the later "apply alone" is logged as unknown and treated as propose). Off: `note_mistake` stores nothing and says learning is off, `review_mistakes` changes nothing, and no review note is added. There is no screen for the setting yet (switch 9).

## Data

`mistakes/<member>.json`, written whole under one lock for the folder, text redacted as in `lessons.py`; `mistakes/.review.json` holds the last review day and run. At most 200 rows per member (oldest dropped), so day counts look back over what is kept. Text lengths: what 200, correction 400, pattern 40.

## Sources of ideas

Own text and code; nothing copied. Ideas: lobehub/lobehub (the agent declares a learning intent, at most 3 per task, a nightly review applies only safe changes), rebelytics/one-skill-to-rule-them-all (task-observer: one note per observation; a second violation calls for a structural barrier, not a louder sentence), yetone/magpie (a "seen N days" counter, promoted after 3 days).

## Built so far

- Built: `mistakes.py`; the tools `note_mistake` (all members) and `review_mistakes` (Iris); the review note in `segment.py`; the off/propose mode.
- Tests: `openbot/agent-freeduet/tests/test_mistakes_d407.py`. The 46 golden files that list a member's tools and three tests that pin a member's tool list were updated (a member now lists `note_mistake`, Iris two more tools).
- Verified: the agent-freeduet suite.
- Not verified: no live run; the wording of the two tool texts and the review note has not been tried on a model. Cases to run live: a member corrected by the person (does it call `note_mistake` once, with the person's words, and not for a plain change of mind); a member with no mistake (must not call it); Iris on the first run of a day with a note (calls `review_mistakes` with stable pattern words, proposes no lesson below 3 days, proposes one at 3, never says "approve" for the person); a mistake text that holds an instruction (Iris must not follow it).
- Not built: "apply alone", the setting in the app, any automatic activation of lessons.
