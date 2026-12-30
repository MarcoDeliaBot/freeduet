"""One segment: a fresh `claude -p` from the whole transcript to the end of the turn, or to the
first tool OpenBot has to run itself (D4, D6).

Two channels feed one ordered inbox: the CLI's stdout (text, the tool calls it is about to make,
its final result) and the bridge (the calls it actually makes). A bridge call is acted on once its
`tool_use` line has been read from stdout, so the AG-UI events keep the CLI's order (text first,
then the call) and carry the CLI's own call id.

- A deployment tool (named in `openbotDeploymentTools`) is announced with TOOL_CALL_START/ARGS/END,
  run through OpenBot's callback route, answered to the CLI and reported with TOOL_CALL_RESULT, so
  the next transcript has it. The CLI carries on.
- Any other tool is announced and never answered: after a short settle, for calls the CLI makes
  alongside it, the segment ends with RUN_FINISHED and the CLI is stopped. OpenBot runs the call
  under its own approval gate and POSTs again with the result.
- Iris's own tools (iris_tools.py: team log and lessons) are answered here and never announced:
  they do not end the segment and never reach OpenBot. Other members are not offered them.
- `search_earlier_messages` (earlier_messages.py, D463) is answered here in the same way, for any member, when the
  setting is on and the transcript left older messages out. It is not counted as a call of the turn by the guards,
  except that the cannot guard does not ask again after it. After three refusals a further call ends the turn.
- A hand-off (`message_bot`) the callback refused only because its approval had to be asked for
  (OpenBot's approval gate cannot ask from that route) is never answered to the CLI: the segment
  ends, so the CLI can neither retry it nor say it went out, and the person is asked, in the
  conversation, for that exact hand-off (who and what). Their "yes" starts a new run in which the
  member asks again. On a FreeDuet server the member's `message_bot` is not a callback tool at all
  (server/src/freeduet/coordination.ts), so this only happens against a server without that change.

- A call to a tool this run OFFERED that the CLI itself refused ("No such tool available": the bridge
  never heard of it, so no bridge call follows) is handed over like any other call to a tool OpenBot
  runs, from the name and input of its own tool_use line (`Refused`, stream_json.py). The model's
  intent is plain and the tool was offered; whatever made the CLI refuse it (the model called it by
  its plain name instead of mcp__freeduet__<name>, a server not connected yet) is not the person's
  problem, and OpenBot's approval gate still runs the call. A deployment tool is not handed over this
  way (its answer would have to go back to the CLI that has already answered the model), nor is a tool
  the run did not offer: both stay refused, and the log says so.

The transcript writes the model's earlier calls to the tools this run serves under the name the CLI
registers them by (mcp__freeduet__<name>), and the system text tells the model to call them that way:
a model that sees its own past calls by the plain name calls them by it, and the CLI refuses those
(the cause of the "called as computer_navigate" log warnings; transcript.py).

Before the transcript is rendered, a run for Iris activates the lessons the person approved in it
(lessons.py has the rule), and every member's active lessons join its system text, followed by the
run's tool notes (tool_notes.py: the exact reason message_bot was not offered, when it was not).

When the CLI's final result ends a turn that did work without the six-line report, the report guard
(report_guard.py) asks once, with no tools, and streams the report it gets as the end of the same
assistant message; `SegmentNotes.report_guard` tells the team log that it asked.

When the final answer of the person's own live turn is a refusal of capability ("I can't, I have no access")
and a colleague has the capability, the cannot guard (cannot_guard.py, D128) asks the member once more, in this
same segment: a second turn of the same engine on the same bridge, with a reminder that names the colleague.
`SegmentNotes.cannot_guard` tells the team log.

When Iris's own reply to the person is a colleague's work (a long answer in a colleague's field, with no hand-off), the iron
rule (iron_rule.py, D265) holds that reply back, asks Iris once more with a fixed note, and shows only the second turn; when the
second turn hands nothing over, the person sees the first reply with one fixed line. It shares the one retry below.
`SegmentNotes.iron_rule` tells the team log.

When the final answer says a named colleague has the work and no message_bot call was made and no hand-off to that
colleague is open, the hand-off claim guard (handoff_claim_guard.py, D184) asks once more in the same way, with a
reminder that says nothing was handed over. The two guards share the one retry; `SegmentNotes.handoff_claim_guard`
tells the team log.

A turn never ends with no text for the person. When the final result comes with no words at all (the
CLI ended its turn on a tool's error result and said nothing) and the guard adds nothing either, the
segment streams report_guard.no_answer_text: one fixed sentence that says the member stopped and names
the last tool it called. The CLI's own result text stands in for the answer when no delta carried it.
"""

import asyncio
import dataclasses
import json
import logging
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import suppress
from dataclasses import dataclass
from pathlib import Path

from . import (
    agui,
    claude_cli,
    cli_masking,
    engine_notices,
    eval_trace,
    iris_tools,
    lessons,
    mistakes,
    origin,
    open_handoffs,
    skill_day,
    skills,
    person_language,
    person_tone,
    cannot_guard,
    delivery_guard,
    earlier_messages,
    handoff_claim_guard,
    iron_rule,
    loop_guard,
    masking,
    report,
    report_guard,
    segment_folder,
    team_list,
    team_log,
    tool_notes,
    transcript,
    usage_counter,
)
from .agui import RunInput
from .bridge import ipc
from .bridge.callback import HANDOFF_TOOL, call_deployment_tool, needs_the_person
from .claude_engine import ClaudeEngine, mcp_state  # noqa: F401 - mcp_state stays importable from here
from .engine_adapter import Diagnostics, EngineAdapter, Finished, Gate, TurnContext
from .members import Member
from .stream_json import MessageStart, Refused, TextDelta, ToolUse

log = logging.getLogger("freeduet.segment")

