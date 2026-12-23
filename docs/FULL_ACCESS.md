# Full access

_Decided by the maintainer on 2026-11-14; its second setting, "without payments", the same day (D29 in [M1_PLAN.md](M1_PLAN.md)). Status: built, off by default, tested with a real database and the real gate; not yet run live on the eval stack._

**Safe by default. If you want, you can turn on Full access.** It is an optional setting the person chooses for one member, in Settings → Approval rules → Full access. Each member has three choices:

| Choice | Sends, signs, books, publishes, deletes | Pays and buys | Still asks the person |
|---|---|---|---|
| **Off** (the default) | asks first | a payment the words find is handed to you; otherwise the reviewer decides while review is on | everything on this row |
| **Full access without payments** | without asking | a payment the words find is **handed to you**; otherwise without asking | payments and purchases; passwords, credentials, security settings |
| **Full access** | without asking | without asking | passwords, credentials, security settings |

**Plain Full access has no limit on the amount.** Spending caps do not exist yet (planned for v0.4, [ROADMAP.md](ROADMAP.md)), so a member in plain Full access that is asked to pay can pay any amount. The confirmation in Settings says so before the person accepts it. Full access without payments is the choice for a person who wants a member to act without cards and still hold every payment in their own hands. Both are chosen one member at a time, never for the whole team, and apart from payments they behave the same way.

## Where the gate lives

Every account action a member takes reaches `approvalService.gate` (`openbot/server/src/approvals/service.ts:465`, which calls `evaluate` (defined at `:335`) and then the pure `decideAction`, `approvals/policy.ts:577`): connector tools (`plugins/plugin-store/calls.ts:784`), the computer (`computer/gateway.ts:686`), host commands (`host-access/broker.ts:299`) and hand-offs (`agents/handoff-tool.ts:168`). The safety floor, team and personal rules, auto-review and "ask before making changes" all live there. One more place asks: the private-share check on a connector send, which asks for every new email (`calls.ts:544`, D24 and D27).

## The change

- `decideAction` takes `fullAccess`, the setting in force for this action: absent (off), `full` or `no_payments` (`FullAccessMode`, `approvals/types.ts`). When one is set, `fullAccessOutcome` (`policy.ts:299`) answers `allow` with `source: "full_access"`, unless a hard stop applies. `evaluate` fills it in with `fullAccess.effective(...)`, never for a read.
- **Plain Full access** lifts one safety requirement, payments. **Without payments** lifts none: a payment gets no answer from `fullAccessOutcome`, so it falls through to the safety floor, which hands it to the person with `source: "safety"` and the same card as with the switch off. A mode this build does not know answers nothing, so the gate carries on as if the switch were off.
- **What counts as a payment** is the existing `payments` category of `SAFETY_REQUIREMENTS` (`policy.ts:176`), not a new classifier: the words of the call (tool, scope, arguments, target) in the twelve site languages (D131; the English examples follow), such as pay, payment, checkout, purchase, place order, buy now, wire, bank or card details, billing, and tool names that move money (transfer, transaction, subscription, gift card). The floor is deliberately broad: a message that only talks about a payment asks too.
- `index.ts` wraps the connector send check once (`withFullAccess`), so the member's emails and posts do not stop there, in either setting. A payment in an email is still held, because the approval gate behind that check finds it. The group-chat check and the check on a hand-off to another person's Bot are not wrapped: showing the person's private conversation to someone else stays a question.

## Storage

`users.preferences.freeduetFullAccess`, a map from member id to an entry, merged in Postgres like `freeduetTeam`. No table, no migration, no new enum. Per person and per member (`freeduet/full-access.ts`).

| Setting | Before the second setting | Now |
|---|---|---|
| Off | no entry | no entry |
| Full access | `{ "since": "<time>" }` | the same, unchanged: every entry already stored still means Full access, nothing is rewritten |
| Full access without payments | does not exist | `{ "mode": "no_payments", "at": "<time>" }` |

The new entry is written with `at` and without `since` on purpose: a build from before the second setting reads only `{ since }`, so it reads the new entry as off. Putting an older build back never turns a member into plain Full access. A value this build cannot read (a bare `true`, a number for the date, a mode it does not know, a mode with no date) is off for that member and for no other.

## Who can change it

Only the person: `PUT /api/approvals/full-access/:botId` (`freeduet/full-access-routes.ts`) behind `requireUser` and the same-origin guard, with `{ enabled, mode?, confirm? }`. `mode` is `full` (the default, so the body that was always valid, `{ enabled: true, confirm: true }`, still means plain Full access) or `no_payments`. `GET` returns each member that has it with `{ since, mode }`. Anything that raises what a member may do without asking needs `confirm: true`, which the app sends only after its warning:

| Change | Needs `confirm: true` |
|---|---|
| Off → Full access without payments | yes |
| Off → Full access | yes |
| Full access without payments → Full access | yes, it adds payments |
| Full access → Full access without payments | no, it takes payments back |
| Anything → Off | no, immediate |

`enabled: false` with a mode is refused. `createFullAccess().set` is called from that route only; no member tool, routine, hand-off, skill, connector or text in a mail can make a request as the person. The preferences routes are strict objects and refuse the key. A test reads the source and holds all of this.

## When it applies

- **The executing member only** (`candidate.botId`). Another member of the same person asks. Another person's member asks.
- **The person's own live turn only**: no run initiator, or `person` (the app's own computer calls). **Routines, check-ins, memory runs, tasks and the deployment always ask**, even with Full access. That is the choice for unattended runs: they read mail and pages nobody watches. Since D35 a routine's or a trigger's write asks on the server's own account, whatever the person's settings say, and "Always allow" does not exist for it.
- **A hand-off** (the person asks Iris, Iris hands the work to a member) applies it to the receiver only when the server itself traces the hop to the person's own typed message (the D27a mark, loaded by `createHandedRequestLoader`, which asks again if the person has spoken since). A relay, a hop made by a routine and a hop from a hop ask. A hand-off from a Full-access member to a normal one asks, because the normal member is the one gated (D21).
- **For payments, the stricter of the two members holds.** A receiver that is "without payments" hands the person a payment that the words find, whatever the sender is. A receiver in plain Full access also hands the person such a payment when the member that handed the work on is "without payments": handing a payment to a colleague does not get round a member that was set to ask. A sender with Full access off adds nothing, as before: the receiver's own setting stands.

## What stays

