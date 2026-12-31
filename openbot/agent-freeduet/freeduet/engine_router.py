"""The engine chain in the member path (ENGINES_PLAN slice 3, section 5).

WHEN IT RUNS. Only for a member whose chain has more than one engine this service can run, or who is pinned
(:meth:`Router.engaged`). The default install is Claude Code alone, and for it nothing here runs: ``app._events``
calls ``run_segment`` with the recorded Claude engine exactly as before, whatever the breaker says (the 52
goldens and ``test_engine_state_neutral.py`` hold that).

WHAT IT DOES. One POST is one segment, and the router runs the segment on the first engine of the member's chain
that the breaker lets in (``EngineState.begin``), once per attempt, and records each attempt's outcome once
(:class:`_Attempt`, which settles the ticket the way ``RecordedEngine`` does). When the engine stops the segment
with a failure the plan lets a turn move on from (a limit, a sign-in, a transient failure), the next engine
continues IN THE SAME SEGMENT, and the person sees one short sentence (engine_notices.py):

* nothing was said or done yet: the next engine answers instead;
* text was said: the next engine gets that text as the end of the transcript and is told not to repeat it;
* a tool call ran and has its result (a deployment tool inside the segment): the call and its result are in the
  transcript, and the model is told, as always, never to repeat a call that has a result. A segment that ends on a
  tool OpenBot runs is not a failure: it ends with RUN_FINISHED, the approval gate runs the call, and the next POST
  walks the chain afresh, so every write still meets the gate and a switch happens only at a segment boundary.

MODES (``switching`` in the engines file, per member or ``default``): ``automatic`` (the default) and
``ask-first``, which stops with one fixed question (a plain assistant message and RUN_FINISHED, the way
``ask_the_person`` pauses a turn; no card, nothing on the server) and reads the person's next message as the
answer. ``pin`` never falls back: the turn stops with a plain message that names the limited engine and until
when. DISABLE is ``enabled: false`` in the file, which ``ordered_chain`` already honours.

THE LEDGER (ledger.py). An engine that costs money and that the person put under ``metered.enforce: ledger`` is checked before
it starts a turn: at or over today's or this month's cap, or with a ledger that cannot tell what was spent, it is skipped
exactly like a limited engine (the same notices, the pin stops and says so, ask-first asks), and it is available again when the
UTC day or month turns. Its turns are recorded when they end (``EngineState.finish``). A turn that crosses a cap while it runs
finishes: the limit is checked before a turn, not during it. No engine of a default install is in this group, and for them
nothing here runs.

THE PERSON'S MODE. The server sends what the person chose on the Engines page for this member with the run
(``RunInput.engine_choices``, engine_choices.py). Their mode replaces the file's; the pin stays the file's. Without a
choice, or with one this service cannot read, the file's ``switching:`` entry is used as before. The mode decides only
whether the router asks before it switches. It never decides what may run: the ledger's check is made in ``_pick`` for every
engine of the order, whatever the mode, and whatever the person answers to a question (``switch``, or the name of an
engine), so an engine held by a cap is skipped in either mode and no answer lifts the hold.

NO REPEAT AFTER A CONTINUATION (D384). The new attempt is told not to repeat the earlier text, and ``repeat_filter.RepeatFilter`` drops
what it repeats anyway from the first text it says (see that module); tool calls and their results pass through unchanged.

SHORT HOLDS WAIT (D121). When the engine that should answer asks for a short wait (``HOLD_WAIT_MAX_SECONDS``, a rate limit or a
usage limit whose end is within that time, from ``Retry-After`` or the breaker's hold), the turn says so in one line, waits and
tries THAT engine again, once per turn (``MAX_HOLD_WAITS``), instead of switching. A second failure, a longer hold, a cap the
person set, a sign-in or any other failure switch as before (and ask-first asks then). A wait changes no engine, so it needs no
answer in ask-first mode and counts no switch; a pin waits too. While it waits the turn's stream stays open: ``agui.sse`` sends a
keep-alive comment whenever nothing was sent for ``KEEPALIVE_SECONDS``, the same way as for a local model that is reading.

BOUNDS. ``MAX_SWITCHES`` (2, the plan's loop guard) engine switches per turn, then a plain message.
``FIRST_OUTPUT_SECONDS`` without a word or a tool call from an engine is a ``transient`` failure of that engine
and the turn moves on; the segment's own whole-turn timeout stays the segment's and is recorded as ``transient``
only when the engine had said nothing. ``PROBE_EVERY_SECONDS``: an engine the breaker holds ``signed_out`` is
probed (``claude --version`` and ``claude auth status``, never a model call) at most once in that time, and only
when a turn would walk past it, so a sign-in the person did in a terminal is seen without any turn being spent.
"""

from __future__ import annotations

import asyncio
import contextlib
import dataclasses
import logging
import math
import os
import time
from collections.abc import AsyncIterator, Mapping
from datetime import datetime

from . import agui, engine_choices, engine_notices as notices, engine_timing
from .agui import RunInput
from .claude_cli import ENGINE_LIMITED, ENGINE_UNAVAILABLE
from .compatible_engine import adapters_from_config
from .engine_adapter import EngineAdapter, Gate, Health, Outcome, ProbeResult, Sink, TurnContext

from .engine_state import SIGNED_OUT, EngineState, ledger_file
from .engines import (
    COMPATIBLE_KIND,
    Engine,
    EnginesConfig,
    Switching,
    chain_ids,
    context_limit,
    first_answer_limit,
    is_light,
    is_local_model,
    is_openrouter,
    exclusion_code,
    exclusion_reason,
    is_free_cloud,
    ledger_engine_ids,
    paid_assistant_ids,
    claude_choice_for,
    order_logins_first,
    ordered_chain,
    paid_gateway_gap,
    paid_gateway_refusal,
    paid_gateway_refused,
    refused_paid_gateways,
    switching_for,
    tier_at_least,
)
from .failure_classifier import AUTH, CREDITS, RATE_LIMIT, REJECTED, TRANSIENT, USAGE_LIMIT, Failure
from .tools_as_text import NOTE as TOOLS_AS_TEXT_NOTE, TOOLS_AS_TEXT, looks_like_tool_call_text
from . import origin, plan_cap, plan_leak
from .plan_leak import PLAN_LEAK
from .ledger import DAILY, Ledger, Limits, shared as shared_ledger
from .members import Member
from .repeat_filter import RepeatFilter, candidates_from
from . import transcript
from .segment import CONTEXT_TOO_SMALL, SegmentNotes, run_segment