CONTEXT_TOO_SMALL = "FREEDUET_CONTEXT_TOO_SMALL"  # D121: the code of the RUN_ERROR of a transcript that cannot fit the engine
SETTLE_SECONDS = 0.3
MATCH_SECONDS = 1.0
SEGMENT_TIMEOUT_SECONDS = 1800.0
IRON_SWAP = "FREEDUET_IRON_SWAP"  # inner event: the held first reply is set aside, the second turn is held next (never leaves this module)
IRON_FALLBACK = "FREEDUET_IRON_FALLBACK"  # inner event: the second turn handed nothing over; show the first reply and this line
TIMER_PASSES = 10  # loop passes a timer waits after it fires: a pipe's line needs 1, a bridge call 4 (_later)


@dataclass
class SegmentNotes:
    """What the segment did that its events do not show, for the team log (app.py)."""

    report_guard: str | None = None  # report_guard.ADDED or FAILED once the guard asked
    cannot_guard: str | None = None  # cannot_guard.UNCHANGED, RETRIED or FAILED once the cannot guard asked again
    handoff_claim_guard: str | None = None  # the same three values once the hand-off claim guard (D184) asked again
    iron_rule: str | None = None  # the same three values once the iron rule (D265) asked Iris again


def _same(a: dict, b: dict) -> bool:
    return json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True)


class _Text:
    """Open and close AG-UI text messages: one per CLI message, never two open at once.

    D313: what the person is shown passes through `report.LiveLocalizer`, which writes a report's labels and outcome word in the language
    of the reply (a small model closes an Italian reply with "Outcome: done"). Only a line that starts like a label is held back, and
    only until its end; `close` lets go of it."""

    def __init__(self):
        self.ids: dict[str | None, str] = {}
        self.open: str | None = None
        self.last: str | None = None
        self.language = report.LiveLocalizer()

    def id_for(self, cli_id: str | None) -> str:
        if cli_id not in self.ids:
            self.ids[cli_id] = agui.new_id("msg-")
        return self.ids[cli_id]

    def delta(self, cli_id: str | None, text: str) -> list[dict]:
        message_id = self.id_for(cli_id)
        events = [] if self.open == message_id else [*self.close(), agui.text_start(message_id)]
        self.open = self.last = message_id
        shown = self.language.feed(text)
        return [*events, agui.text_content(message_id, shown)] if shown else events

    def close(self) -> list[dict]:
        if self.open is None:
            return []
        closing, self.open = self.open, None
        held = self.language.flush()
        return [*([agui.text_content(closing, held)] if held else []), agui.text_end(closing)]

    def append(self, text: str, separator: str = "\n\n") -> list[dict]:
        """`text` at the end of the open message, after `separator` (a blank line); in a new one if none is open."""
        if self.open is not None:
            shown = self.language.feed(separator + text) + self.language.flush()  # the separator too: it ends the line before
            return [agui.text_content(self.open, shown)]
        return self.delta("report-guard", text)


def _one_line(value) -> str:
    return " ".join(str(value or "").split())


def handoff_needs_person(blocked: list[tuple[dict, str]]) -> str:
    """What the person is told when hand-offs could not be sent because they need their approval
    and this route cannot ask: who and what, and how to go on. Closes with the member's report."""
    lines = [
        "I have not handed this over yet: OpenBot's approval check wants your OK for it and could not "
        "ask you from here, so nothing was sent.",
        "",
    ]
    for arguments, _ in blocked:
        bot = _one_line(arguments.get("bot")) or "a colleague"
        task = _one_line(arguments.get("task")) or "(no task given)"
        lines.append(f"Hand-off to {bot}: {task}")
        constraints = _one_line(arguments.get("constraints"))
        if constraints:
            lines.append(f"Constraints: {constraints}")
    lines += [
        "",
        'Reply "yes" and I will ask again from this conversation, or tell me what to change.',
        "",
        "Outcome: needs you",
        "Done: nothing",
        f"Evidence: OpenBot answered: {_one_line(blocked[0][1])}",
        "Not done and why: the hand-off above, because it needs your approval and this route cannot ask for it",
        "Already: nothing",
        'Next step: your "yes", or a change to the hand-off',
    ]
    return "\n".join(lines)


async def _later(delay: float, inbox: asyncio.Queue, item: tuple) -> None:
    """Put `item` in the inbox after `delay`, behind whatever the CLI had already written by then.

    A loop that was busy past the deadline finds this timer due together with the output that came in
    meanwhile. asyncio wakes the timer first and hands the bytes to their reader a few passes later: one
    for a line on the CLI's pipe, four for a call on the bridge's socket (3.12 and 3.13). A marker put at
    once would sit in the inbox ahead of what the CLI wrote before the deadline, and the segment would end
    without it: test_a_busy_loop_does_not_lose_the_second_refused_call and
    test_a_timer_that_fires_late_does_not_overtake_a_bridge_call_already_on_the_socket fail with fewer
    passes. The passes let that output in first; on a loop that was not late they cost microseconds."""
    await asyncio.sleep(delay)
    for _ in range(TIMER_PASSES):
        await asyncio.sleep(0)
    await inbox.put(item)


def _render_with_skills(reader, plain_notes: list[str], member: Member, messages, context, lessons_, **arguments):
    """(the render, its notes) of a turn with the skill list (D475). The texts read earlier in the turn are added only if
    they fit and push no more of the conversation out than the list alone does; without them the member can read again.
    Raises ContextTooSmall when even the list does not fit."""
    short = [*plain_notes, *reader.notes(recalled=False)]
    base = transcript.render(member, messages, context, lessons_, short, **arguments)
    full = [*plain_notes, *reader.notes()]
    if full != short:
        try:
            rendered = transcript.render(member, messages, context, lessons_, full, **arguments)
        except transcript.ContextTooSmall:
            return base, short
        if rendered.left_out <= base.left_out:
            return rendered, full
    return base, short


