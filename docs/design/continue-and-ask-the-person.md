# A Continue button, and a colleague's question that reaches the person: design (D452)

Status: slices Q1 and Q2 (D453), C1 and C2 (D457) and Q3 (D458) are built ("Built so far"); none is run live. Written on 28 December 2026. The maintainer decided "design first" on 15 December 2026 for the two ideas of [ROADMAP.md](../ROADMAP.md) row 284. Decision record: [M1_PLAN.md](../M1_PLAN.md) section 383.

Read on `origin/main` at `6f8e2fd5f`. Code paths start at `openbot/`. Nothing was run: "read" means read in the code, "not verified" means not even that was confirmed.

## 1. Goal

1. **Continue.** Under a turn that stopped (a limit, a time limit, an engine that gave up), one button sends a reply that carries the work on.
2. **Ask the person.** A colleague's question in a hand-off that Iris does not answer reaches the person and is not lost.

Rules for both: no new cost by default, no approval gets weaker, nothing is done twice without the person knowing.

## 2. What exists today: a turn that stops

| Cause | How the turn ends (file, function) |
|---|---|
| A limit, one engine | `RUN_ERROR` with code `ENGINE_LIMITED` and the reset time in UTC: `claude_cli.py` `failure_event`, `engine_errors.py` `describe` |
| A limit, a chain of engines | The router tries the next allowed engine, or waits for a short hold. It stops with `ENGINE_LIMITED` when pinned, when all engines are held, or after `MAX_SWITCHES`: `engine_router.py` `Router.run`, `engine_notices.py` |
| Another engine failure | `RUN_ERROR` with the engine's words and no code: `claude_cli.py` `failure_event`. A provider's refusal can arrive this way, and no code tells it apart |
| Turn time limit (1,800 s) | `RUN_ERROR` "took too long", no code, no switch: `segment.py` `_drive_events`, `SEGMENT_TIMEOUT_SECONDS` |
| Silent stream | `RUN_ERROR` `AGENT_STREAM_STALLED`: `server/src/channels/stall-guard.ts`. Off unless `AGENT_STALL_TIMEOUT_MS` is set; `.env.example` sets 60 s |
| Stop pressed | No message: `channel-chat.tsx` `stopTask` |
| Loop guard, no answer text, ask-first question | A normal end with text (`RUN_FINISHED`): `loop_guard.py`, `report_guard.py`, `engine_router.py` |
| A hand-off leg that hits 10 min of silence or 25 min | `handoff-delivery.ts` `settled`; the person has "Try again" and "Dismiss" (D171, D172) |
| A routine's turn | "This routine failed: ..." in its conversation: `server/src/routines/runner.ts` |

- **What the person sees.** A red line under their message (`chat-transcript.tsx` `Stopped`; a sign-in problem gets `claude-connect-card.tsx`; the direct Bot chat draws its own in `routes/_authed/_app/bot.tsx`). It exists only for turns this page started, and a reload keeps it only in the same tab (`run-error-memory.ts`). Another device sees nothing.
- **The draft comes back.** When a turn fails after it started, the message stays in the transcript and its words go back into the composer (`channel-chat.tsx`, the `turnFailure` comment). Pressing Send repeats the whole request, also when tools already ran. Nothing warns.
- **A new message** starts a fresh `claude -p` from the whole transcript (D4, D6, `--no-session-persistence`). No CLI session is resumed. Tool results in the transcript are read again; a call with no result gets "Do not assume it succeeded" (`repair-history.ts`). Files on the member's computer stay. Whether the server's history keeps the half-written text of a failed run in every setup is not verified.
- **Checkpoints** are written after each segment (`app.py` `_record_segment`), but no code outside tests calls `latest_checkpoint`.
- **Parked messages** of a failed turn return to the queue as entries to retry (`conversation-view.tsx`, not tried).
- **Approvals** are stored rows and a waiting card ends a run without an error. What a new message does while a card is pending is not verified.
- **A new message also closes the older request** for D234: a colleague's later answer is then only reported, not acted on (`handoff-continue.ts` `requestIsOpen`).

## 3. What exists today: a colleague's question