log = logging.getLogger("freeduet.engine_router")

MAX_SWITCHES = 2
# D121: an engine that asks the turn to wait this long or less (a per-minute rate limit: `Retry-After`, or the limit the breaker holds
# it to) is waited for and tried again once, not left for another engine. A longer hold switches as before.
HOLD_WAIT_MAX_SECONDS = 90.0
HOLD_WAIT_CUSHION_SECONDS = 1.0  # past the stated moment, so the engine is not asked a second too early
MAX_HOLD_WAITS = 1  # waits in one turn, so a chain of engines that all rate-limit cannot hold a turn for minutes
LOCAL_NOTICE_AFTER_SECONDS = 15.0  # D108: a local model silent this long is said to be reading
PROBE_EVERY_SECONDS = 60.0
PROBE_WAIT_SECONDS = 10.0
SWITCHABLE = frozenset({RATE_LIMIT, USAGE_LIMIT, CREDITS, AUTH, TRANSIENT, TOOLS_AS_TEXT, PLAN_LEAK, notices.TOO_LONG})
# D331: the two failures that are a model's choice, not an engine's health. In a run with no person in it (a routine, a check-in, a
# colleague's report) they pass to the next allowed engine without the ask-first question, which nobody there would answer.
MODEL_CHOICE_FAILURES = frozenset({TOOLS_AS_TEXT, PLAN_LEAK})
UNATTENDED_KINDS = frozenset({"routine", "responsibility", "handoff"})  # the run statement's initiator kinds (origin.run_claims)
HOLD_CHARS = 1200  # D331: a message with a planning signal is held back until it ends; one with none is released after this many characters
# D238: a gateway or a local model that refuses the request as sent (Ollama: "model not found", a 400 from a free router) is not the
# engine's health, and the plan says "the turn moves on". It did not for a gateway: the turn stopped there with the engine's own error
# while the next engine of the chain was free to answer. Only an engine that runs on an address (the compatible kind) moves on for it.
SWITCHABLE_FOR_A_GATEWAY = frozenset({REJECTED})
TOOK_TOO_LONG = "took too long on this turn"


def first_output_seconds() -> float:
    """How long an engine may say nothing before the turn moves on. Claude may think a long while before its
    first word, so the default is generous; ``FREEDUET_FIRST_OUTPUT_SECONDS`` sets it."""
    try:
        return max(1.0, float(os.environ.get("FREEDUET_FIRST_OUTPUT_SECONDS", "") or 180.0))
    except ValueError:
        return 180.0


class _Attempt(EngineAdapter):
    """One engine's go at a segment. Reports the outcome to the breaker once, like ``RecordedEngine``, plus what
    only the router knows: a first-output timeout is a transient failure; the whole-turn timeout is one only when
    the engine had said nothing."""

    def __init__(self, engine: EngineAdapter, state: EngineState, ticket, member_id: str | None = None):
        self._engine, self._state, self._ticket = engine, state, ticket
        self.member_id = member_id  # D366: for the log line when the engine stays silent
        self.diagnostics = None
        self.key, self.label, self.kind, self.capabilities = engine.key, engine.label, engine.kind, engine.capabilities
        self.health: Health | None = None
        self.hint: str | None = None  # "first_output" or "whole_turn"
        self.tools_as_text = False  # D116: the turn ended with a tool call written as text; set by the router
        self.plan_leak = False  # D331: the turn ended with the model's own planning as the reply; set by the router
        self.too_long = False  # D121: the transcript could not fit this engine's context and nothing was sent; set by the router
        self._settled = False

    def child_env(self, source=None):
        return self._engine.child_env(source)

    def masked(self) -> bool:
        return self._engine.masked()

    async def probe(self) -> ProbeResult:
        return await self._engine.probe()

    async def run_turn(self, ctx: TurnContext, sink: Sink, gate: Gate) -> Outcome:
        self.health = ctx.diagnostics.health
        self.diagnostics = ctx.diagnostics
        ctx.diagnostics.member = self.member_id
        try:
            return await self._engine.run_turn(ctx, sink, gate)
        finally:
            self.settle()

    def timing_summary(self, diagnostics=None) -> dict | None:
        """D366: what the engine's own attempt shows so far; None when the engine has not started or keeps none."""
        try:
            about = diagnostics or self.diagnostics
            return self._engine.timing_summary(about) if about is not None else None
        except Exception:  # noqa: BLE001  # a note for the log must never change what the turn does
            return None

    def idle_seconds(self, diagnostics=None) -> float | None:
        """D369. How long the engine itself has given no line; None when it cannot say (the router then waits as before)."""
        try:
            about = diagnostics or self.diagnostics
            seconds = self._engine.idle_seconds(about) if about is not None else None
            return float(seconds) if seconds is not None else None
        except Exception:  # noqa: BLE001  # a note for the wait must never change what the turn does
            return None

    def settle(self) -> None:
        if self._settled:
            return
        self._settled = True
        health = self.health if self.health is not None else Health()
        if health.failure is None and (self.hint == "first_output" or (self.hint == "whole_turn" and not health.answered)):
            health = dataclasses.replace(health, failure=Failure(TRANSIENT))  # what the engine reported of its use stays
        self._state.finish(self.key, self._ticket, health)

    @property
    def failure(self) -> Failure | None:
        if self.tools_as_text:
            return Failure(TOOLS_AS_TEXT)
        if self.plan_leak:
            return Failure(PLAN_LEAK)
        if self.too_long:
            return Failure(notices.TOO_LONG)  # not the engine's health: it never ran, so the breaker is told nothing
        if self.health is not None and self.health.failure is not None:
            return self.health.failure
        return Failure(TRANSIENT) if self.hint == "first_output" else None