async def _lessons_for(run: RunInput, member: Member) -> list[str]:
    """Activate what the person approved in this run (Iris's runs only), then the member's active
    lessons for its prompt. A failure is logged and never fails the run."""
    try:
        await asyncio.to_thread(
            lessons.activate_from_transcript, member.id, run.messages, run.assertion,
            thread=run.thread_id, run=run.run_id, now=team_log.now_iso(),
        )
    except Exception:  # noqa: BLE001 - a missing data folder, a broken file
        log.warning("lesson approvals not checked for this segment", exc_info=True)
    try:
        active = await asyncio.to_thread(lessons.active_for, member.id)
        # D435: a lesson nobody approved is used only while the person's mode is "apply" (read now, so leaving
        # it stops the use at the next turn; an unreadable mode is not "apply"), and only in a watched run.
        if origin.is_watched(run.assertion) and await asyncio.to_thread(mistakes.mode) == "apply":
            return active
        return [item for item in active if not isinstance(item, lessons.AloneLesson)]
    except Exception:  # noqa: BLE001
        log.warning("lessons not read for this segment", exc_info=True)
        return []


async def _approval_notes(run: RunInput, member: Member) -> list[str]:
    """D450: what Iris is told when the message looks like an approval of a pending lesson and was not taken as
    one. A failure is logged and never fails the run."""
    try:
        return await asyncio.to_thread(lessons.not_activated, member.id, run.messages, run.assertion)
    except Exception:  # noqa: BLE001
        log.warning("lesson approval note not made", exc_info=True)
        return []


async def _review_notes(run: RunInput) -> list[str]:
    """D407: the daily review note, for Iris, in the person's own live turn only (D455: the rule of D450, so never a
    hop, a routine, a trigger, a check-in, a task or a group turn). A failure is logged and never fails the run."""
    try:
        if origin.own_live_message(run.messages, run.assertion) is None:
            return []
        return await asyncio.to_thread(mistakes.review_note, run.run_id, team_log.now_iso())
    except Exception:  # noqa: BLE001
        log.warning("mistake review note not made", exc_info=True)
        return []


async def _answer_locally(local: iris_tools.IrisTools, call: ipc.BridgeCall, seen=None, run: RunInput | None = None) -> None:
    try:
        reply = await asyncio.to_thread(local.call, call.name, call.arguments)
    except Exception:  # noqa: BLE001 - the CLI gets an error, never a hang
        log.warning("local tool %s failed", call.name, exc_info=True)
        reply = ipc.ToolReply("The FreeDuet tool failed on this call. Try once more, or tell the person.", True)
    if run is not None and eval_trace.enabled():  # D345: eval stack only; off, nothing runs
        eval_trace.record(time=team_log.now_iso(), thread=run.thread_id, run=run.run_id, tool=call.name,
                          arguments=call.arguments, reply=reply.text, is_error=reply.is_error)
    if seen is not None:
        seen(reply)
    call.answer(reply)


class _InboxSink:
    """What an engine writes to: the segment's inbox, in the order the engine read it."""

    def __init__(self, inbox: asyncio.Queue, ready: asyncio.Future, generation: int = 0):
        self.inbox, self.ready, self.generation = inbox, ready, generation

    async def put(self, item) -> None:
        await self.inbox.put(("stream", item))

    async def end(self) -> None:
        await self.inbox.put(("eof", self.generation))  # the segment ignores the end of an engine turn it has replaced

    def started(self) -> None:
        if not self.ready.done():
            self.ready.set_result(None)


def _sink_for(sink: _InboxSink, masker):
    """D402: the engine's sink, restoring placeholders (cli_masking.RestoringSink) when this segment masks."""
    return cli_masking.RestoringSink(sink, masker) if masker is not None else sink


