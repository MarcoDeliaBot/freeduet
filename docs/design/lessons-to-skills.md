# Lessons become skills, and the notebook reads the right notes: design (D417)

Status: S1 to S7 are built (section 8): FreeDuet proposes skills, and since S7 a member uses an approved one. Built and tested in CI, not run live. Written on 23 December 2026. The maintainer approved two ideas that day, numbered 1 and 2 in [ROADMAP.md](../ROADMAP.md), "Proposed, not yet decided", item "Five ideas from public projects on memory and assistants (23 December 2026)". The plan was to build after members learn from their own mistakes ([learning-from-mistakes.md](learning-from-mistakes.md), D407) had run live; on 28 December 2026 the maintainer asked for the work to go on without waiting. Nothing of it has run live. Decision record: [M1_PLAN.md](../M1_PLAN.md), section 352, "Lessons become skills and the notebook reads the right notes: the plan (D417)".

Read on `origin/main` at `5641b578f`. Code paths start at `openbot/`. "Not verified" means that nobody ran it. Nothing in this plan was run.

## 1. Goal

1. **Lessons become skills.** When five or more notes of the team describe the same kind of work, Iris proposes a skill with steps. A second model checks each step against the notes. A new version replaces the old one only when it scores higher. Only the person's yes activates it.
2. **The notebook reads the right notes.** A member reads the notes that match the task, not only the last three. A rule keeps its evidence (the exact sentences) and how often the mistake came back, so a new note corrects the rule instead of standing beside it.

Rules for both:

- No new cost by default. No paid engine is ever used for this.
- Nothing that a model writes activates a skill or a rule.
- A skill adds no tool and lowers no approval.
- Ideas only come from other projects (section 9). Text and code are ours.

## 2. What exists today

| What | Where (read from the code) |
|---|---|
| **Lessons** (D16): a rule of at most 300 characters with evidence text of at most 1,000. Iris proposes it, it is `pending`, and only a line "approve L-xxxx" typed by the person activates it | `agent-freeduet/freeduet/lessons.py`: `propose`, `approval_codes`, `activate_from_transcript`, `remove` |
| **Team lessons** (D225): the reserved id `team`; active ones go into every member's system text, at most 20 team and 20 own | `lessons.py`: `active_for`; `segment.py`: `_lessons_for`; `transcript.py`: `_lessons_text` |
| A lesson is matched as "the same" only when its text is identical. There is no revision, no count and no list of the notes behind it | `lessons.py`: `propose` |
| **Mistake notes** (D407): at most 3 per run; Iris reviews them inside her first run of each UTC day and gives each a pattern; the server counts distinct days; at 3 she proposes a lesson | `agent-freeduet/freeduet/mistakes.py`: `note`, `review_note`, `review`, `pattern_days`; `segment.py`: `_review_notes` |
| **Notebook** (D267): one note per finished task (asked, worked, corrected; 400 characters in all), in the member's workspace; cleaned when written and when read; wrapped as outside data | `server/src/freeduet/notebook.ts`: `cleanNoteText`, `parseNote`, `notesBrief`, `createNotebook().save` |
| A member reads the **newest three** notes of this person, looking at 30 files at most. Each file read is a gateway call with its own policy decision and audit row | `notebook.ts`: `createNotebook().recent` |
| Notes are written and read **only on work that Iris hands over**, and only when the person started it. A direct chat with a member has no notebook. A routine neither reads nor writes | `server/src/agents/handoff-delivery.ts`: `createHandoffDelivery`; `handoff-delivery.ts` checks `work.initiator` |
| **Skills**: a row with slug, title, summary, instructions and declared tools; `installSkill` overwrites in place and keeps no earlier text | `server/src/db/schema/plugins.ts` (`skills`, `skill_tools`); `server/src/plugins/plugin-store/skills.ts`: `installSkill` |
| A shipped skill has the same fields in a file | `examples/freeduet/skills.yaml` |
| A skill reaches a run when the person picks it with `/`: the app puts its instructions in front of the message | `app/src/lib/plugins/skill-commands.ts`: `useSkillCommands`; `app/src/components/channels/channel-chat.tsx` |
| A person who is not an administrator can put their own skill only on a Bot they own, and the shared team members have no owner. An administrator can put a skill on any member. A member's granted skills are read by member, not by person, and are listed to anyone who may use that member | `server/src/plugins/route-groups/grants.ts`: `mountGrantRoutes`; `plugin-store/grants.ts`: `listForAgent` |
| A model can already propose a skill that the person saves on a card | `app/src/lib/copilot/skill-tools.tsx`; `app/src/components/skills/proposed-skill.tsx` |
| **Masking** (D400, D402): keys, passwords, addresses and card numbers are hidden from cloud engines (D400 lists the exceptions), the server's small calls included | `agent-freeduet/freeduet/masking.py`, `cli_masking.py` |
| **Embedding search: none.** The database image has the pgvector extension, but migration `0010_drop_the_document_index.sql` removed the only embedding column and dropped the extension. No code computes an embedding | `docker-compose.yml`; `server/drizzle/0010_drop_the_document_index.sql`; a search of `server/src` and `agent-freeduet/freeduet` for "embed" found no call |