- **Setting up, changing or deleting a routine or a trigger** (every write of the Routines connector) asks in the person's own live turn too, in both settings (D35, `freeduet/always-ask.ts`): Full access is for what a member does now, and these set up what runs later with nobody there. "Always allow" does not exist for it, and no rule answers it.
- **One exception, set by the person for one routine or trigger (D408, `docs/design/routine-autonomy.md`).** "Act without asking" lets one routine, or one trigger's run, write with no card on the tools the person picked, up to a limit per run (10 by default), with the same floor as "Full access without payments": a payment, a purchase, a credential, a security setting, a deletion, a command or script, a standing rule and a team rule that asks still ask, and so does a colleague the routine hands work to. Off by default; only the person's own session sets it, with a warning and a confirm; every write let through is on the audit trail with the source `routine_autonomy`.
- **Also held every time, with Full access on or off** (`alwaysAskReason`, `freeduet/always-ask.ts`): a write on an account made by a routine or a trigger (a routine never has Full access; a command or file write in the member's own computer is not on an account, so the normal gate decides it, `NOT_ACCOUNT_ACTIONS`, unless the run is remote, or unless it is a known publishing or DNS command, below); a change to one of the person's settings made from chat; anything done to the programs on the person's computer, a read of the list included (D60); and every write made in a remote session. "Always allow" does not exist for any of them. Starting a standing mail rule (D46) is not lifted by Full access either: it goes without a card only when the reviewer, reading the person's own typed words, finds that they ask for that rule.
- **Publishing and DNS commands on the member's computer (D412).** A command the server recognises as publishing a site or app or changing DNS (`freeduet/publish-commands.ts`) opens a card with the switch off, in routines too, unless a stricter layer hands the action to the person; "Always allow" does not exist for that card. **Full access, in both settings, lifts it**: it is a publication, like any other. It reads the command's text, so it is a floor and not a promise: a package script under another name, an alias or a script file gets past it ([M1_PLAN.md](M1_PLAN.md), section 347).
- **Typing.** A member's computer refuses to type into a field that the page marks as a password, a one-time code or a card number field, in either setting: the refusal is made below the approval gate, so Full access cannot lift it (D76, `agent-computer/src/secret-masking.ts`; on `main`, not in v0.2.2, not run live). It reads the page's own markers, and some fields carry none, so this does not promise that no secret is ever typed. Not caught: a field with none of them (a password box turned into plain text by a "show password" button), a virtual on-screen keypad, a closed shadow root on an ordinary tag when a key is sent with no field named, a key sent as the literal text " " (it writes only a space) and the member's shell driving the headed browser's display. Check and write are two calls, so a page that turns a field into a password field in between has the text in it for a few milliseconds before it is wiped ([M1_PLAN.md](M1_PLAN.md), section 55, "The race").
- **Hard refusals.** `SAFETY_REQUIREMENTS` credentials (passwords, passcodes, two-factor, recovery codes, API keys) and security settings (sharing, admin) are still handed to the person in both settings. FreeDuet still never reads or forwards subscription credentials. Plain Full access lifts only the payments category; Full access without payments lifts none.
- **Team rules** an admin made (`ask` or `hand_off`) still apply, and so does the computer's own admin policy. Both settings override the person's own rules, "ask before making changes" and auto-review. The one thing that still reads the reviewer is a command or a script write on the member's computer (D77, below): it is read once even when the person switched the automatic reviewer off, and it can only add a hand-off.
- **Commands on the person's computer** keep their own setting (ask, allow, never), and the desktop app still shows them.
- The person's earlier "no" in the same conversation, and the hand-off rules (grants, depth).

## Audit

Every non-read action taken under Full access writes `approval.evaluated` with `outcome.source: "full_access"` and `outcome.fullAccessMode` (`full` or `no_payments`), which says which setting decided (member, tool, effect, scope; never the arguments). A payment held back from a member "without payments" is a hand-off with `outcome.source: "safety"` (the person does it), in the person's approvals like any other. Each change of the setting writes `configuration.changed` with `change` set to `full_access_on`, `full_access_no_payments_on` or `full_access_off`. The person sees the last 20 actions under "Done without asking"; the list does not show the setting, the audit row does.

## Limits and risks

- A Full-access member can be steered by what it reads. That is the trade; the warning says so.
- **Plain Full access has no limit on the amount** until spending caps exist (v0.4). When they arrive they are limits, not cards, so neither setting should lift them. Not built, so not tested; the maintainer should confirm.
- **"Without payments" holds back what the safety floor recognises**, by its words and tool names. For every tool except a command or a script write, the reviewer model that auto-review uses to catch a payment the words miss is not asked in either Full access setting, so a payment worded in an unusual way, by a tool the floor does not know, goes through without a card. With the switch off the reviewer adds a second look when auto-review is on. The Settings confirmation says this.
- **What the floor does not recognise today** (probed on 2026-11-14 with the real function): a click on a plain "Buy", "Donate" or "Charge my card", and tools named `create_charge` or `create_order`. It does recognise "Buy now", "Place order", `create_payment_intent`, `transfer_funds` and an email that asks to pay. With the switch off the first group usually still asks, through the person's "ask before making changes" default; in either Full access setting it goes through. Widening the word list would change the cards of every setting, so it is the maintainer's decision, not made here.
- The same breadth means an email that only mentions a payment, an invoice or billing asks, in "without payments", exactly as it does with the switch off.
- **A command in the member's own computer is not read by the words floor** (`NOT_ACCOUNT_ACTIONS` in `policy.ts`), so since D77 ([M1_PLAN.md](M1_PLAN.md), section 56) it meets the reviewer's safety category instead. Under Full access, one reviewer call for each `computer_run_command` and each write of a script (a script extension, or contents that start with `#!`): a credential or a security setting is handed to the person in both settings, and a payment in "without payments". This runs **even when the person switched the automatic reviewer off**, because under Full access it is the only check a command gets, but only when the reviewer's model call works: the reviewer is always wired, and with no model key or a router that cannot be reached (before the Claude sign-in, for example) the call fails and the command is not read (the Settings text says "when none is set up"). On `main`, not in v0.2.2, not run live. A command or script too long for the reviewer to read in full (the limit is 6000 characters of the action's indented JSON, which holds the tool, effect, target, detail and arguments, not of the command alone) is put to the person on a card, Allow once or Refuse, with no "Always allow" (D357; a hand-off before, which left the member no way to go on); the reviewer is not called on the cut text. From a chat channel such a card takes only a refusal: an allow answer is refused by the server, and the person allows it in the app, where the text is shown whole. Apart from that card it only ever adds a hand-off. Limits: a file with no script extension and no `#!` line (.txt, Makefile, .service, .sql) that is written and then run is not read, only the command that runs it; a payment or password change hidden in a heredoc, `curl | sh`, base64 or `$(...)` depends on the model reading it; with a reviewer call that fails (no model key, or the router not reachable, as on a fresh install before the sign-in), nothing is added and the command is allowed as before; each command and script write costs one model call, with no cache.
- A request already waiting when a setting changes stays waiting until the person answers it.
- Duplicate sends are not guarded beyond D27's one-per-request.
- Not run live: the tests drive the real gate, plugin store, private-share check, hand-off desk and runner on Postgres, with the vendor faked.