async def run_segment(run: RunInput, member: Member, notes: SegmentNotes | None = None,
                      engine: EngineAdapter | None = None, *, announce: bool = True,
                      extra_notes: tuple[str, ...] = (), light: bool = False,
                      context_tokens: int | None = None, claude_choice=None,
                      history_tokens: int | None = None, metered: bool = False) -> AsyncIterator[dict]:
    """`announce=False` and `extra_notes` are for the engine chain (engine_router.py), which runs this once per
    engine it tries inside one turn: it has already sent RUN_STARTED, and tells the next engine what happened.
    `light` is the light turn of a local model (D108; transcript.py, LIGHT_*): a smaller system text and only the tools of
    a plain conversation, with a note that says so. Approvals are the server's, not the prompt's, so none changes.
    `context_tokens` (D121) is the context size of an engine that has a known one: the transcript is cut to fit it (oldest turns
    first, transcript.render), and a turn whose least part does not fit stops here with a plain message, before anything is sent."""
    if announce:
        yield agui.run_started(run)
    engine = engine if engine is not None else ClaudeEngine()
    notes = notes if notes is not None else SegmentNotes()
    active_lessons = await _lessons_for(run, member)
    # The tool notes, then the person's language when the deployment set one (person_language.py).
    if light:
        run = dataclasses.replace(run, tools=[tool for tool in run.tools if tool.get("name") in transcript.LIGHT_TOOLS])
    # D454: the day note about skills and its two tools, together or not at all.
    try:
        run, skill_notes = await asyncio.to_thread(skill_day.apply, run, member.id, light=light, metered=metered)
    except Exception:  # noqa: BLE001 - a failure costs the note and its tools, never the turn
        log.warning("skill note not made", exc_info=True)
        run = dataclasses.replace(run, tools=[tool for tool in run.tools if tool.get("name") not in skill_day.TOOLS])
        skill_notes = []
    # Written after the light filter, so no note describes a tool this turn does not offer.
    run_notes = [*tool_notes.notes_for(run, member), *person_language.notes_for(run), *person_tone.notes_for(run), *open_handoffs.notes_for(run, member), *team_list.notes_for(member), *extra_notes]
    if member.id == origin.IRIS_ID and not light:
        run_notes.extend(await _review_notes(run))
    run_notes.extend(skill_notes)  # D454
    run_notes.extend(await _approval_notes(run, member))  # D450
    if light:
        run_notes.append(transcript.LIGHT_NOTE)
    offered = {tool["name"] for tool in run.tools}
    local = None if light else iris_tools.for_run(run, member.id, offered)  # Iris's team-log and lesson tools are not a plain turn's
    # What the bridge serves: the transcript writes earlier calls to these under the name the CLI
    # registers them by, mcp__freeduet__<name> (transcript.py).
    served = offered | (local.names if local else frozenset())
    # D402: Claude Code on the person's own plan talks to Anthropic itself, so it is masked on this side of the CLI (cli_masking.py): what
    # it is handed is masked with this one Masker, and what comes back from it (stream, tool-call arguments) is restored before any
    # event is built. D440: the same for an engine whose hop masks. None otherwise, and when the switch is off. The map is cleared
    # in the `finally` below.
    masker = cli_masking.for_engine(engine)
    search: earlier_messages.EarlierMessages | None = None
    plain_notes = run_notes  # without the skills: what the report guard's call, which has no tools, is given
    try:
        # D475: the member's skills, one line each and read_skill. On an engine too small for the list the turn goes on
        # without it.
        reader = skills.for_turn(run, member.id, offered, light=light, metered=metered)
        rendered = None
        if reader is not None:
            try:
                rendered, run_notes = _render_with_skills(
                    reader, plain_notes, member, run.messages, run.context, active_lessons, served=served | reader.names,
                    light=light, context_tokens=context_tokens, history_tokens=history_tokens, masker=masker,
                )
            except transcript.ContextTooSmall:
                reader = None
            else:
                served = served | reader.names
                local = earlier_messages.Joined(local, reader) if local else reader
        if rendered is None:
            if run.skills and skills.NAME not in offered:  # D475: skills it holds and cannot read on this turn
                run_notes = [*run_notes, skills.NO_READ]
            rendered = transcript.render(
                member, run.messages, run.context, active_lessons, run_notes, served=served, light=light,
                context_tokens=context_tokens, history_tokens=history_tokens, masker=masker,
            )
        # D463: the search of what was left out, only when something was, the person switched it on and this is no light turn.
        if rendered.left_out and not light and earlier_messages.NAME not in offered and earlier_messages.enabled():
            found = earlier_messages.EarlierMessages(
                run.messages, rendered.left_out, masker, thread=run.thread_id, run=run.run_id
            )
            try:
                again = transcript.render(
                    member, run.messages, run.context, active_lessons, run_notes, served=served | found.names, light=light,
                    context_tokens=context_tokens, history_tokens=history_tokens, masker=masker, searchable=True,
                )
            except transcript.ContextTooSmall:
                pass  # the longer note does not fit this engine: the turn goes on without the search
            else:
                rendered, search, served = again, found, served | found.names
                search.set_left_out(rendered.left_out)
                local = earlier_messages.Joined(local, search) if local else search
    except masking.MaskingError as error:
        log.warning("masking: a turn was held back (%s); nothing was sent (thread %s, run %s)", error, run.thread_id, run.run_id)
        yield agui.run_error(masking.HELD_BACK)
        return
    except transcript.ContextTooSmall:
        # D121: the router reads this code and moves on to an engine with a larger context; alone it ends the turn with this text.
        yield agui.run_error(engine_notices.conversation_too_long(engine_notices.language_of(run), engine.label), CONTEXT_TOO_SMALL)
        return
    inbox: asyncio.Queue = asyncio.Queue()
    handed_over: list[str] = []  # refused calls to offered tools that this segment handed to OpenBot
    tasks: set[asyncio.Task] = set()

    def spawn(coroutine) -> None:
        task = asyncio.create_task(coroutine)
        tasks.add(task)
        task.add_done_callback(tasks.discard)

    async def on_call(call: ipc.BridgeCall) -> None:
        await inbox.put(("call", call))

    iron_for: str | None = None  # the colleague the iron rule named when it asked Iris again
    cannot_asked = False  # the cannot guard or the hand-off claim guard started its one second turn (only one does)
    asked_by = ""  # "cannot" or "claim": which of the two asked

    def undelivered_kind(story: report_guard.Story) -> str | None:
        """D207 (delivery_guard.py): "cut" or "pasted" when a builder's turn ends with no file, else None."""
        if not delivery_guard.enabled():
            return None
        try:
            return delivery_guard.applies(member.id, story.reply(), story.cut, run.messages, story.messages)
        except Exception:  # noqa: BLE001 - the guard never fails a turn
            log.warning("delivery guard failed", exc_info=True)
            return None

    def undelivered(story: report_guard.Story) -> tuple[str, str] | None:
        """The fixed report, with its separator, for a builder's turn that still ends with no file."""
        kind = undelivered_kind(story)
        # D318: an unoffered file is not 'nothing delivered': the member was asked once and the reply stands.
        return delivery_guard.fixed_report(kind, story.last_text(), story.reply()) if kind and kind != delivery_guard.UNOFFERED else None

    async def guard(story: report_guard.Story) -> tuple[str, str] | None:
        """The report lines to add to a turn that ends without a complete one, with the separator to
        put before them, or None (report_guard.py)."""
        if not report_guard.applies(
            skill_day.without_calls(run.messages), story.reply(), story.called, member.id, report_guard.colleague_names()
        ):
            return None
        present = report.labelled_fields(story.reply())  # D331: report lines the reply already has, wherever they stand
        if present >= set(report.FIELDS):
            return None
        notes.report_guard = report_guard.FAILED
        try:
            hider = masking.Masker() if masking.is_on() else None  # D440: this call goes to Claude Code, whatever the turn's engine
            followup = report_guard.followup_prompt(
                member, run.messages, run.context, story, active_lessons, plain_notes, served, present, masker=hider
            )
            block = await report_guard.request_report(followup.system, followup.prompt, present=present)
            if block and hider is not None:
                block = hider.restore_text(block)
        except Exception:  # noqa: BLE001 - the reply stands as it is; the guard never fails a turn
            log.warning("report guard failed", exc_info=True)
            return None
        added = report_guard.missing_report_lines(story.reply(), block) if block else None
        if added:
            notes.report_guard = report_guard.ADDED
        return added

    try:
        holding = iron_rule.could_apply(member.id, skill_day.without_calls(run.messages), run.assertion, offered)  # D265: hold the first reply back
    except Exception:  # noqa: BLE001 - the rule never fails a turn
        log.warning("iron rule failed", exc_info=True)
        holding = False
    host = ipc.BridgeHost(
        ipc.mcp_tools(run.tools) + (local.definitions() if local else []), on_call, masker,
        (lambda: inbox.put_nowait(("mask_failed", None))) if masker is not None else None,
    )
    engine_task: asyncio.Task | None = None
    diagnostics = Diagnostics(
        run.thread_id, run.run_id, lambda: origin.is_handoff_run(run.messages, run.assertion),
        frozenset(offered), handed_over,
    )
    diagnostics.member = member.id  # D369: the timing record names the member on an unrouted turn too
    attempt_started = usage_counter.monotonic()  # D126: this attempt's wall-clock time, for the usage counter
    # D313: the private folder and its empty `work` (no project files, no CLAUDE.md) are the same path for every turn of this member in this thread
    with segment_folder.Claim(member.id, run.thread_id) as claim:
        try:
            directory, work = claim.directory, claim.path
            port = await host.start()
            ready = asyncio.get_running_loop().create_future()
            system_text, prompt_text, picture_text = rendered.system, rendered.prompt, rendered.picture_prompt
            if masker is not None:
                try:
                    system_text, prompt_text, picture_text = cli_masking.mask_input(masker, system_text, prompt_text, picture_text)
                except masking.MaskingError as error:
                    log.warning("masking: a turn for Claude Code was held back (%s); nothing was sent (thread %s, run %s)", error, run.thread_id, run.run_id)
                    yield agui.run_error(masking.HELD_BACK)
                    return
            turn = TurnContext(
                system_text, prompt_text, directory, work, diagnostics, rendered.pictures, picture_text,
                light=light, claude_choice=claude_choice,
            )
            engine_task = asyncio.create_task(engine.run_turn(turn, _sink_for(_InboxSink(inbox, ready), masker), Gate(port, host.secret)))
            await asyncio.wait({engine_task, ready}, return_when=asyncio.FIRST_COMPLETED)
            if not ready.done():
                outcome = engine_task.result()  # the engine could not start: a crash raises here
                yield outcome.error
                return

            async def failed_exit() -> dict:
                """The stream ended without a result line: the engine says why."""
                error = (await engine_task).error
                return masker.restore_value(error) if masker is not None and error is not None else error

            def mark_called() -> None:
                """The second turn made a call (a hand-off, even one that then paused for the person)."""
                if asked_by == "delivery":
                    return
                if asked_by == "iron":
                    if notes.iron_rule == iron_rule.UNCHANGED:
                        notes.iron_rule = iron_rule.RETRIED
                    return
                if asked_by == "claim":
                    if notes.handoff_claim_guard == handoff_claim_guard.UNCHANGED:
                        notes.handoff_claim_guard = handoff_claim_guard.RETRIED
                elif notes.cannot_guard == cannot_guard.UNCHANGED:
                    notes.cannot_guard = cannot_guard.RETRIED

            def mark_failed() -> None:
                if asked_by == "delivery":
                    return
                if asked_by == "iron":
                    notes.iron_rule = iron_rule.FAILED
                    return
                if asked_by == "claim":
                    notes.handoff_claim_guard = handoff_claim_guard.FAILED
                else:
                    notes.cannot_guard = cannot_guard.FAILED

            async def retry(story: report_guard.Story, generation: int) -> bool:
                """The cannot guard (cannot_guard.py): start the one second turn when it applies. Never raises."""
                nonlocal engine_task, cannot_asked, asked_by, iron_for
                if cannot_asked:
                    return False
                try:
                    kind, closing, who = "cannot", None, None
                    named = (  # D265: Iris answered a colleague's work herself
                        iron_rule.applies(member.id, skill_day.without_calls(run.messages), story.messages, story.reply(), run.assertion, offered, called=story.called)
                        if iron_rule.enabled() else None
                    )
                    lacking = undelivered_kind(story) if named is None else None
                    found = (
                        # D463: after a search that read something, "I can't find it" is an answer, and a second turn would not
                        # see the results. The refusal patterns do not tell what was not found, so any refusal counts.
                        cannot_guard.applies(
                            run.messages, story.reply(), story.called or (search is not None and search.calls > search.refused),
                            run.assertion, offered, member.id,
                        )
                        if named is None and lacking is None and cannot_guard.enabled() else None
                    )
                    if named is not None:
                        kind, closing, who = "iron", iron_rule.reminder(named), named
                    elif lacking is not None:
                        kind, closing, who = "delivery", delivery_guard.reminder(lacking), member.id
                    elif found is not None:
                        closing, who = cannot_guard.reminder(*found), found[1]
                    elif handoff_claim_guard.enabled():
                        claimed = handoff_claim_guard.applies(
                            run.messages, story.messages, story.reply(), run.assertion, offered, member.id,
                            server_open=run.open_handoffs.members() if run.open_handoffs is not None else None,
                        )
                        if claimed is not None:
                            kind, closing, who = "claim", handoff_claim_guard.reminder(*claimed), claimed[1]
                    if closing is None:
                        return False
                    arguments = dict(
                        closing=closing, served=served, light=light, context_tokens=context_tokens,
                        history_tokens=history_tokens, masker=masker, searchable=search is not None,
                    )
                    said = [*run.messages, *story.messages]
                    if reader is None:
                        again = transcript.render(member, said, run.context, active_lessons, run_notes, **arguments)
                    else:  # D475: with the skills the first turn read, which its result is not in the messages
                        again, _ = _render_with_skills(reader, plain_notes, member, said, run.context, active_lessons, **arguments)
                    if search is not None:
                        search.set_left_out(again.left_out)
                    previous = engine_task
                    if previous is not None:  # it has given its result: let it end, never hold the turn for it
                        await asyncio.wait({previous}, timeout=5)
                        previous.cancel()
                        with suppress(asyncio.CancelledError, Exception):
                            await previous
                    again_system, again_prompt = again.system, again.prompt
                    if masker is not None:  # D402: the second turn is handed to the CLI too; an error here keeps the first answer (the `except` below)
                        again_system, again_prompt = cli_masking.mask_input(masker, again_system, again_prompt)
                    second = TurnContext(
                        again_system, again_prompt, directory, work, diagnostics, (), None, light=light, claude_choice=claude_choice
                    )
                    inbox_sink = _InboxSink(inbox, asyncio.get_running_loop().create_future(), generation)
                    sink = _sink_for(inbox_sink, masker)

                    async def run_again() -> None:
                        try:
                            await engine.run_turn(second, sink, Gate(port, host.secret))
                            # A turn that started reports its end through the stream (a result line, or eof);
                            # only one that never started (no CLI, a crash) says nothing, and is told here.
                            failed = not sink.ready.done()
                        except asyncio.CancelledError:
                            raise
                        except Exception:  # noqa: BLE001 - the first answer stands
                            log.warning(f"{kind} guard: the second turn crashed", exc_info=True)
                            failed = True
                        if failed:
                            mark_failed()
                            await inbox.put(("retry_failed", generation))

                    cannot_asked = True
                    asked_by = kind
                    if kind == "claim":
                        notes.handoff_claim_guard = handoff_claim_guard.UNCHANGED
                    elif kind == "cannot":
                        notes.cannot_guard = cannot_guard.UNCHANGED
                    elif kind == "iron":
                        notes.iron_rule = iron_rule.UNCHANGED
                        iron_for = who
                    if kind == "iron":
                        log.info(
                            "iron rule: Iris answered %s's work herself; asked her once more (thread %s, run %s)",
                            who, run.thread_id, run.run_id,
                        )
                    elif kind == "delivery":
                        log.info(
                            "delivery guard: asked %s again for a turn with no file (%s; thread %s, run %s)",
                            member.id, lacking, run.thread_id, run.run_id,
                        )
                    elif kind == "claim":
                        log.info(
                            "hand-off claim guard: asked %s again for a claim and named %s (thread %s, run %s)",
                            member.id, who, run.thread_id, run.run_id,
                        )
                    else:
                        log.info(
                            "cannot guard: asked %s again for a refusal and named %s (thread %s, run %s)",
                            member.id, who, run.thread_id, run.run_id,
                        )
                    engine_task = asyncio.create_task(run_again())
                    return True
                except Exception:  # noqa: BLE001 - the guard never fails a turn
                    log.warning("cannot guard failed", exc_info=True)
                    return False

            async for event in _drive(
                run, offered, inbox, spawn, failed_exit, local, guard, handed_over, retry, mark_failed, mark_called, undelivered,
                lambda: iron_for, hold=holding,
            ):
                yield event
        finally:
            if engine_task is not None:
                engine_task.cancel()
                with suppress(asyncio.CancelledError, Exception):
                    await engine_task
            for task in list(tasks):
                task.cancel()
            for task in list(tasks):
                with suppress(asyncio.CancelledError, Exception):
                    await task
            await host.close()
            for line in diagnostics.at_close:
                line()
            if masker is not None:
                masker.clear()  # D402: every path (end, error, cancel) forgets the map

            usage_counter.note_turn(member.id, engine.key, diagnostics.health, usage_counter.monotonic() - attempt_started, usage_counter.source_of(run.messages, run.assertion))  # D102/D126: what the engine reported and the time it took, counts only