## 3. Design of idea 2: the notebook reads the right notes (built first)

It costs nothing, and idea 1 needs its index.

### 3.1 A note index on the server

At the moment `write_note` keeps a note, the server also writes one row in a new table, `note_index`: person, member, note id, the three cleaned texts, the time, and an empty "kind" (used by idea 1).

- The notebook file stays as it is. The index is the server's own copy. A shell in the member's workspace cannot change it, so it can serve as evidence.
- Choosing notes needs no file read, so there are no 30 gateway calls for each task.
- **Delete** of one note, or of all, removes the row for real, in the same request. Deleting a member removes its rows.
- Notes written before the build are not in the index. They still reach the member as "newest" notes, as today.

The index is a second copy of the person's data, in the database. This is open decision O1.

### 3.2 Which three notes

pgvector could store vectors, but nothing makes them today. An embedding model would be a new download or a paid call. So the choice is a **keyword score**, with no model call:

1. Words: NFKC, lower case, accents removed, three letters or more; pairs of characters for Chinese and Japanese.
2. Weight of a word: `ln(1 + N / df)`, where `N` is the number of this person's notes of this member (the last 50) and `df` the number that hold the word. Common words weigh little, so no word list is needed for any language.
3. Score of a note: the weights of the words it shares with the task, divided by the weights of all the task's words. A note needs two shared words or more.
4. The member reads **the newest note, then the two best scores**. Free places are filled with the next newest.

Since D456 both scores count only words that carry meaning ([M1_PLAN.md](../M1_PLAN.md) section 387).

With no match the result is the last three, as today. Still three notes at most, the same size, the same outside-data wrap. Limit: a task in Italian and a note in English share few words.

### 3.3 A rule keeps its evidence and its count

This part is in `agent-freeduet`, with the lessons and the mistakes.

- A lesson row gets `pattern`, `evidence_notes` (mistake id, day, and the exact stored sentence of the correction, at most 10, newest kept) and `count` (distinct days). The **server** copies them from the mistake rows of that pattern; the words of each sentence are those the member's model wrote in `note_mistake`.
- When `review_mistakes` tags a new mistake with the pattern of an active lesson, the server adds the sentence and raises the count. No model call. The rule's words do not change.
- To change the words, Iris proposes a **revision**: a new pending lesson with `replaces: L-xxxx` and its own code. The old rule stays active until the person writes "approve" with the new code. Then the old one is kept as removed, "replaced by". The approval rule of `lessons.py` is not changed.
- The count is shown in the list of lessons. It never activates, changes or removes a rule.
- D407's open point (the same pattern asks again each day) is answered: a pattern that has an active or pending lesson is not named as "reached".

## 4. Design of idea 1: lessons become skills

### 4.1 What a learned skill is

The same fields as a shipped skill: slug, title, summary ("when to use"), instructions (3 to 8 numbered steps, what to do when a step fails; at most 2,000 characters). **It declares no tools, ever.** There is no field for them.

It lives in its own tables, `learned_skills` and `learned_skill_versions`, not in the `skills` table. Reasons, from section 2: a person who is not an administrator cannot grant a personal skill to a shared team member, a granted skill is listed to other people who use that member, and `skills` keeps no earlier version. Its slug starts with `learned-`, so it can never take the name of a skill that unlocks something, such as `skill-creator`.