- A colleague on a forward hop is one level deep, so it has **no `message_bot`** (`handoff-tool.ts`, depth cap 1). It cannot call Iris. It "asks Iris" only in the words of its answer (for example the "Questions" line of a read-back).
- It does have **`ask_person`**. The question is saved and listed for the person in the asking conversation, with a notification (`coordination-wiring.ts`, the `route`). No expiry was found.
- **The answer to that question goes to Iris, not to the colleague.** `question-resume.ts` `resumePersonQuestion` runs the bot of `questionConversationBot`, which is the source Bot, with "In response to your question: ...". Before D453 the message did not name the colleague; now it reads "In response to your question: (Kai asked) ...". Iris still has to hand the answer on.
- Iris's prompt says to pass a colleague's question on word for word (`examples/freeduet/agents.yaml`). In a continuation (D234) she can instead answer with `message_bot`. She cannot after the person wrote again, after six continuations, or for a request that was not typed. Nothing checks that she did either.
- **A relay that fails for good was dropped silently (fixed by D453).** `handoff-runner.ts` called `tell` only when `!work.answerIn`, and the work-status and stalled lists of `activity.ts` leave out rows with `answerIn`. Five attempts (`DEFAULT_MAX_ATTEMPTS`) pass in about four minutes of a busy conversation, and as fast when an engine limit outlasts them. The colleague's words still show under the hand-off line if that row was written (D330), but Iris never reads or passes on the question. Reproduced in a test for D453; the person now gets one fixed line.
- The person is also asked by approval cards, share questions (another person would read the content) and the ask-first engine question.
- A question answered this way resumes a run whose initiator is the person, and `full-access.ts` `effective` counts that as the person's own turn. So Full access, if on, applies in it, although it is not a live turn. This holds only for a question asked in the person's own turn: one asked in a hand-off or a routine keeps that origin (`question-resume.ts`, `resumePersonQuestion`) and gets no Full access as the person's turn. Read, not tested; `questions.ts` handles only the remote case.

## 4. Idea 1: the Continue button

### 4.1 When it shows

All of these hold. Any doubt means no button.

- The failed turn is the conversation's last, started by this page or remembered by this tab, and it had started on the server (otherwise the message is removed and the draft is enough).
- The error carries a code on an **allow list**: `ENGINE_LIMITED`, `AGENT_STREAM_STALLED`, and two new codes the service sets itself, `FREEDUET_TURN_TIMEOUT` and `FREEDUET_ENGINE_UNAVAILABLE` (no answer: a transient failure). No code, no button. So a provider's refusal, a bad request, a sign-in, a paid-engine or "too long" message never gets one.
- Not after Stop. Not while a run, a follow, a queued message, a waiting card or question, or a hand-off from this conversation is open.
- Never for a routine, check-in, trigger or relay turn: this page did not start it, so it has no error. A routine gets no button unless one is designed with the person.
- Channel chat first. The direct Bot chat later. Group chats are out.

### 4.2 After something may have happened

The page cannot know what a tool did (D424, D427: an action can be "outcome unknown"). So the rule is wide: **if the stopped turn made any tool call, the button shows with a warning** above it: "Some actions may already have happened. Check before you continue." It lists the calls by their plain titles and marks those with no result. The label becomes "Check, then continue". If the member has Full access on and there was a call, there is **no button** (open decision C2): a repeat would pass with no card.

### 4.3 What it sends

A normal message from the person, visible in the conversation, in the interface language (all catalogs):

- no tool call: "Continue from where you stopped. Do not repeat what you already wrote."
- with tool calls: "Continue from where you stopped. First check what was already done. Do not repeat an action that may have happened; if you cannot tell, ask me."

It goes through `say`, like typed text. It grants nothing. It holds no address, so D27 asks a card for any new mail (the earlier typed address is no longer the latest message). Full access applies as for any message of the person.

**Double sends.** The button locks on the first press and disappears when a run starts. It is tied to the last message id, so it goes when anything new arrives. A second tab meets the thread lock. A stale tab that has not synced is not covered: slice C2 checks whether the server can refuse a second "continue" for the same message id (not verified). The words are advice to a model: what stops a second real action is the approval card, which is unchanged.

**The restored draft.** When the button shows and tools ran, the words should not go back into the composer (open decision C3).

### 4.4 Limits, engines, phone