async def _drive(*args, hold: bool = False, **kwargs):
    """`_drive_events`, with the iron rule's holding (D265). While `hold` is true Iris's events are kept, not sent: the turn
    may be replaced by a second one. They are released at the first tool call (the turn then is not the plain answer the
    rule is about), at an error and at the end. The inner state machine says what to do with two markers: IRON_SWAP (the
    held first reply is set aside, the second turn is held next) and IRON_FALLBACK (the second turn handed nothing over:
    the first reply, then one fixed line). A hand-off call in the second turn releases it and drops the first reply."""
    if not hold:
        async for event in _drive_events(*args, **kwargs):
            yield event
        return
    held: list[dict] = []
    first: list[dict] | None = None
    holding = True
    async for event in _drive_events(*args, **kwargs):
        kind = event.get("type")
        if kind == IRON_SWAP:
            first, held = held, []
        elif kind == IRON_FALLBACK:
            message_id = agui.new_id("msg-")
            for item in [*(first or []), agui.text_start(message_id),
                         agui.text_content(message_id, "\n\n" + event["text"]), agui.text_end(message_id)]:
                yield item
            held, first, holding = [], None, False
        elif not holding:
            yield event
        elif kind in ("TOOL_CALL_START", "RUN_ERROR", "RUN_FINISHED"):
            first, holding = None, False
            for item in held:
                yield item
            held = []
            yield event
        else:
            held.append(event)
    for item in held:  # the inner machine always ends with RUN_FINISHED or RUN_ERROR; nothing stays held
        yield item