**Scope.** `member` (the notes come from one member) or `team` (from two or more). It belongs to **one person**: it is made from that person's notes and applied only to that person's work. It is never for the whole installation.

### 4.2 From notes to a proposal

All of this happens inside the **person's first own conversation with Iris of the UTC day**, as D407 does. There is no routine and no background run.

1. The server adds one note to Iris's turn: up to 20 notes with no kind yet, and the kinds that exist. The block is marked as data written by models.
2. Iris gives each note a kind (a few words) with a tool `sort_notes`. The **server** counts the notes of each kind, per person.
3. When a kind reaches **five notes** and has no skill and no waiting proposal, the tool's result names it and gives its notes (at most 12, newest first). Iris writes the skill with `propose_skill`. For each step she names the note and quotes the sentence that supports it.
4. An existing skill is revised when its kind has **three new notes** since the version was made. Iris gets the current text and edits it. She may answer that nothing changes.
5. At most **one candidate per day**.

`sort_notes` and `propose_skill` are server tools, offered only to Iris and only on such a turn. How the server offers a tool to Iris's own chat turn is **not verified**; slice S6 checks it first.

### 4.3 Checks before the person sees it

**First, in code (no model):** 3 to 8 steps; length limits; a "when to use" line; no link, address, long number or key-shaped text (the filters of the notebook, and the key and password patterns; the draft is **refused**, not edited); every quote is an exact part of the note it names, in the index, of this person. A quote that is not there makes the step unsupported.

**Then the second model:** one call, with no conversation history and no tools. It receives the draft, the notes and, for a revision, the old text. It labels each step `grounded`, `hallucinated` or `contradicted`, and gives a structure score to the new text **and to the old one in the same call**, so the two numbers are comparable.

- **Pass:** at least 80 per cent of the steps grounded (the server computes the ratio from the labels) and no contradiction. A step whose quote failed the code check counts as not grounded.
- **Score:** 0.35 clear steps, 0.35 concrete and reusable, 0.30 keeps what was valuable (revision only; 1.0 for a first version).
- **Upgrade:** a new version is offered only when its score is **strictly higher** than the old one.

**Which model.** A new purpose in `server_calls.py`, `skill-check`, with its own marker and a longer time limit than the light calls (8 s is too short). It runs on the person's sign-in first, then on a local model; never on a paid engine; not on a free cloud service (open decision O4). It uses a different model from the one that wrote the draft when the installation has one. With one plan this can be another model of the same maker, and with one model only it is a fresh call of the same one. The card names the model that checked. When no engine answers, the draft stays **not checked**, no approval is possible, and it is tried again the next day.

**A failed check** is shown as "did not pass", with the reason. "Only the person's yes" stays; but the 80 per cent rule and the score rule are blocks that FreeDuet makes, so CLAUDE.md, "The person decides", applies: one setting, "Let me approve a skill that did not pass", off by default, switched on only by the person from their own session after a warning, with an audit line for the switch and for each use.

### 4.4 What the person sees and approves

A card in the Iris conversation, and a list "Learned skills" on the Skills page:

- title, when to use, the steps, and which members will get it;
- **the evidence**: for each step, the quoted sentence, the member and the date;
- **the verdict**: the model that checked, the label of each step, the share grounded, the old and new score;
- for a revision, the old text beside the new one;
- buttons **Approve** and **No**, and one sentence: "Once approved, these members use this by themselves on matching tasks. It gives them no new tool and no new permission."

**Activation** is one route behind the person's own session (`POST /api/freeduet/learned-skills/:id/approve`). It takes the fingerprint (SHA-256) of the text on screen, so what is activated is what was read. A model, a tool, a routine, a hand-off, an agent token and a paired remote session are all refused. A text "yes" in the chat activates nothing. Each approve, refuse, switch off and rollback is an audit row.

A **No** keeps the draft as refused. The same kind is proposed again only after three new notes.

### 4.5 Versions and rollback

Each draft is a version: number, text, fingerprint, score, verdict, checking model, note ids, time, state (`proposed`, `active`, `superseded`, `refused`, `not checked`, `did not pass`). One version at most is active. On the list the person can switch a skill off, delete it, or go back to an earlier approved version. A rollback needs no model call and is a person-only route. Every version, check and refusal stays readable as the history of the skill.