_END = object()


async def _next(generator):
    try:
        return await generator.__anext__()
    except StopAsyncIteration:
        return _END


def _say(text: str) -> list[dict]:
    message_id = agui.new_id("msg-")
    return [agui.text_start(message_id), agui.text_content(message_id, text), agui.text_end(message_id)]


def _text_of(message: dict) -> str:
    content = message.get("content")
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(part.get("text", "") for part in content if isinstance(part, dict))
    return ""


class _TextGuard:
    """D116: holds back the part of an assistant message that could be a tool call written as text, so that it is never
    delivered as the answer. Prose is streamed as it comes; from the first ``<``, ``{`` or backtick the rest of the message is
    held until the message ends, and then delivered when it is ordinary text, or dropped when the whole message ends with a
    text-written tool call (``tools_as_text.looks_like_tool_call_text``). Used only for an engine that runs on a key (a
    gateway), where a small model may do this. Nothing is parsed or run."""

    def __init__(self, tools_offered: bool = True, names: frozenset[str] = frozenset(), runs: frozenset[tuple[str, ...]] = frozenset()):
        self._tools_offered = tools_offered
        self._names, self._runs = (names, runs) if tools_offered else (frozenset(), frozenset())  # D331: planning is judged only with tools
        self._released = True  # D331: a message is held from its first character only when planning could be judged
        self.leaked = False
        self._start: dict | None = None
        self._id: str | None = None
        self._text = ""
        self._sent = 0
        self._opened = False
        self.flagged = False
        self.tool_seen = False

    @property
    def tools_as_text(self) -> bool:
        """The LAST message of the attempt is a text-written call and nothing real was done before it: the engine failed the turn."""
        return self.flagged and not self.tool_seen

    @property
    def plan_leaked(self) -> bool:
        """D331: the LAST message is the model's own planning, written before any real tool call: not an answer."""
        return self.leaked and not self.tool_seen

    @property
    def text_call_after_tools(self) -> bool:
        """The last message is a text-written call, but a real tool call was made before it: nothing is run or repeated, the
        person is told in one sentence."""
        return self.flagged and self.tool_seen

    def _open(self) -> list[dict]:
        if self._opened or self._start is None:
            return []
        self._opened = True
        return [self._start]

    def _content(self, upto: int) -> list[dict]:
        if upto <= self._sent:
            return []
        events = self._open()
        events.append({**agui.text_content(self._id or "", self._text[self._sent:upto])})
        self._sent = upto
        return events

    def feed(self, event: dict) -> list[dict]:
        kind = event["type"]
        if kind.startswith("TOOL_CALL"):
            self.tool_seen = True
            self.flagged = False  # a real call came after any text-written one: that text was only noise
        if kind == "TEXT_MESSAGE_START":
            self.flagged = False  # only the LAST message of the attempt decides
            self.leaked = False
            self._start, self._id = event, event.get("messageId")
            self._text, self._sent, self._opened = "", 0, False
            self._released = not (self._names or self._runs) or self.tool_seen
            return []
        if kind == "TEXT_MESSAGE_CONTENT" and self._start is not None:
            self._text += event.get("delta") or ""
            if not self._released:
                # D331: hold the start of the message; with no planning signal in its first HOLD_CHARS it streams as before.
                if len(self._text) < HOLD_CHARS or plan_leak.may_be_planning(self._text[:HOLD_CHARS], self._names):
                    return []
                self._released = True
            cut = next((i for i in range(self._sent, len(self._text)) if self._text[i] in "<{`"), len(self._text))
            return self._content(cut)
        if kind == "TEXT_MESSAGE_END" and self._start is not None:
            out: list[dict] = []
            if self._sent < len(self._text):
                if looks_like_tool_call_text(self._text, self._tools_offered):
                    self.flagged = True
                elif not self.tool_seen and plan_leak.is_leaked_planning(self._text, self._names, self._runs):
                    self.leaked = True
                else:
                    out = self._content(len(self._text))
            if self._opened:
                out.append(event)
            self._start = None
            return out
        return [event]


_RANK = {notices.NONE: 0, notices.TEXT: 1, notices.TOOL: 2}


#: D287: the paid engines already named in the log in this process (one line each, at the first start).
_ANNOUNCED_PAID: set[str] = set()