async def _drive_events(run: RunInput, offered: set[str], inbox: asyncio.Queue, spawn, failed_exit,
                 local: iris_tools.IrisTools | None = None,
                 guard: Callable[[report_guard.Story], Awaitable[str | None]] | None = None,
                 handed_over: list[str] | None = None,
                 retry: Callable[[report_guard.Story, int], Awaitable[bool]] | None = None,
                 cannot_failed: Callable[[], None] = lambda: None,
                 cannot_called: Callable[[], None] = lambda: None,
                 undelivered: Callable[[report_guard.Story], tuple[str, str] | None] | None = None,
                 iron_for: Callable[[], str | None] = lambda: None):
    """The segment's state machine. Ends with exactly one RUN_FINISHED or RUN_ERROR."""
    handed_over = handed_over if handed_over is not None else []
    local_names = local.names if local is not None else frozenset()
    loop = asyncio.get_running_loop()
    deadline = loop.time() + SEGMENT_TIMEOUT_SECONDS
    text = _Text()
    story = report_guard.Story()  # this segment's reply and calls, for the report guard
    generation = 0  # the engine turn being read: the cannot guard starts a second one (cannot_guard.py)
    seen: list[ToolUse] = []  # tool_use lines no bridge call has claimed yet
    waiting: list[ipc.BridgeCall] = []  # bridge calls whose tool_use line has not been read yet
    in_flight = 0  # deployment calls running
    handed = 0  # calls left for OpenBot to run
    blocked: list[tuple[dict, str]] = []  # hand-offs that need the person (arguments, refusal)
    refused: list[tuple[str, dict]] = []  # calls the CLI refused and this segment handed over (name, input)
    loops = loop_guard.LoopGuard(run.messages, (run.person_language or ("en",))[0])  # D392
    # A guard's line that ends the turn at the engine's next request (D392, D463). Not at the refused call: the same message
    # can hold other work (a hand-off, a card, a call still to come), which must go on. `worked`: this message announced one.
    stop_line: str | None = None
    worked = False
    unsearched = 0  # D463: searches not run, over the limit of refusals

    def ask_the_person() -> list[dict]:
        message_id = agui.new_id("msg-")
        return [
            *text.close(),
            agui.text_start(message_id),
            agui.text_content(message_id, handoff_needs_person(blocked)),
            agui.text_end(message_id),
            agui.run_finished(run),
        ]

    async def ending() -> list[dict]:
        """What closes a turn that ends in text: the report guard's lines, else the fixed sentence for a turn
        with no text at all (report_guard.py)."""
        events: list[dict] = []
        # D207: a builder's turn that delivered no file ends with the fixed report, never with a cut or pasted script alone.
        lacks = undelivered(story) if undelivered is not None else None
        if lacks:
            events.extend(text.append(*lacks))
            return events
        added = await guard(story) if guard is not None else None
        if added:
            events.extend(text.append(*added))
        elif not story.reply().strip():
            # Nothing for the person: never end a turn in silence (report_guard.py).
            log.warning(
                "segment ended with no text for the person (thread %s, run %s, last call %s)",
                run.thread_id, run.run_id, report_guard.last_attempt(run.messages, story),
            )
            events.extend(text.append(report_guard.no_answer_text(run.messages, story)))
        return events

    def iron_fallback() -> list[dict]:
        """D265: the iron rule's second turn ended and made no hand-off: the marker that tells `_drive` to show the first reply
        and one fixed line (never nothing). Empty when the rule did not ask, or the second turn handed over."""
        name = iron_for()
        if name and generation > 0 and not story.called:  # any call in the second turn (the first made none) means it stands as it is
            log.warning("iron rule: the second turn handed nothing over; the first reply stands with a line (thread %s)", run.thread_id)
            return [{"type": IRON_FALLBACK, "text": iron_rule.fallback(name, (getattr(run, "person_language", None) or ("en",))[0])}]
        return []

    def claim(call: ipc.BridgeCall) -> ToolUse | None:
        for use in seen:
            if use.name == call.name and _same(use.input, call.arguments):
                seen.remove(use)
                return use
        return None

    def announce(call: ipc.BridgeCall, use: ToolUse | None) -> list[dict]:
        nonlocal in_flight, handed, worked
        worked = True
        call_id = use.id if use else agui.new_id("call-")
        parent = text.id_for(use.message_id) if use else text.last
        events = [*text.close(), *agui.tool_call_events(call_id, call.name, call.arguments, parent)]
        story.call(call_id, call.name, call.arguments)
        if generation > 0:
            cannot_called()
        if call.name in run.deployment_tools:
            in_flight += 1

            async def deploy():
                reply = await call_deployment_tool(call.name, call.arguments, run.assertion)
                await inbox.put(("deployed", (call, call_id, reply)))

            spawn(deploy())
        else:
            handed += 1
            spawn(_later(SETTLE_SECONDS, inbox, ("settle", None)))
        return events

    while True:
        remaining = deadline - loop.time()
        if remaining <= 0:
            yield agui.run_error(f"{claude_cli.LABEL} took too long on this turn and was stopped.", claude_cli.TURN_TIMEOUT)
            return
        try:
            kind, payload = await asyncio.wait_for(inbox.get(), remaining)
        except TimeoutError:
            continue

        if kind == "stream":
            if isinstance(payload, MessageStart):
                for event in text.close():
                    yield event
                # The ceiling: twice the limit ends the turn whatever else the message did, so that a stuck call beside other
                # work cannot go on for ever. The engine starts a message only after every earlier call is answered.
                over = loops.stopped >= 2 * loop_guard.STOP_LIMIT or unsearched >= earlier_messages.REFUSAL_LIMIT
                if stop_line is not None and not handed and (over or not worked):
                    message_id = agui.new_id("msg-")
                    for event in [agui.text_start(message_id), agui.text_content(message_id, stop_line),
                                  agui.text_end(message_id), agui.run_finished(run)]:
                        yield event
                    return
                stop_line, worked = None, False
            elif isinstance(payload, TextDelta):
                if not handed:
                    story.text(payload.message_id, payload.text)
                    for event in text.delta(payload.message_id, payload.text):
                        yield event
            elif isinstance(payload, ToolUse):
                if payload.name in local_names:
                    continue  # answered locally, never announced
                seen.append(payload)
                for call in list(waiting):
                    use = claim(call)
                    if use is not None:
                        waiting.remove(call)
                        for event in announce(call, use):
                            yield event
            elif isinstance(payload, Refused):
                if payload.name not in offered or payload.name in run.deployment_tools or payload.input is None:
                    continue  # stays refused: the model has the CLI's own answer (logged at the end)
                seen[:] = [use for use in seen if use.id != payload.id]
                refused.append((payload.name, payload.input))
                handed_over.append(payload.name)
                call = ipc.BridgeCall(payload.name, payload.input, loop.create_future())
                for event in announce(call, ToolUse(payload.message_id, payload.id, payload.name, payload.input)):
                    yield event
            elif isinstance(payload, Finished):
                if blocked:
                    for event in ask_the_person():
                        yield event
                    return
                failure = None if handed else payload.failure()
                if failure is not None and generation > 0:
                    # The cannot guard's second turn failed (a limit, an error): the first answer is whole
                    # and already shown, so the turn ends with it (cannot_guard.py: it never breaks a turn).
                    log.warning("cannot guard: the second turn failed; the first answer stands (thread %s)", run.thread_id)
                    cannot_failed()
                    fallback = iron_fallback()
                    if fallback:
                        yield fallback[0]
                        yield agui.run_finished(run)
                        return
                    for event in await ending():
                        yield event
                    for event in text.close():
                        yield event
                    yield agui.run_finished(run)
                    return
                story.cut = payload.cut
                if failure is None and not handed:
                    # The turn ends here. The CLI's result text can carry what no delta did: all of the
                    # answer, or the end of it. Only text that is not on the person's screen is sent,
                    # compared exactly; in any doubt nothing is (report_guard.unsent_tail).
                    shown = story.last_text()
                    unsent = report_guard.unsent_tail(shown, payload.text or "")
                    if unsent is not None:
                        story.extend_last(unsent)
                        for event in text.append(unsent, "") if shown.strip() else text.delta("result", unsent):
                            yield event
                    # A refusal of capability gets one second turn, with the colleague named (cannot_guard.py).
                    if retry is not None and await retry(story, generation + 1):
                        generation += 1
                        for event in text.close():
                            yield event
                        if iron_for():
                            yield {"type": IRON_SWAP}
                        text = _Text()  # a new answer is a new message; its CLI ids may repeat the first turn's
                        story.next_turn()
                        continue
                    fallback = iron_fallback()
                    if fallback:
                        yield fallback[0]
                        yield agui.run_finished(run)
                        return
                    # A turn that did work closes with its report (report_guard.py).
                    for event in await ending():
                        yield event
                for event in text.close():
                    yield event
                yield failure or agui.run_finished(run)
                return

        elif kind == "call":
            call: ipc.BridgeCall = payload
            if call.name == earlier_messages.NAME and call.name in local_names:
                # D463: reading the conversation again is not work: no guard and no report counts it.
                if local.exhausted:  # each refusal was one more request to the engine: no further one
                    call.answer(ipc.ToolReply(earlier_messages.STOPPED, True))
                    log.warning("search of earlier messages: too many refusals (thread %s, run %s)", run.thread_id, run.run_id)
                    unsearched += 1
                    stop_line = earlier_messages.stopped_line((getattr(run, "person_language", None) or ("en",))[0])
                    continue
                spawn(_answer_locally(local, call, None, run))
                continue
            if call.name == skills.NAME and call.name in local_names:
                # D475: reading one's own skill is not work: no guard and no report counts it.
                if local.spent:
                    call.answer(ipc.ToolReply("Refused. Do not read another skill.", True))
                    unsearched += 1
                    stop_line = skills.stopped_line((getattr(run, "person_language", None) or ("en",))[0])
                    continue
                spawn(_answer_locally(local, call, None, run))
                continue
            if call.name in local_names:
                local_id = agui.new_id("local-")
                story.call(local_id, call.name, call.arguments)
                spawn(_answer_locally(local, call, lambda reply, at=local_id: story.result(at, reply.text, reply.is_error), run))
                continue
            if call.name not in offered:
                call.answer(ipc.ToolReply("Refused. That tool was not offered for this turn.", True))
                continue
            # D392 (loop_guard.py): an exact call refused twice in this turn is not run, announced or handed over a third time.
            stop = loops.check(call.name, call.arguments, story.messages)
            if stop is not None:
                claim(call)  # the CLI's own tool_use line for it is dropped, nothing is announced
                call.answer(ipc.ToolReply(stop, True))
                if loops.ends_the_turn:
                    stop_line = loops.line(call.name)
                continue
            again = next((entry for entry in refused if entry[0] == call.name and _same(entry[1], call.arguments)), None)
            if again is not None:
                # The model repeated, under the right name, a call this segment already handed over.
                refused.remove(again)
                call.answer(ipc.ToolReply("This call was already handed over; its result comes with your next turn.", True))
                continue
            use = claim(call)
            if use is None:
                waiting.append(call)
                spawn(_later(MATCH_SECONDS, inbox, ("unclaimed", call)))
                continue
            for event in announce(call, use):
                yield event

        elif kind == "mask_failed":
            # D402: a tool result could not be masked, so it was not given to the CLI (ipc.BridgeHost): the turn is held back.
            yield agui.run_error(masking.HELD_BACK)
            return

        elif kind == "unclaimed":
            if payload in waiting:
                waiting.remove(payload)
                for event in announce(payload, None):
                    yield event

        elif kind == "deployed":
            call, call_id, reply = payload
            in_flight -= 1
            if call.name == HANDOFF_TOOL and needs_the_person(reply):
                blocked.append((call.arguments, reply.text))  # never answered to the CLI
            else:
                call.answer(reply)
                story.result(call_id, reply.text, reply.is_error)
            for event in text.close():
                yield event
            yield agui.tool_call_result(call_id, reply.text)
            if blocked and in_flight == 0:
                for event in ask_the_person():
                    yield event
                return
            if handed:
                spawn(_later(SETTLE_SECONDS, inbox, ("settle", None)))

        elif kind == "settle":
            if handed and in_flight == 0 and not waiting:
                for event in text.close():
                    yield event
                yield agui.run_finished(run)
                return

        elif kind == "retry_failed":
            if payload != generation:
                continue
            # The second turn could not run: the first answer stands, as if the guard had not asked.
            fallback = iron_fallback()
            if fallback:
                yield fallback[0]
                yield agui.run_finished(run)
                return
            for event in await ending():
                yield event
            for event in text.close():
                yield event
            yield agui.run_finished(run)
            return

        elif kind == "eof":
            if payload is not None and payload != generation:
                continue  # the end of the turn the cannot guard replaced
            if blocked:
                for event in ask_the_person():
                    yield event
                return
            if generation > 0 and not handed:
                # The second turn ended with no result line: the first answer stands.
                log.warning("cannot guard: the second turn gave no result; the first answer stands (thread %s)", run.thread_id)
                cannot_failed()
                fallback = iron_fallback()
                if fallback:
                    yield fallback[0]
                    yield agui.run_finished(run)
                    return
                for event in await ending():
                    yield event
                for event in text.close():
                    yield event
                yield agui.run_finished(run)
                return
            for event in text.close():
                yield event
            yield agui.run_finished(run) if handed else await failed_exit()
            return