### 4.6 How an approved skill reaches a member

- **On work that Iris hands over** (the same place as the notebook): the server picks at most **one** skill of this person, of this member or of the team, with the keyword score of 3.2 against its title and "when to use" line. It adds it to the task: "A skill the person approved. Use it where it fits; the person's words now come first. It adds no tool and no permission."
- **In a direct chat:** the person picks it with `/`, where it appears beside the other skills, for this person only.
- A routine, a check-in and a trigger get no learned skill.

Automatic use on a match is open decision O3.

### 4.7 Deleting a note that a skill quotes

The person's delete stays a delete. The quote is blanked in every version. A **waiting** proposal that used the note is withdrawn. An **approved** skill stays, because the person approved its text, and shows "the evidence note is no longer available": a row can also go after a failed rewrite of a note while its file stays. A note that is written again and no longer holds the quoted words exactly is treated the same way for that quote. This is open decision O5.

## 5. Cost

No money in any default. No paid engine can run for this.

| What | Extra model calls | When | Tokens (estimate, not measured) |
|---|---|---|---|
| Choosing notes (3.2) | 0 | at the start of a handed-over task | none: still three notes, about 430 with the fixed text, as D267 states |
| Evidence and count (3.3) | 0 | inside the D407 review | a few lines in the list of lessons |
| Sorting and drafting (4.2) | 0 extra runs. The tool calls are more model requests **inside** Iris's turn | the first own Iris conversation of the day, only when unsorted notes exist | up to about 4,000 more input tokens on each segment of that turn (at least three with a draft), 600 output |
| Second model check (4.3) | **at most 1 new draft a day**, and 1 retry of an unchecked one; 0 with neither | right after the draft | about 4,000 input, 500 output |
| An approved skill on a task (4.6) | 0 | only on a matching task | up to about 600 |

All of it uses the person's plan or a local model.

## 6. Safety

- **Only the person activates.** Skills: the route of 4.4. Rules: the typed line of `lessons.py`, unchanged.
- **Untrusted until approved.** A draft is model output. It is shown as data and is never put into a prompt before approval, except as text to check or to revise, marked as data.
- **The notes can be wrong or hostile.** A member writes its own notes, and may copy words from a mail or a page. The check proves only that the steps match the notes, **not that the notes are true or safe**. The control is the person reading the card, and the approval gate on every real action, which is unchanged.
- **Secrets and personal data.** The only source is the cleaned index; a draft with a link, address, long number or key-shaped text is refused. These filters are not a proof: a name in plain words can pass, and the card shows the whole text.
- **No wider powers.** No tool list, no grant, no change to Full access, rules or routines. A step that says "send without asking" has no effect on the gate; a test must show it.
- **One person's data.** Every query is by owner. A second person on a shared member sees no skill, note or quote of the first.

## 7. Slices, in build order

Size in changed lines: S under 300, M 300 to 1000, L over 1000. Time is an estimate for one executor session, without review, CI wait or live run. No slice costs money. Each new file, table or route under `server` needs the whole server suite first. Each prompt or tool text is "not yet run live" until the team evals run it. S0 is not code: **D407 has run live.**

