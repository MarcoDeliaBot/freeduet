# A routine can act without asking, when the person sets it (D408)

Written 21 December 2026. Decision of the maintainer, 21 December 2026, 15:10 ("Sì, aggiungi gli interruttori in quest'ordine"), switch 1 of his list. His rule of the same day: the person decides, and the machine advises and does not forbid. Every block FreeDuet created gets a setting that lifts it: off by default, with a clear warning, and an audit line when it is used.

## 1. What changes

Until now every write made by a run nobody watches asked with a card, every time, with no "Always allow" (D35, case 1: `openbot/server/src/freeduet/always-ask.ts`). Now the person can switch ONE routine, or ONE trigger's run (a responsibility), to "Act without asking":

- The setting holds a list of tools the run may write with and a limit of such writes per run (default 10, at most 100). Nothing picked is nothing lifted.
- A listed tool's write goes through with no card, up to the limit. Past the limit, or on a tool that is not listed, the write asks as before.
- Off is the default and is the absence of an entry. Every existing test of D35 is unchanged.

## 2. What it never lifts

| Held | Why it still asks |
|---|---|
| Setting up, changing, switching or deleting a routine or a trigger (D35 case 2) | A routine that could rewrite itself would widen its own setting. |
| A change to one of the person's settings from chat (case 3) | Same reason; it also never reaches the gate in a run nobody attends. |
| A write in a remote session's run (case 4) | A lost phone is not the person at the desk. |
| Payments, purchases, credentials, security settings | The safety floor: this setting is "Full access without payments" and no more (`fullAccessOutcome`, mode `no_payments`). |
| A deletion or an archive (D206) | Asks every time, as before. |
| A command or script write, a standing rule (D46), a change to a mailbox (mail-organise), the programs on the computer (D60) | Each has its own, stricter gate. |
| A rule of the team that asks or hands the action off | The stricter of the two holds. |
| A hop a routine starts | In this first version the receiving member's writes still ask: the lift is read only for the run's own initiator, never for a hand-off whose root is a routine. Said in the help text of the switch. |
| A check-in, a proactive run, a follow-up, a delivery or any other run the server makes up | Their ids carry a colon; no routine of the person has one. |

## 3. Who decides, and who can set it

At the gate only facts the server holds decide: the owner of the action, the initiator of the signed run or approval context (kind and id), the run id, and the tool the call resolved to (`liftableUnattended` in `always-ask.ts`, `routineAutonomy.grant` in `freeduet/routine-autonomy.ts`, used in `approvals/service.ts`). No word of the model enters. When the run's context and the signed call name different runs, nothing is lifted.

Only the person can set it: `PUT /api/approvals/routine-autonomy/:kind/:id`, behind `requireUser`, the app's same-origin guard, and refused to a remote session (`auth/remote-limits.ts`). Turning it on, adding a tool and raising the limit need `confirm: true` (the warning accepted); turning it off, and narrowing, do not. The preferences routes are strict objects and refuse the key. `routine-autonomy.integration.test.ts` reads the source and holds that one module names the key, one route file calls `set`, and nothing a member runs imports either.

## 4. Where it is kept

`users.preferences.freeduetRoutineAutonomy`: a map from `routine:<id>` or `responsibility:<id>` to `{ since, tools, limit }`, merged in Postgres like `freeduetFullAccess`. Why not the routine's own row: the `routines` table has no settings field, a column would be a migration, and the responsibilities table is a second place to change. The preferences map needs no migration, is per person (another person's setting never applies, even for the same id), and goes with the person when they are deleted. An entry the build cannot read (a tool list that is not strings, a limit that is not a whole number from 1 to 100) is off for that routine only. A routine that is deleted leaves an inert entry: nothing fires with its id.

## 5. The limit

Counted per run id. A reservation is held in the process (so two calls made at once cannot both take the last place), and read from the audit trail (so a restart does not reset the count). A place is given back when a later layer ends up asking.

## 6. Audit

Every write let through leaves an `approval.evaluated` row (the gate already writes one for any outcome that is not an unremarkable read) with `outcome.source = routine_autonomy`, the initiator (kind and id of the routine or trigger), the tool, the bot, the scope, the place in the run (`used`, `limit`, `runId`) the target's ids from the arguments (`routineAutonomy.targetIds`: top-level keys named `id`, `...Id`, `..._id` or their plurals, scalars only, at most 5, each cut to 64 characters) and the length of the whole (`argumentsLength`), never the other values and no hash of them (arguments can hold a password or a key, and a fast hash of one is a guessable record of it: CodeQL flagged a first version that stored a SHA-256 prefix), so a mail or record body does not enter the retained audit trail (the independent review of 21 December 2026 found that the first version stored 300 characters of it). Changing the setting writes `configuration.changed` with `routine_autonomy_on` or `_off`, the tools and the limit.

## 7. The app

`openbot/app/src/freeduet/routine-autonomy-control.tsx`: a switch with one line of help on each routine of the Routines page and in each responsibility's dialog. Turning it on opens a dialog with the warning ("Nobody watches a routine. It will act with no card on the tools you pick. A text it reads (a mail, a page) can try to steer it. You can switch this off at any time."), the picker (the tools the member holds, `GET .../tools/:botId`), the limit and a tick box; nothing is sent until a tool is picked and the box is ticked. Sixteen keys `routineAutonomy.*` in the catalogues: English and Italian are written; the other ten hold the English text until the translation round, because the app's tests refuse an empty value.

## Built so far

Built (21 December 2026, branch `d408-routine-switch`): the setting and its module, the gate lift, the person's route, the audit fields, the app switch and dialog, the catalogue keys, the approval-text reason in twelve languages (`reason.routineAutonomy`), `docs/FULL_ACCESS.md` and `SECURITY.md` lines.

Verified: `server/tests/routine-autonomy.integration.test.ts` (28 tests, real gate and database; 6 of them fail when the gate lift is removed, the rest guard behaviour that must not change); the existing gate suites (1111 tests in the approval, remote-limit, routines-always-ask and full-access files); server and app typecheck; `app/tests/routine-autonomy-control.test.tsx`.

Not verified: no live run of a real routine with the switch on; the whole server suite on a schema with the `vector` extension (the sandbox has none: the schema was applied with that one column as `real[]`); the dialog in a real browser at phone width; the ten catalogues other than English and Italian; the reviewer is not asked for a listed write (as with Full access), so a credential or payment that the fixed words do not find goes through for a listed tool.

Known limit, found by the independent review: moving an account to another sign-in (the adopt tool, `freeduet/adopt/apply.ts`) copies the whole preferences object, so this setting moves with the person, as Full access does, but the move's plan (`adopt/plan.ts`, `standing`) names Full access and not this setting. The entries keep naming the person's own routines and triggers, which move with them; an entry for an id that does not exist does nothing. Follow-up: list this setting in the plan beside Full access.

Open decisions: see the report of the pull request.