class Router:
    def __init__(self, state: EngineState, adapters: Mapping[str, EngineAdapter], config: EnginesConfig,
                 clock=time.monotonic, ledger: Ledger | None = None, sleep=asyncio.sleep):
        self.state, self.adapters, self.config, self._clock = state, dict(adapters), config, clock
        self._sleep = sleep  # D121: a test passes a sleep that moves its fake clock
        self._probed_at: dict[str, float] = {}
        for adapter in self.adapters.values():
            state.register(adapter)
        # The engines that cost money and that the person put under `metered.enforce: ledger` are held to the limits by a
        # ledger, which is made here so that none of them can ever run without one (`ledger` is for tests). A default
        # install has none of them: no ledger is made, no file is read, and nothing below runs.
        held = ledger_engine_ids(config) & (set(self.adapters) | paid_assistant_ids(config))
        if held:
            the_ledger = ledger if ledger is not None else shared_ledger(ledger_file())
            limits = Limits.of(config.metered)
            state.attach_ledger(the_ledger, limits, frozenset(held))
            for engine_id in sorted(held):
                adapter = self.adapters.get(engine_id)
                if hasattr(adapter, "hold_to"):
                    adapter.hold_to(the_ledger, limits)  # D287: the engine asks the ledger before every request of a turn, not only before it
                if engine_id not in _ANNOUNCED_PAID:
                    _ANNOUNCED_PAID.add(engine_id)
                    log.warning(
                        "paid engine %s is live: it spends your own money at its provider, under the limits you set (%s %s a month, "
                        "%s a day). Switch it off on the Engines page if you did not mean this.",
                        engine_id, limits.monthly, limits.currency, limits.daily,
                    )
        # A paid gateway the person switched on and that does not run (it has no adapter): `GET /engines` lists it as
        # refused, with the reason, so the person can see it did not simply vanish.
        for engine in refused_paid_gateways(config):
            if engine.id not in self.adapters:
                state.register_refused(engine.id, engine.id, engine.kind, paid_gateway_refusal(engine.id, paid_gateway_gap(engine, config)))

    # -- the plan for a member ------------------------------------------------------------------

    def _runnable(self, member_id: str) -> list[str]:
        return [e.id for e in ordered_chain(member_id, self.config) if e.id in self.adapters]

    def _recommended(self, member_id: str) -> list[str]:
        """D115: the same engines in the recommended order, logins first. What "back to the recommended order" puts."""
        running = [e for e in ordered_chain(member_id, self.config) if e.id in self.adapters]
        return [e.id for e in order_logins_first(running)]

    def _claude(self, member_id: str) -> dict:
        """D139: the member's Claude model and effort as the file has them; ``None`` is the subscription's default."""
        choice = claude_choice_for(member_id, self.config)
        return {"model": choice.model if choice else None, "effort": choice.effort if choice else None}

    def engaged(self, member_id: str) -> bool:
        """More than one engine to walk, or a pin, or a paid gateway the person put in the chain and switched on, which
        FreeDuet does not run (the turn goes through here then, so that the person is told why that gateway did not
        answer, in the words of ``all_limited``, and not left with the first engine's own message). Otherwise the
        member's turn is the one it always was."""
        return (
            len(self._runnable(member_id)) > 1
            or switching_for(member_id, self.config).pin is not None
            or bool(self._paid_left_out(member_id))
            # D403: a login held by the person's cap on the plan's weekly use, even when it is the only engine: the turn goes through here
            # so that it stops with the cap's own words and does not start the login.
            or any(plan_cap.hold_of(key, self.state.now()) is not None for key in self._runnable(member_id))
        )

    def overview(self, member_ids) -> list[dict]:
        """What the engines file gives each member, for ``GET /engines`` (docs/design/engines-dashboard.md 3.2).
        Read-only, and a closed vocabulary: engine ids, one word per reason (``engines.exclusion_code``) and the
        two switching values, and (D115) whether the person ordered the member's engines by hand (``own_order``). The person's own choices are not here: the server holds them and lays them over this.

        ``chain`` is the engines that will be tried, in order (logins first, every excluded engine removed, and only
        those this service has an adapter for). ``left_out`` is each engine the member's list names that will not run,
        with the word for why: ``not_set_up`` when it is allowed but this service has no way to run it."""
        members = []
        for member_id in member_ids:
            running = self._runnable(member_id)
            left_out = []
            for engine_id in chain_ids(member_id, self.config):
                if engine_id in running:
                    continue
                engine = self.config.engines.get(engine_id)
                left_out.append({"id": engine_id, "why": (exclusion_code(engine, self.config) if engine else None) or "not_set_up"})
            choice = switching_for(member_id, self.config)
            members.append({"id": member_id, "chain": running, "left_out": left_out, "mode": choice.mode, "pin": choice.pin, "own_order": member_id in self.config.own_order, "recommended_chain": self._recommended(member_id), "claude": self._claude(member_id)})
        return members

    def _is_paid_left_out(self, engine: Engine | None) -> bool:
        """A paid gateway that is switched on and not locked and that does not meet the conditions for running
        (`engines.paid_gateway_gap`: the maintainer's switch, the person's `metered:` words, cost reporting), so that FreeDuet
        cannot hold it to the limits (docs/ENGINES_PLAN.md slice 12)."""
        return engine is not None and paid_gateway_refused(engine, self.config)

    def _paid_left_out(self, member_id: str) -> list[str]:
        """The paid gateways of the member's chain that are left out for that reason: the person is told so, in
        plain words, when nothing else can answer."""
        engines = (self.config.engines[engine_id] for engine_id in chain_ids(member_id, self.config))
        return [engine.id for engine in engines if self._is_paid_left_out(engine)]

    def _paid_gaps(self, engine_ids: list[str]) -> dict[str, str | None]:
        """Why each of these left-out gateways does not run (`engines.paid_gateway_gap`), by its name."""
        return {engine_id: paid_gateway_gap(self.config.engines[engine_id], self.config) for engine_id in engine_ids}

    def _notice_kind(self, key: str, kind: str) -> str:
        """A missing or refused key is not a Claude sign-in: the notice for an engine that runs on a key says so."""
        return notices.KEY if kind == AUTH and self.adapters[key].kind == COMPATIBLE_KIND else kind

    # -- probing --------------------------------------------------------------------------------

    async def _probe_signed_out(self, keys: list[str]) -> None:
        for key in keys:
            row = self.state.row(key)
            if row is None or row.state != SIGNED_OUT:
                continue
            last = self._probed_at.get(key)
            if last is not None and self._clock() - last < PROBE_EVERY_SECONDS:
                continue
            self._probed_at[key] = self._clock()
            try:
                await asyncio.wait_for(self.state.probe(self.adapters[key]), PROBE_WAIT_SECONDS)
            except Exception:  # noqa: BLE001 - a probe never fails a turn
                log.warning("engine probe did not finish", exc_info=True)

    # -- a short hold (D121) --------------------------------------------------------------------

    def _short_hold(self, kind, until: datetime | None) -> int | None:
        """The whole seconds to wait for an engine held by a rate limit or a usage limit that ends within HOLD_WAIT_MAX_SECONDS, or
        None: another kind of stop, a cap the person set (never lifted by waiting), no known end, an end already past or too far."""
        if isinstance(kind, notices.Held) or kind not in (RATE_LIMIT, USAGE_LIMIT) or until is None:
            return None
        seconds = (until - self.state.now()).total_seconds()
        if seconds <= 0 or seconds > HOLD_WAIT_MAX_SECONDS:
            return None
        return math.ceil(seconds)

    @staticmethod
    def _unattended(run: RunInput) -> bool:
        """D331: no person is in this run's live turn, read ONLY from the run statement's initiator claims (minted by the server; the agent
        does not verify the signature, as everywhere else). Never from message text or message ids, which a person can write. A statement
        that is missing, malformed or names the person is NOT unattended: the question is asked as before."""
        claims = origin.run_claims(run.assertion)
        initiator = claims.get("initiator")
        kind = initiator.get("kind") if isinstance(initiator, dict) else None
        return kind in UNATTENDED_KINDS or origin.claims_a_handoff(claims)

    # -- the ask-first answer -------------------------------------------------------------------

    @staticmethod
    def _answer(messages: list[dict], lang: str) -> tuple[str, str] | None:
        """The person's reply to the ask-first question that stands directly before it, or None."""
        if len(messages) < 2 or messages[-1].get("role") != "user" or messages[-2].get("role") != "assistant":
            return None
        if notices.ASK_MARK[lang] not in _text_of(messages[-2]):
            return None
        return notices.parse_answer(_text_of(messages[-1]))

    # -- the turn -------------------------------------------------------------------------------

    async def run(self, run: RunInput, member: Member, notes: SegmentNotes) -> AsyncIterator[dict]:
        yield agui.run_started(run)
        lang = notices.language_of(run)
        zone = notices.zone_of(run)
        choice: Switching = engine_choices.apply(switching_for(member.id, self.config), run.engine_choices)
        order = self._runnable(member.id)
        if choice.pin is not None:
            pinned_engine = self.config.engines.get(choice.pin)
            # The person's switch and the refusal of a paid gateway hold for a pin exactly as for any chain: a pin never lifts them.
            left_out = pinned_engine is None or exclusion_reason(pinned_engine, self.config) is not None
            if choice.pin not in self.adapters or left_out:
                label = self.adapters[choice.pin].label if choice.pin in self.adapters else choice.pin
                if self._is_paid_left_out(pinned_engine):
                    gap = paid_gateway_gap(pinned_engine, self.config)
                    yield agui.run_error(notices.pinned_paid_off(lang, label, gap))  # D457: a switch, not a limit: no code
                else:
                    yield agui.run_error(notices.pinned_off(lang, label))
                return
            order = [choice.pin]
        await self._probe_signed_out(order)

        authorised, chosen = False, None
        extra: list[str] = []
        # The reply to the ask-first question is read whatever the mode is now: the question stands in the
        # conversation, and the person may have changed the mode on the Engines page since it was asked. Without a
        # question directly before it, `_answer` finds nothing, so a mode that was never ask-first never gets here.
        answer = self._answer(run.messages, lang)
        if answer is not None:
            what, said = answer
            if what == "wait":
                row = self.state.row(order[0]) if order else None
                label = self.adapters[order[0]].label if order else ""
                for event in _say(notices.waiting(lang, label, row.limited_until if row else None, self.state.now(), zone)):
                    yield event
                yield agui.run_finished(run)
                return
            if what == "switch":
                authorised = True
            elif what == "name":
                chosen = next((k for k in order if said in {k.lower(), self.adapters[k].label.lower()}), None)
                authorised = chosen is not None
            if authorised:
                extra.append(
                    "The person's last message only answered a question about which engine should continue. "
                    "It is not a new request: carry on with their earlier request."
                )
        if chosen is not None:
            order = [chosen, *[k for k in order if k != chosen]]

        offered = {tool["name"] for tool in run.tools}
        floors = {n: t for n, t in self.config.quality_floor.get(member.id, {}).items() if n in offered}

        tried: set[str] = set()
        # D338, fallback only: a light engine (D108) offers only transcript.LIGHT_TOOLS. When the turn offers any other tool, a light engine
        # the walk reaches AFTER a full engine was tried (and did not answer) is skipped: never reordered, never recorded as "stopped". A
        # light engine that stands first in the person's order answers as before, and so do a pin and an engine the person named.
        has_own_tools = choice.pin is None and bool(offered - transcript.LIGHT_TOOLS)
        skipped: list[str] = []
        blocked: list[tuple[str, str, datetime | None]] = []  # engines that could not take the turn: label, kind, until
        produced: list[dict] = []
        progress = notices.NONE
        switches = 0
        stopped: tuple[str, str, datetime | None] | None = None  # the engine we are moving on from
        last_failed: tuple[str, str, datetime | None] | None = None  # the last engine that ran and failed (D119: not blocked[-1])
        blocked_keys: list[str] = []  # D121: the engine of each entry of `blocked`
        waited_for: set[str] = set()  # D121: engines this turn has already waited for
        ran = 0  # attempts made so far in this turn
        last_held: dict | None = None  # D238: the error the last engine ended with, said as it is when that engine was refused and none is left


        while True:
            key = self._pick(order, tried, floors, blocked, blocked_keys)
            if (
                key is not None and has_own_tools and key != chosen and is_light(self.config.engines[key])
                and any(not is_light(self.config.engines[k]) for k in tried)
            ):
                skipped.append(key)
                tried.add(key)
                continue
            if ran == 0 and blocked and len(waited_for) < MAX_HOLD_WAITS and blocked_keys[0] not in waited_for:
                # D121: the engine that should have answered first is held for a short while: wait for it, then look again.
                first_key = blocked_keys[0]
                seconds = (
                    self._short_hold(blocked[0][1], blocked[0][2])
                    if key is None or order.index(first_key) < order.index(key)
                    else None
                )
                if seconds is not None:
                    waited_for.add(first_key)
                    for event in _say(notices.hold_wait(lang, blocked[0][0], seconds)):
                        yield event
                    await self._sleep(seconds + HOLD_WAIT_CUSHION_SECONDS)
                    tried.clear()
                    blocked.clear()
                    blocked_keys.clear()
                    continue
            if key is None:
                reason = last_failed or (blocked[-1] if blocked else None)
                if reason is not None and reason[1] == notices.TOO_LONG:
                    # D121: no engine is left that can hold this conversation: say so, with the likely causes.
                    yield agui.run_error(notices.conversation_too_long(lang, reason[0]), CONTEXT_TOO_SMALL)
                    return
                if reason is not None and reason[1] == REJECTED and last_held is not None:
                    # D238: the last engine refused the request and no other engine is left: its own sentence says why (a model that is
                    # not loaded, a field it does not take), which "every engine is unavailable" would hide.
                    yield last_held
                    return
                if choice.pin is not None and blocked:
                    yield agui.run_error(notices.pinned(lang, *reason, now=self.state.now(), zone=zone), _stop_code([reason]))
                    return
                if reason is not None and reason[1] in MODEL_CHOICE_FAILURES:
                    # D116: the last engine that could answer wrote its tool calls as text: a plain message, not "unavailable".
                    # D331: the same for its own planning as the reply; and in a run with no person in it the line says so.
                    said = (
                        notices.unattended_stop(lang, reason[0], reason[1] == PLAN_LEAK)
                        if self._unattended(run)
                        else notices.plan_leak_stop(lang, reason[0]) if reason[1] == PLAN_LEAK else notices.tools_as_text_stop(lang, reason[0])
                    )
                    for event in _say(said):
                        yield event
                    yield agui.run_finished(run)
                    return
                until = min((b[2] for b in blocked if b[2] is not None), default=None)
                if skipped:
                    # D338: what is left cannot run the member's tools: one plain line, no made-up result, and the turn ends.
                    for event in _say(notices.no_engine_with_tools(lang, reason[0] if reason else None, until, self.state.now(), zone)):
                        yield event
                    yield agui.run_finished(run)
                    return
                key_off = [label for label, kind, _ in blocked if kind == notices.KEY]
                held_off = [(label, kind) for label, kind, _ in blocked if isinstance(kind, notices.Held)]
                paid = self._paid_left_out(member.id)
                yield agui.run_error(
                    notices.all_limited(lang, until, paid, key_off, held_off, self._paid_gaps(paid), self.state.now(), zone),
                    _stop_code(blocked),
                )
                return
            if stopped is None and blocked:
                stopped = blocked[0]  # the first engine of the chain was not available at the start
            pending: list[str] = []
            if stopped is not None:
                if switches >= MAX_SWITCHES:
                    yield agui.run_error(notices.loop_stop(lang, switches), _stop_code(blocked))
                    return
                unattended = stopped[1] in MODEL_CHOICE_FAILURES and self._unattended(run)
                if choice.mode == "ask-first" and not authorised and not unattended:
                    asked = notices.asked(lang, *stopped, self.adapters[key].label, self.state.now(), zone)
                    if is_free_cloud(self.config.engines[key]):
                        asked = f"{asked} {notices.free_cloud(lang)}"
                    for event in _say(asked):
                        yield event
                    yield agui.run_finished(run)
                    return
                if ran > 0:
                    # D238: moving off an engine that was only held at the start of the turn (a limit it already had) ran nothing: it
                    # is not a switch for the loop guard, or a chain whose first engine is limited could try one engine fewer.
                    switches += 1
                pending.append(notices.switched(lang, *stopped, self.adapters[key].label, progress, self.state.now(), zone))
                if is_free_cloud(self.config.engines[key]):
                    pending.append(notices.free_cloud(lang))  # D101: where the work goes is the person's choice, so say it
            ticket = self.state.begin(key)
            if ticket is None:  # the breaker said no between the look and the ask (a half-open probe taken)
                tried.add(key)
                continue
            ran += 1
            engine = self.config.engines[key]
            missing = {n: t for n, t in floors.items() if not tier_at_least(engine.tier, t)}
            tools = [t for t in run.tools if t["name"] not in missing]
            if missing:
                pending.append(notices.without_tools(lang, sorted(missing), min(missing.values())))
            if pending:
                for event in _say(" ".join(pending)):
                    yield event

            attempt_notes = list(extra)
            if progress != notices.NONE:
                attempt_notes.append(
                    "Your earlier answer in this turn was cut off by an engine limit. What is in the conversation "
                    "above is already on the person's screen: continue exactly where it stopped and do not repeat "
                    "it. Never repeat a tool call that already has a result."
                )
            if missing:
                attempt_notes.append(
                    f"These tools are not available on this engine: {', '.join(sorted(missing))}. Do not pretend to "
                    "use them; if the person needs one, say it needs a better engine and why."
                )
            attempt = _Attempt(self.adapters[key], self.state, ticket, member.id)
            sub = dataclasses.replace(run, messages=[*run.messages, *produced], tools=tools)
            stream = run_segment(
                sub, member, notes, attempt, announce=False, extra_notes=tuple(attempt_notes),
                light=is_light(engine), context_tokens=context_limit(engine), history_tokens=engine.history_tokens,
                metered=engine.billing == "metered",  # D454: no paid engine gets the note about skills
                claude_choice=claude_choice_for(member.id, self.config) if self.adapters[key].key == "claude-code" else None,
            )
            held: dict | None = None
            saw_output, finished = False, False
            builder = _Produced()
            guard = (
                _TextGuard(
                    bool(tools), plan_leak.tool_names(tools),
                    plan_leak.instruction_runs([member.system_prompt, *plan_leak.system_texts(run.messages)]),
                )
                if self.adapters[key].kind == COMPATIBLE_KIND
                else None
            )
            pending_event = None
            # D384: after text was said, a model that ignores the note and says it again does not put it on the screen twice.
            repeats = RepeatFilter(candidates_from(produced))
            try:
                limit = first_answer_limit(engine) or first_output_seconds()  # D108: only a local model has its own
                local = is_local_model(engine)
                said_reading = False
                loop = asyncio.get_running_loop()
                while True:
                    if pending_event is None:
                        pending_event = asyncio.ensure_future(_next(stream))
                        waited = 0.0
                    if saw_output:
                        await asyncio.wait({pending_event})
                    else:
                        # The limit counts from the last event the engine gave, as before. A local model that has said
                        # nothing for a while is told it is reading (once), so a long first read is not silence.
                        left = limit - waited
                        if local and not said_reading:
                            left = min(left, max(LOCAL_NOTICE_AFTER_SECONDS - waited, 0.0))
                        began = loop.time()
                        await asyncio.wait({pending_event}, timeout=left)
                        waited += loop.time() - began
                        if not pending_event.done() and local and not said_reading and waited < limit:
                            said_reading = True
                            for event in _say(notices.local_reading(lang, self.adapters[key].label)):
                                yield event
                            continue
                    if not pending_event.done() and not saw_output:
                        # D369: the limit is for a SILENT engine. The segment may hold what the engine says (the iron rule, a guard's
                        # second turn) and thinking never reaches this loop, so while the engine itself gave a line within `limit`
                        # seconds the wait goes on, counted from that line.
                        idle = attempt.idle_seconds()
                        if idle is not None and idle < limit:
                            waited = idle
                            continue
                    if not pending_event.done():
                        # The hint is set BEFORE the segment is stopped, because stopping it settles the ticket.
                        attempt.hint = "first_output"
                        # D366: the summary is read before the stop, while the attempt's parser still shows what it had seen.
                        engine_timing.warn_silent(
                            engine=self.adapters[key].label, member=member.id, thread=run.thread_id, run=run.run_id, waited=waited,
                            summary=attempt.timing_summary(),
                        )
                        pending_event.cancel()
                        with contextlib.suppress(asyncio.CancelledError, Exception):
                            await pending_event
                        held = {"type": "RUN_ERROR", "message": ""}
                        break
                    event = pending_event.result()
                    pending_event = None
                    if event is _END:
                        break
                    kind = event["type"]
                    if kind == "RUN_ERROR":
                        held = event
                        if event.get("code") == CONTEXT_TOO_SMALL:
                            attempt.too_long = True
                        if TOOK_TOO_LONG in str(event.get("message") or ""):
                            attempt.hint = "whole_turn"
                        break
                    if kind == "RUN_FINISHED" and guard is not None and guard.tools_as_text:
                        # D116: the turn ended with a tool call written as text. It is not the answer and is never run: this
                        # engine failed the turn for that reason, and the turn moves on.
                        attempt.tools_as_text = True
                        held = {"type": "RUN_ERROR", "message": ""}
                        break
                    if kind == "RUN_FINISHED" and guard is not None and guard.plan_leaked:
                        # D331: the reply was the model's own planning about tools and instructions. Like a text-written call it is not
                        # the answer: it is never shown, and this engine failed the turn for that reason.
                        attempt.plan_leak = True
                        held = {"type": "RUN_ERROR", "message": ""}
                        break
                    if kind == "RUN_FINISHED" and guard is not None and guard.text_call_after_tools:
                        for out in _say(notices.tools_as_text_after_tools(lang, self.adapters[key].label)):
                            builder.see(out)
                            yield out
                    if kind == "RUN_FINISHED":
                        finished = True
                    saw_output = saw_output or kind.startswith(("TEXT_MESSAGE_CONTENT", "TOOL_CALL"))
                    for seen in (guard.feed(event) if guard is not None else [event]):
                        for out in repeats.feed(seen):
                            builder.see(out)
                            yield out
                    if finished:
                        break
                for out in repeats.flush():  # D384: text still held back while it could be a repeat is said now
                    builder.see(out)
                    yield out
            finally:
                if pending_event is not None and not pending_event.done():
                    # The client went away while a notice was being yielded: the read of the stream must not outlive it.
                    pending_event.cancel()
                    with contextlib.suppress(asyncio.CancelledError, Exception):
                        await pending_event
                await stream.aclose()
                attempt.settle()
            if finished:
                return
            produced.extend(builder.messages())
            progress = max(progress, builder.progress, key=_RANK.get)
            failure = attempt.failure
            tried.add(key)
            if attempt.tools_as_text or attempt.plan_leak:
                self.state.note(key, TOOLS_AS_TEXT_NOTE)  # the Engines page can say so
            if held is None:  # the segment ended with no terminal event: leave it to the app's own guard
                return
            moves_on = failure is not None and (
                failure.kind in SWITCHABLE or (failure.kind in SWITCHABLE_FOR_A_GATEWAY and self.adapters[key].kind == COMPATIBLE_KIND)
            )
            if attempt.hint == "whole_turn" or not moves_on:
                yield held
                return
            last_held = held
            row = self.state.row(key)
            until = (row.limited_until if row else None) or failure.retry_at
            shown_kind = self._notice_kind(key, failure.kind)
            if failure.upstream and is_openrouter(self.config.engines[key].base_url):
                # D121: the provider behind the router limited this model: it is unavailable, not slow. Switch (no wait), say why,
                # and keep the reason where the Engines page can show it.
                model = self.config.engines[key].model or key
                shown_kind = notices.Upstream(model)
                self.state.note(key, notices.upstream_note(model))
            seconds = self._short_hold(shown_kind, until) if len(waited_for) < MAX_HOLD_WAITS and key not in waited_for else None
            if seconds is not None:
                # D121: a short hold: say so, wait, and try the same engine once more. Nothing is recorded as stopped.
                waited_for.add(key)
                tried.discard(key)
                for event in _say(notices.hold_wait(lang, self.adapters[key].label, seconds)):
                    yield event
                await self._sleep(seconds + HOLD_WAIT_CUSHION_SECONDS)
                continue
            stopped = (self.adapters[key].label, shown_kind, until)
            blocked.append(stopped)
            blocked_keys.append(key)
            last_failed = stopped

    def _pick(self, order: list[str], tried: set[str], floors: dict[str, str],
              blocked: list[tuple[str, str, datetime | None]], blocked_keys: list[str] | None = None) -> str | None:
        """The next engine that is available now, preferring ones that meet the quality floor. Looks without
        asking the breaker for a ticket; engines it finds unavailable are noted in `blocked` (once each)."""
        # First look at every engine without recording anything, then record the engines up to the one chosen (and any cap-held one):
        # a limited engine that stands AFTER the chosen one is not "stopped" (it would not have answered first), and
        # it is noted when the walk reaches it (D119).
        looked: list[tuple[str, tuple[str, object, datetime | None] | None]] = []
        for key in order:
            if key in tried:
                continue
            plan = plan_cap.hold_of(key, self.state.now())  # D403: the person's cap on the plan's weekly use (default: none)
            if plan is not None:
                looked.append((key, (self.adapters[key].label, notices.Held(notices.PLAN, plan.cap_text, plan.until), plan.until)))
                continue
            hold = self.state.hold_of(key)  # what the engine has cost: a limit the person set, or a ledger that cannot tell
            if hold is not None:
                # "Back at 00:00 UTC" is only true of a day's limit: a month's is weeks away, and the notices write a time, not a date.
                looked.append((key, (self.adapters[key].label, notices.Held(hold.kind, hold.cap_text), hold.until if hold.kind == DAILY else None)))
                continue
            row = self.state.row(key)
            if row is not None and not row.available:
                kind = AUTH if row.state == SIGNED_OUT else (row.last_failure_kind or USAGE_LIMIT)
                shown = self._notice_kind(key, kind)
                if notices.is_upstream_note(row.note) and kind == RATE_LIMIT:
                    shown = notices.Upstream(self.config.engines[key].model or key)  # D121: told again while it stays held
                looked.append((key, (self.adapters[key].label, shown, row.limited_until)))
                continue
            looked.append((key, None))
        available = [key for key, why in looked if why is None]
        chosen: str | None = None
        if available:
            chosen = available[0]
            if floors:
                for key in available:
                    if all(tier_at_least(self.config.engines[key].tier, t) for t in floors.values()):
                        chosen = key
                        break
        recording = True  # up to the chosen engine; every engine when none is available
        for key, why in looked:
            # A cap the person set (Held) is told wherever the engine stands: the notices that say who was skipped for the
            # cap are pinned by the ledger tests, and that is a decision of the maintainer's, not part of D119.
            if why is not None and (recording or isinstance(why[1], notices.Held)):
                tried.add(key)
                blocked.append(why)
                if blocked_keys is not None:
                    blocked_keys.append(key)
            if key == chosen:
                recording = False
        return chosen