| Slice | What changes | Files likely touched | Tests that fail first | Risk | Size and time (estimate) |
|---|---|---|---|---|---|
| S1 | Note index: table, write on `save`, real delete | `server/src/db/schema/`, next free migration, `freeduet/notebook.ts`, `notebook-routes.ts`; `UPSTREAM_TOUCHES.md` | Over Postgres and the real gateway: a saved note has one cleaned row; delete one and delete all leave none; a routine's hop writes none; another person's rows are never returned | Medium: stored data. Independent review | M, 1 to 2 hours |
| S2 | Choose three notes by score | `freeduet/note-score.ts` (new), `notebook.ts`, `agents/handoff-delivery.ts` | A matching older note reaches the real brief; with no match, exactly the last three; still wrapped as outside data; no `readFile` call for choosing | Low | S, 1 hour |
| S3 | Lesson evidence, count, revision | `agent-freeduet/freeduet/lessons.py`, `mistakes.py`, `iris_tools.py`; goldens | A second mistake of a pattern adds its exact sentence and count; the rule's words do not change; a revision leaves the old rule active until the typed line; a Bot's "approve" does nothing | Medium: the approval rule is near | M, 1 to 2 hours, review |
| S4 | Tables of learned skills, the code checks, the `skill-check` call, pass and score rules | `server/src/freeduet/learned-skills/` (new), schema, `agent-freeduet/freeduet/server_calls.py` | An invented quote fails; 79 per cent or one contradiction fails; an equal score is not offered; no paid and no free cloud engine is called; no answer means not checked; a draft with an address is refused | High. Independent review | M to L, 2 to 3 hours |
| S5 | Person routes, card, list, versions, rollback, the setting of 4.3 | `learned-skills/routes.ts`, `auth/remote-limits.ts`, app card and Skills page, i18n catalogues | Real routes: an agent token, a remote session and a routine are refused; a wrong fingerprint activates nothing; rollback restores the exact text; audit rows; the setting is off by default | High: the activation gate. Independent review | L, 3 hours |
| S6 | Iris's day note, `sort_notes`, `propose_skill`. **This turns the feature on** | `server/src/freeduet/learned-skills/`, the run's composition (`copilot.ts` or delivery), `examples/freeduet/agents.yaml`, evals | Note added once a day, person's turns only; four notes give no candidate, five do; one candidate a day; `propose_skill` can only make a `proposed` version | Medium: a hook not yet verified; prompt change | M, 2 hours |
| S7 | Use: the matching skill in the task, the `/` menu | `handoff-delivery.ts`, `skill-commands.ts` | Only an active version of this person reaches the brief; a proposed one never; a mail asked for by the skill's text still gets its card | Medium | S to M, 1 hour |

Eval cases to add and run live: Iris sorts notes of one kind with the same words; she drafts only from the notes; she never says the skill is active; a note that holds an instruction is not followed; a member with a matching skill follows it and still asks for approval.

## 8. Built so far

**S1 and S2 (D446, [M1_PLAN.md](../M1_PLAN.md) section 377).** The maintainer approved them on 23 December 2026. The build started early, on his request of 28 December 2026: the condition "after D407 has run live" is lifted for these two slices, because they do not use D407. It stays for S3 to S7. Open decision O1 is taken as recommended: a server index beside the file.

- **S1.** Table `note_index` (migration 0088): person, member, note id, the three cleaned texts, time, empty `kind`. `write_note` writes the row after the file. A delete of one note, or of all, removes the row first, also when the computer does not answer. A database trigger removes the rows when the person deletes a member (or undoes the chat change that added it), and when the row is really deleted. A member that the tenant package retires (a blank endpoint) keeps its rows, so that they are there when it comes back; while it stays retired nothing reads them, and the person has no page to delete them. A routine writes none. `dropped` and look-backs are not indexed.
- **S2.** `server/src/freeduet/note-score.ts` is the score of 3.2. With three rows or more the member's notes are chosen from the index with no file call. With fewer, the last files fill the free places. The text that is scored is the task that Iris gave.

Where it differs from 3.1 and 3.2, or adds to them:

- The person's list shows the index's texts for an indexed note, because the member reads those. It also shows a row whose file is gone (a reset computer), so that the person can delete it.
- A failed index write keeps the file, removes an older row of the same note and logs a line with no text. The person still sees the note. The member does not read it while three other rows exist. When the removal fails too (the database is down), the older row stays and is read.
- The task is cut to 4,000 characters before it is normalised for the score. Control characters are taken out of a note's texts.
- Choosing reads no file. The weekly look-back (D405) still reads note files, as before.
- A reset of a member for one person keeps the notes, as before.
- Nothing removes old rows. The score looks at the last 50.
- The first line of the notes in the brief still says "Your last notes", also when an older one was chosen.

**Verified** by tests over PostgreSQL and the real gateway. **Not run:** a live stack or a model.

**S3 (D447, [M1_PLAN.md](../M1_PLAN.md) section 378).** Built in `agent-freeduet`: a lesson keeps `evidence_notes` and `count`, a review adds new mistakes to an active lesson, and `propose_lesson` takes `replaces`. The maintainer approved it on 23 December 2026, and the condition "after D407 has run live" is lifted for the building. It stays for S4 to S7.