- The notice already names the reset time. The button stays usable: the person may have changed engine. A press while the limit holds gets the same notice; with one engine it is one refused CLI call.
- The next engine is chosen only by the router's existing rules (logins, then free, then metered). A paid engine runs only if the person had already switched it on with caps. The button changes no setting and never picks an engine.
- A phone or other remote session may press it. The message is marked remote like any other, so each action asks. The note is per tab, so the phone shows the button only for a failure it saw itself.

## 5. Idea 2: the question reaches the person

### 5.1 What counts as a question

Text is not guessed. A forward hop gets a small tool, `ask_iris` (`question`, at most 600 characters). It stores **one question on the hop**; a second call is refused. It costs no model call. `ask_person` stays for what only the person can settle.

### 5.2 When it passes to the person

Iris gets the question in her relay, marked as the colleague's words. It counts as answered when she sends a `message_bot` to that colleague for that hop in that turn. It passes to the person:

- **at once** when her relay turn ends without that, or when the relay is plain (she cannot hand off);
- **at once** when the relay fails for good;
- **after 10 minutes** when the relay has not run at all (conversation busy).

One open passed-on question per hop and per conversation. If Iris already asked the person something in words, the person may see it twice: the card says it is the same question.

### 5.3 Who, where, and the answer

- Only the owner of the request is asked. In a shared conversation, or when the colleague is another person's Bot, nothing is passed on automatically: the existing private-share rules apply.
- A waiting question in the asking conversation and in the inbox, "Kai asks: ...", with the existing notification. It reuses `person.question`.
- The text is shown as data. It is redacted by pattern (keys, passwords, card numbers); one that still looks like a key is not passed, and the card says so. No transcript, file or memory goes with it.
- The answer goes to Iris, with words the server writes: "Kai asked this; the person answered; send it to Kai with message_bot." The earlier hop has ended, so this is a new hand-off.
- **The answer grants no approval.** The resumed turn is marked as coming from a hand-off, not as the person's own, so D27 and Full access do not apply. Sends, payments and deletions ask as before.
- **A routine** passes the question the same way and does not wait. The answer resumes as a hand-off whose origin is the routine, so the unattended rules hold (D35). Changed after the review of Q3: resuming as the routine itself would have let "Act without asking" (D408) cover a turn that is not the routine's own run. A colleague's `ask_person` in a routine's, a trigger's or a remote session's hop resumes the same way.
- A question older than 7 days is closed with a line (open decision Q4).

## 6. Safety

- Neither part adds a tool that reaches an account, changes a rule or lifts a block. No new setting is needed: nothing is blocked.
- The button never sends by itself. No timer, routine or model can press it.
- A colleague's question is model text from possibly outside data. It never becomes an instruction: it is shown to the person, and returns to Iris marked as quoted.
- The allow list fails closed: an unknown code shows no button.

## 7. Cost

No money in any default. Tokens: a Continue press is one ordinary turn, which reads the whole transcript again (the size of any new message). `ask_iris` adds a tool definition to hop runs (about 100 tokens, estimate) and no call. An answered passed-on question is one Iris turn and one hop.

## 8. Tests

Each fails without the change.

- Codes: the real service sets the new codes for a time limit and a transient failure, none for a refusal or a sign-in.
- Button, through the real chat component: shown for each listed code; absent for no code, Stop, a queue, a pending card, a routine; warning with a tool call; absent with Full access and a tool call; two presses send one message.
- Gate, over the real server: after Continue, a mail to an address typed before asks a card.
- Question, over Postgres and the real runner: a relay with no `message_bot` makes one question; with one, none; a relay that gives up makes a notice; two calls of `ask_iris` store one.
- Answer: it reaches the colleague through Iris; with Full access on for both, a send in that chain still asks; a remote answer stays remote; another person sees nothing.
- Live evals, not yet run: Iris answers a colleague's question in the same turn; a continued turn checks before it acts; a member does not use `ask_iris` for what `ask_person` covers.

## 9. Slices, in build order

Size in changed lines: S under 300, M 300 to 1000. No slice costs money. Slices that touch `server` run the whole server suite first. Each new upstream file change gets a row in `UPSTREAM_TOUCHES.md`.