def _stop_code(blocked: list[tuple[str, object, datetime | None]]) -> str | None:
    """D457. The code of a turn the router ends because no engine can take it, from why each one could not. None, so that the
    app offers nothing, when a sign-in or a key is in the way; `ENGINE_LIMITED` when an account's limit stopped it (the
    person's cap on the plan's weekly use included); `ENGINE_UNAVAILABLE` for a failure that usually passes. A spending cap
    on its own, a used-up balance and everything else give None."""
    kinds = [kind for _, kind, _ in blocked]
    if AUTH in kinds or notices.KEY in kinds:
        return None
    if any(
        isinstance(kind, notices.Upstream)
        or (isinstance(kind, notices.Held) and kind.which == notices.PLAN)
        or kind in (RATE_LIMIT, USAGE_LIMIT)
        for kind in kinds
    ):
        return ENGINE_LIMITED
    return ENGINE_UNAVAILABLE if TRANSIENT in kinds else None


class _Produced:
    """What one attempt said and did, as the messages the next engine's transcript needs."""

    def __init__(self):
        self._messages: list[dict] = []
        self.progress = notices.NONE

    def _assistant(self) -> dict:
        if not self._messages or self._messages[-1]["role"] != "assistant":
            self._messages.append({"id": agui.new_id("msg-"), "role": "assistant", "content": ""})
        return self._messages[-1]

    def see(self, event: dict) -> None:
        kind = event["type"]
        if kind == "TEXT_MESSAGE_START":
            self._messages.append({"id": event.get("messageId") or agui.new_id("msg-"), "role": "assistant", "content": ""})
        elif kind == "TEXT_MESSAGE_CONTENT":
            self._assistant()["content"] += event.get("delta") or ""
            self.progress = max(self.progress, notices.TEXT, key=_RANK.get)
        elif kind == "TOOL_CALL_START":
            message = self._assistant()
            message.setdefault("toolCalls", []).append(
                {"id": event["toolCallId"], "type": "function", "function": {"name": event["toolCallName"], "arguments": ""}}
            )
        elif kind == "TOOL_CALL_ARGS":
            for message in self._messages:
                for call in message.get("toolCalls", []):
                    if call["id"] == event["toolCallId"]:
                        call["function"]["arguments"] += event.get("delta") or ""
        elif kind == "TOOL_CALL_RESULT":
            self._messages.append(
                {"id": event.get("messageId") or agui.new_id("tool-"), "role": "tool",
                 "toolCallId": event["toolCallId"], "content": event.get("content") or ""}
            )
            self.progress = notices.TOOL

    def messages(self) -> list[dict]:
        done = []
        for message in self._messages:
            if message["role"] == "assistant":
                for call in message.get("toolCalls", []):
                    call["function"]["arguments"] = call["function"]["arguments"] or "{}"
                if not message["content"] and not message.get("toolCalls"):
                    continue
            done.append(message)
        return done


def router_from_environment(state: EngineState, adapters: Mapping[str, EngineAdapter]) -> Router | None:
    """The router for the engines file in use, or None when it cannot be read (the member path then runs as it
    always has; a bad file already stops the service in server_calls)."""
    from .engines import load_engines

    try:
        config = load_engines()
        engines = dict(adapters)
        # An `anthropic-compatible` entry of the file that is switched on and allowed to run (docs/ENGINES_PLAN.md
        # slice 5). A default install has none, so it gets exactly the adapters it was given.
        for key, adapter in adapters_from_config(config).items():
            if key in engines:
                log.warning("engine %s is defined twice: the engine the service already runs keeps the name", key)
                continue
            engines[key] = adapter
        return Router(state, engines, config)
    except Exception:  # noqa: BLE001
        log.warning("engine router not started: members run on Claude Code alone", exc_info=True)
        return None


__all__ = ["HOLD_WAIT_MAX_SECONDS", "MAX_SWITCHES", "PROBE_EVERY_SECONDS", "Router", "router_from_environment"]