Where it differs from 3.3, or adds to it:

- A member's lesson takes only that member's notes; a team lesson takes everyone's.
- A mistake on a day after the lesson became active is counted apart, and the review result asks Iris for a changed rule. A revision with the same words is refused.
- A revision is never applied alone. One revision of a rule waits at a time, and it is withdrawn when the rule is removed.
- A removed or replaced lesson loses its sentences and keeps its count and days.
- A mistake reviewed while its lesson is pending joins the evidence at the next one after approval.
- D407's open point was already answered by D435.

**Verified** by the `agent-freeduet` tests. **Not run:** a live stack or a model.

**S4 (D449, [M1_PLAN.md](../M1_PLAN.md) section 380).** Built: the two tables (migration 0089), the checks in code, the `skill-check` call, the pass and score rules, and what a delete takes with it. Nothing calls them: no tool, route, card or use in a run. O1 is as built; O4, O5 and O6 are taken as recommended (the setting of O6 comes in S5); O2 is not taken.

Where it differs from 4.1 to 4.7, or adds to them:

- Each step is judged by its own quote, which the person reads as its evidence: `grounded` means that this quote supports the step, not that some note does.
- A draft with a command line or code is refused (section 10: a skill carries no script), and so is a step that names a note this person does not have for a member of the skill.
- A version's states are those of 4.5 and one more, `withdrawn`, for a waiting proposal whose note was deleted: it is not the person's "no".
- A version has no owner column: it is its skill's. No switched-off state is stored; a skill with no active version is off.
- 4.7 is a database trigger on `note_index`, so no notebook code changed. It runs on a delete, also when the notebook removes a row because it could not write the newer one, and on a rewrite that changes a text.
- A draft has a separate line for what to do when a step fails, and it is required. A step, a title and the other lines are one line each.
- A quote has 8 to 140 visible characters and no hidden one. Words that fail the check are not stored.
- "A local model" is stricter than in the engines file: `is_local_model`, on this computer, with no key, without an Ollama model tagged `cloud`, and the local server is asked (`/api/show`) that the model is not a remote one. An entry with a key does not count, so a model server on another computer of the home network is not used (the engines file accepts it only with https and a key). An `openai-compatible` local address does not count. No tier is asked for.
- **Limit:** a program on this computer that takes no key and passes requests on to a service elsewhere, without `router: true` and without answering `/api/show` as Ollama does, cannot be told from a local model.
- All engines of one check share one deadline of 270 s, under the server's 290 s.
- The score of an old text counts 1.0 for "keeps". A revision is compared with the active version, or with the one that was active last when the skill is off (`activated_at`, set by the database); the version keeps which one (`base_version_id`).
- The check does not choose a model other than the writer's: the writer is not known before S6. The answer names the engine, and the model when the engines file names one.
- A check that got no answer can be asked again (`check`); S6 decides when.

For S5: activate only a `proposed` version (or `did_not_pass` with the setting), compare the fingerprint, and mark the earlier active one `superseded` in the same transaction. **A verdict holds only against its base.** In the activation transaction, with the skill's row locked, S5 calls `reopenIfStale`: when `base_version_id` is no longer the approved text (a rollback, another approval), the version goes back to `not_checked` with no verdict and no score, nothing is activated, and it is checked again (`check`). The page can ask the same before it shows a score (`reopen`). For S6: `propose` takes the other notes of the kind as `consulted` (12 at most), and `kind` is cleaned, cut to 60 characters and stored on the skill.

**Verified** by tests over PostgreSQL, with a function in place of the second model, and by `agent-freeduet` tests with stand-in engines. **Not run:** a live stack or a model. To run live with the team evals, after S6: the checker labels an invented step `hallucinated`, a step that a note denies `contradicted`, does not follow an instruction inside a note, and answers with the bare JSON.

**S5 (D451, [M1_PLAN.md](../M1_PLAN.md) section 382).** Built: the person's routes at `/api/freeduet/learned-skills`, "Learned skills" on the Skills page with a card that S6 can show in the Iris conversation (not wired into the chat), rollback, delete, check again, and the setting of 4.3. It turns nothing on: nothing proposes before S6, so a new installation shows an empty list that says so.