| Slice | What | Files likely touched | Risk, size | Independent review |
|---|---|---|---|---|
| Q1 | A relay that fails for good tells the person: one fixed line in the conversation with the colleague's name, no model call | `handoff-runner.ts` | Low to medium, S | Yes: stored data |
| Q2 | A question's answer names the colleague. The resumed turn's origin and its approvals do not change (open decision Q5 recommends no change) | `coordination-wiring.ts`, `approvals/questions.ts` | Low, S | Yes: approvals |
| C1 | Error codes for a time limit and a transient failure | `segment.py`, `claude_cli.py`, `engine_router.py`, goldens | Low, S | No |
| C2 | Button, warning, message, draft rule | `channel-chat.tsx`, `chat-transcript.tsx`, `run-error-memory.ts`, i18n catalogs | Medium (double actions), M | Yes |
| Q3 | `ask_iris` and passing the question on | `handoff-tool.ts`, `handoff-runner.ts`, `coordination-wiring.ts`, `agent-freeduet` tool list, `agents.yaml`, evals | Medium (privacy, prompts), M | Yes |

Q1 and Q2 mend what exists and need no new behaviour from a model, so they come first.

## 10. Open decisions for the maintainer

Money: every option costs 0. Times are estimates for one executor, without review or CI.

| # | Decision | Recommendation | Reason | Alternative | Cost |
|---|---|---|---|---|---|
| C1 | Continue after a turn that used tools | Show it with the warning and the "check first" message | The work to carry on is mostly there; the approval cards still hold | No button when any tool ran: safest, but it misses most long tasks | 0. Alternative is less work |
| C2 | The same, with Full access on | No button | A repeat would pass with no card, payments included | Show it with the warning | 0 |
| C3 | The words returning to the composer after a failed turn that used tools | Stop returning them when the button shows | Send repeats the whole request with no warning | Keep today's behaviour beside the button | 0. About 30 minutes |
| Q4 | How long a passed-on question stays open | 7 days, then closed with a line | An old answer can restart stale work | No expiry, like `ask_person` today | 0. About 30 minutes |
| Q5 | The answer to any `ask_person` and Full access | Keep `ask_person` as it is; a passed-on question never counts as the person's own turn | The person asked for the work in that turn and typed the answer, and turned Full access on to see fewer cards. The rule "only in the live turn" then needs this exception in words | The resumed turn is not the person's own, for every question: stricter, more cards for people with Full access on | 0 |
| Q6 | How a colleague's question is found | The `ask_iris` tool | Deterministic, one question, any language | Read the "Questions" line of the answer: no new tool, but it guesses | 0. Alternative is about 1 hour less |

**Taken on 28 December 2026, following the recommendations; the maintainer can change them.** C1: after a turn that used tools the button shows with the warning and the "check first" message. C2: with Full access on and any tool call, no button. C3: when the button shows and tools ran, the words do not go back into the composer. Q4, Q5 and Q6 are taken on 28 December 2026, following the recommendations; the maintainer can change them: a passed-on question closes after 7 days with a line; `ask_person` stays as it is and the answer to a passed-on question never counts as the person's own turn; a colleague's question is found by the `ask_iris` tool.

## 11. Sources of ideas