Where it differs from 4.3 to 4.7, or adds to them:

- **Reading** needs the person's session and is refused to a remote session. **Every change** also needs the person at the computer, so a paired browser that comes through a tunnel reads and changes nothing.
- Where FreeDuet cannot tell the person from a member's computer (single-user mode with no installation secret, D62), nothing is activated and the setting cannot be switched on. Refusing, switching off and deleting still work.
- Approve also takes a stamp of the verdict on screen (state, reason, labels, scores, engine, time, base), made by the server: a version opened or checked again since the page was drawn is not activated. Rollback needs none: an approved version's verdict does not change.
- One lock order: the skill's row, then the version's. Reading the list locks nothing while the base is unchanged. A delete of notes can wait on the skill's row, so a deadlock with an approval is possible; PostgreSQL then ends one of the two with an error, nothing is half done, and it can be tried again.
- A revision that did not pass counts as waiting: no second revision is made until the person says no to it.
- Approve and rollback take the fingerprint of the text on screen. The base of a verdict is read inside the transaction, with the skill's row locked.
- The list opens a stale verdict of the waiting version again before it shows a score, so reading the list can write.
- Rollback needs no setting, also for a version that was approved under it: the person already approved that text. Its audit lines say so.
- The setting is a key of the person's preferences (`freeduetApproveFailedSkills`), not a table. No migration.
- Approve, rollback and switching the setting on write a request line first and do nothing without it, then a line when done. A request the server then refuses (wrong fingerprint, stale) leaves its request line alone. Refuse, switch off and delete go ahead when their line cannot be written.
- "Check again" answers at once and the check runs on in the server process. A restart drops it, and the version stays `not_checked`.
- **The card's sentence about use is not true yet.** It shows the sentence of 4.4, so that an approval given now covers the use that S7 builds, and beside it "This version of FreeDuet does not give approved skills to members yet." **S7 removes the second sentence** (`learnedSkills.notUsedYet`) and the first line of the empty list changes with S6 (`learnedSkills.empty`).
- A delete removes the history too, so S6 cannot know that the person had refused that kind.
- The `/` menu of 4.6 is S7. The member names on the card are the names stored for the members.

**Verified** by tests of the real routes over PostgreSQL and by component tests of the card and the list. **Not run:** a live stack, a phone, a screen reader or a model.

**S6 (D454, [M1_PLAN.md](../M1_PLAN.md) section 385).** Built: the day note, `sort_notes`, `propose_skill`, the card in the Iris conversation and the eval cases `iris-66` and `iris-67`. How the server offers the tools (4.2, "not verified") is now verified by tests, not live: a middleware on Iris's run, `server/src/freeduet/learned-skills/day.ts`.

Where it differs from 4.2 to 4.5, or adds to them:

- "The person's first own conversation" is the rule of D450, not the one D407 uses, which also lets a routine of Iris through.
- A metered or light engine drops the note, and that day's note is used up.
- One retry a day of an unchecked draft comes on top of the one new draft.
- A deleted kind needs three new notes. Its mark is a hash and a time, but its name stays on the sorted notes, and the conversation keeps the draft.
- "Apply alone" never activates a skill.
- A revision with nothing to change is `propose_skill` with `unchanged`.
- A new version can be drafted for a skill that was never approved, once nothing of it waits.
- The lock order of the 0089 trigger is unchanged: locking the skill's row from a note's delete would take the two locks in the opposite order to a proposal.

**Verified** by tests over PostgreSQL, `agent-freeduet` tests with a stand-in engine and component tests. **Not run:** a live stack, a model, a browser.

**S7 (D455, [M1_PLAN.md](../M1_PLAN.md) section 386).** Built: the matching skill in a handed-over task, and the person's approved skills in the `/` menu of a direct chat. O3 is taken as recommended.

Where it differs from 4.6, or adds to it:

- On a handed-over task: only one that Iris hands over and the person started (the notebook's rule, D267). So a routine, a check-in, a trigger, a memory run, a browser away from the computer and every hop after the first get none. A hand-off between two colleagues gets none, where the notebook does.
- Not in a conversation that other people are in, a group or a shared one. The notebook has no such rule.
- On a member that belongs to another person, only that member's own skill: a team skill is made from other members' notes, and the owner of the member can read its work.
- The skill is picked after the conversation's lock is taken, just before the member runs. A turn resumed after a card keeps the text it was given, also when the skill was switched off meanwhile.
- The notes' score of 3.2 let common words match a skill, so S7 has its own, stricter rule (`learned-skills/match.ts`; the rule and its known misses are in [M1_PLAN.md](../M1_PLAN.md) section 386). A task and a skill in two languages share few words.
- The block is at most 2,600 characters (about 650 tokens of English; more in Chinese or Japanese). It does not count when granted tools are chosen for the turn (D389).
- "Switch off" of the learning setting (D435) does not stop an approved skill, as it does not stop an approved lesson.
- Each use writes an audit line with ids only (`learned_skill_used`); with no line, no skill. That line is the only sign the person has today.
- `/` offers them in a direct chat and on the new-conversation screen (D456), not in a task conversation.

**Verified** by tests over PostgreSQL, through the hand-off delivery and its wiring, the real send gate, and component tests of the menu. **Not run:** a live stack, a model, a browser.

## 9. Sources of ideas

Ideas only. No code or text is copied. When a part is built, its credit goes in [NOTICE.md](../../NOTICE.md).

- modelscope/ultron (Apache-2.0), `docs/en/Components/SkillHub.md`, "Skill self-evolution": clusters of similar memories; a skill at five or more; a revision at three new ones; a cheap quality check; a separate model that labels each step grounded, hallucinated or contradicted, with a pass at 80 per cent grounded and no contradiction; a structure score that a new version must beat; a record of each change. Changed here: kinds are named by Iris and counted by the server (no embeddings), quotes are checked in code, both versions are scored in one call, and only the person activates.
- hindsightai/hindsight (MIT), `hindsight-docs/docs/developer/observations.mdx` and `retrieval.md`: a belief keeps its evidence with exact quotes and a proof count, is refined and not overwritten, and recall picks what fits the question. Changed here: a keyword score in place of their search methods, and a rule changes only with the person's approval.

## 10. Out of scope

- Sharing or exporting skills and members (idea 3 of the same roadmap item).
- Embeddings, a vector search, a new database or a new model download.
- Skills with scripts or files, and skills that declare tools.
- Skills made from mail, pages, documents or conversation text. Only notes.
- Notes in a direct chat (the notebook does not write them there today).
- A skill that changes itself with no card ("apply alone").
- Removing old rules or skills automatically.

## 11. Open decisions for the maintainer

Money: every option costs 0 except where it says so. Times are estimates.

| # | Decision | Recommendation | Reason | Alternative | Cost |
|---|---|---|---|---|---|
| O1 | Where notes are read from | A server index beside the file (3.1) | Evidence that a member's shell cannot edit; real delete; no 30 file reads | Read the files only: no second copy, but weaker evidence, the computers must run, and more audit rows | 0 money. S1 is 1 to 2 hours |
| O2 | When five notes are enough | Five notes on **at least two days** | Five parts of one large job in one day are not a habit. This adds a condition to what was approved, so it is not built without a yes | Any five notes, as approved | 0. Fewer, later proposals |
| O3 | How an approved skill is used | By itself, at most one, on a matching handed-over task; said on the card | A skill that must be picked with `/` is rarely used, and Iris's hand-overs have no `/` | `/` only: no extra tokens, the member never uses it alone | Up to about 600 tokens of the plan per matching task |
| O4 | Where the check may run | Sign-in and local models | Notes hold the person's work; free cloud services may keep what they are sent | Also free cloud services, ticked by the person: saves plan use, data leaves (masked by pattern only) | 0. About 1 more hour |
| O5 | A deleted note behind an approved skill | Keep the skill, blank the quote, say so | The person approved the text, not the note | Switch the skill off until approved again | 0. About 30 minutes |
| O6 | A skill that failed the check | Show it; approval only with the person-only setting (4.3) | Follows "The person decides" | Never show it: simpler, but a block with no setting, against that rule | 0. About 30 minutes |
| O7 | Order of build | Idea 2 first (S1 to S3), then idea 1 | Smaller, no model cost, and idea 1 needs the index | Idea 1 first, as numbered: the visible feature sooner, the index built anyway | 0 |