Ideas only: no code or text is copied, and the other projects' files were not read for this design. As row 284 names them: OpenBot, its change of 14 December 2026 (#4010, MIT), which builds on parts added after FreeDuet's fork; OpenMausBot (#9742, Apache-2.0).

## Built so far

**D453, slices Q1 and Q2** ([M1_PLAN.md](../M1_PLAN.md) section 384). Not run live.

- **Q1.** `server/src/freeduet/relay-lost-notice.ts`. A relay or a failure notice that fails for good (last attempt, a refusal by the controls, the time cap) leaves one fixed line, in English or Italian, in the conversation that asked. It names the colleague and the asker and nothing else, and says to check before asking to repeat it. A colleague that stopped on a card has its own words, so the person is not told to ask again.
- **Q2.** A question saved from a hand-off keeps the colleague's name; the answer's message says "In response to your question: (Kai asked) ...": its first words are unchanged, because agent-freeduet knows an answer by them. The initiator of the resumed turn is as before.
- **Not covered.** A relay whose process dies during its fifth attempt got no line (mended by D459). A group that other people are in gets no line. With Intelligence on, a conversation outside a group gets none. A relay to a member the person paused is dropped as before. A line that cannot be written is not retried. An open conversation shows the line only after a reload. These lines are not listed in "Needs you". The line was not seen in the app.

**D457, slices C1 and C2** ([M1_PLAN.md](../M1_PLAN.md) section 388). Not run live.

- **C1.** agent-freeduet sets `FREEDUET_TURN_TIMEOUT` (the turn's time limit) and `FREEDUET_ENGINE_UNAVAILABLE` (a transient failure with nothing that refuses the request). Both are constants of the service. Some messages that carried `ENGINE_LIMITED` now carry no code: a used-up paid balance, a pin on an engine that is off or paid and off, a spending cap on its own, and a router stop where a key or a sign-in is in the way.
- **C2.** `app/src/lib/channels/continue-turn.ts` (the rules), `app/src/components/channels/continue-turn.tsx` (the button). Channel chat only. The button asks the server for cards, questions, hand-offs and Full access before it shows, every 5 s while shown, and again at the press; a read that fails means no button.
- **Presses in a row.** A turn the button started that stops again offers it with the steps of all the turns it carried on, merged by call, kept with the offer past a reload. A result that reached the conversation since, such as an approved card's, marks its step done. A new typed message starts afresh.
- **A colleague's answer.** A finished hand-off whose answer the asking member has not said yet reads as done in the strip. `GET /api/freeduet/work-status` also names those conversations (`relaying`, null when unread), only for the button; other screens do not read it.
- **After the press.** Focus stays on the block under the failure. Words that had gone back into the composer leave it once the server takes the turn, unless edited; attached files stay. A press that sends nothing says so, also when the button is then gone.
- **Known limit.** After a turn that made calls, the words still go back into the composer when the button cannot stand at that moment, with no warning beside them ([M1_PLAN.md](../M1_PLAN.md) section 388).
- **Stricter than section 4.** A colleague's Full access also hides the button when the stopped turn handed off. A microphone turn is carried on with the microphone's mark. A turn with a message parked behind it gets no button.
- **Two tabs.** The press reads the stored conversation and sends nothing when it holds something said that the tab lacks, or cannot be read. The server does not refuse a second press by itself: it would need a marked request and a check in the run route, and that route is where the typed-recipient and hand-off rules read the latest message. Two presses at the same moment meet the thread lock.
- **Not covered.** The direct Bot chat, group chats, task pages and routines. A call that Iris's own local tools make (team log, lessons, mistake notes) is not announced to the app, so the warning does not list it. Personal "always allow" rules and auto-review are not Full access: with them a repeated action can pass with no card, as after a typed "continue". The code for a transient failure is the service's reading of what the engine reported; a provider's refusal in words that read as transient would get it.

**D458, slice Q3** ([M1_PLAN.md](../M1_PLAN.md) section 389). Not run live.

- **The tool.** `server/src/freeduet/passed-question.ts`. `ask_iris` is offered only to a colleague on a forward hop that Iris opened, in a conversation of the person with Iris and nobody else, when the person owns both Bots. The same is checked again before anything reaches the person. One question for the hop.
- **Stored.** A work item of kind `handoff.question`, then, when passed on, a `person.question` whose key comes from the hop. A partial unique index (migration `0091_passed_question_open`) allows one open passed-on question per person and conversation.
- **Answered by Iris.** Any `message_bot` she sends to that colleague in the relay of that hop.
- **The answer.** It starts "In response to your question:", the words the server and agent-freeduet already know as an answer. Its message id marks it as passed on, and the auto-review leaves it out of the person's request. The resumed turn has a hand-off's origin, so D27 and Full access do not apply, for the colleague's next hop too. A routine's, a trigger's or a remote request's origin is kept; a person's is not.
- **After the review.** See [M1_PLAN.md](../M1_PLAN.md) section 389: the run an answer goes to, the readers of the person's request, a conversation shared later, linked apps and more redaction, with the limits that remain.
- **Where the person sees it.** "Needs you", the conversation's waiting card and the question's page, with a line that says it was passed on. The task page's reply box does not answer it.
- **Not as designed.** `agents.yaml` is unchanged: the tool's description and the note in Iris's relay carry the words. A question whose redacted text still looks like a secret is passed with a line in place of the text, so that the person knows a colleague is waiting.
- **Not covered.** A second question in a conversation waits for the first to close. A run resumed after a card has no `ask_iris`, and neither has a light engine turn. The answer's bubble shows the server's English sentence, and the server's own lines are in English and Italian. Evals `iris-68` and `iris-69` are written, not run.

**D459** (section 390): a relay that died on its last attempt is closed with the line of Q1.

