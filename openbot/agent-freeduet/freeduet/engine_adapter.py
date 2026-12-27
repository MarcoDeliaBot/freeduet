"""The engine seam (docs/ENGINES_PLAN.md slice 1, docs/ARCHITECTURE.md 3.1).

An engine is whatever turns one rendered conversation into a stream of normalized items and an
outcome. segment.py owns everything that is not the engine: the transcript, the tool bridge, the
state machine that decides when a segment ends, the report guard. An engine owns its process, its
stream, its failures and the environment it is started with.

The contract is `run_turn`, `child_env` and `probe` (slice 2). The plan's `limit` ("usage limit, rate limit
or credits exhausted, with reset time when the engine reports one", ARCHITECTURE 3.1) is not a member of
the adapter: a limit is a fact about one turn, so an engine states it through `Diagnostics.health`, as a
`Failure` of failure_classifier (its kind and the moment it said it would be back).
"""

from abc import ABC, abstractmethod
from collections.abc import Callable
from decimal import Decimal
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, Protocol

from .failure_classifier import Failure

# What a probe says when it could not finish. Fixed phrases, never what the engine printed: an engine's
# own words can hold an account (an email, an organisation), and a probe never carries those.
NOT_INSTALLED = "not installed"
TIMED_OUT = "timed out"
UNREADABLE = "unreadable answer"
COULD_NOT_RUN = "could not run"
# A key-free local endpoint (`no_key: true`) that did not answer its one request on this machine.
NOT_ANSWERING = "not answering"


@dataclass(frozen=True)
class Gate:
    """Where the engine's tool source reaches the tool bridge (the approval gate stays OpenBot's)."""

    port: int
    secret: str = field(repr=False)


@dataclass(frozen=True)
class Usage:
    """What an engine itself reported about one turn's use, for the spend ledger (ledger.py): numbers only.

    A field the engine did not report is None, never 0 and never a guess. `cost` is money, in `currency`, and it
    is set ONLY when the engine states a cost it charged or was charged; a price worked out here from tokens, or a
    figure the engine's own client estimates, is not one (docs/ENGINES_PLAN.md section 7: an unknown price is "not
    measured", never zero). `input_tokens` counts every token the model was given, cached ones included."""

    input_tokens: int | None = None
    output_tokens: int | None = None
    cost: float | Decimal | None = None  # D287: an exact decimal when it is worked out from the provider's usage and a price
    currency: str | None = None
    #: The cached part of `input_tokens`, when the engine said (the token counter shows them; the ledger ignores them).
    cache_read_tokens: int | None = None
    cache_write_tokens: int | None = None
    #: D287: the in-flight entry (spend_guard.py) this turn's cost replaces once the ledger has written it down; never compared or shown.
    settles: Any = field(default=None, compare=False, repr=False)


@dataclass
class Health:
    """How the engine says one turn went, for the engine breaker (engine_state.py). The engine fills it in as
    it reads its own output; it is read once, when the segment is over. Nothing here is text the engine sent.

    `failure` is what the engine reported when the turn did not go through: its kind and the reset time it
    stated. `answered` is that the engine produced something (text or a tool call), which is the plan's "the
    engine accepted the turn". A failure outweighs an answer: a limit that arrives after the first words is
    still a limit. Neither set means the engine said nothing about its health (it could not start, or the
    segment stopped it before it spoke).

    `usage` is what the engine reported about the turn's use (tokens, and a cost only when it states one). Only an
    engine whose turns cost money is recorded from it (the ledger); None is "reported nothing".
    """

    answered: bool = False
    failure: Failure | None = None
    usage: Usage | None = None


@dataclass(frozen=True)
class ProbeResult:
    """What a probe found. None is "could not tell", never "no": a probe that timed out says nothing about
    the sign-in. Never an account: whether the engine is signed in, not which account it is.

    `problem` is one of NOT_INSTALLED, TIMED_OUT, UNREADABLE, COULD_NOT_RUN, NOT_ANSWERING when the probe could not finish.
    """

    installed: bool | None = None
    version: str | None = None
    signed_in: bool | None = None
    problem: str | None = None


@dataclass
class Diagnostics:
    """What the engine's log lines say about the run, filled in by the segment."""

    thread_id: str
    run_id: str
    handoff: Callable[[], bool]  # asked only when a log line needs it
    offered: frozenset[str]
    handed_over: list[str] = field(default_factory=list)  # refused calls the segment handed to OpenBot
    # What the engine wants logged once the whole segment is over (not while its turn is still going).
    at_close: list[Callable[[], None]] = field(default_factory=list)
    # How the engine says the turn went. Read after the segment, by the wrapper that records it.
    health: Health = field(default_factory=Health)
    # D366. The member this attempt runs for (set by the router; None when the turn is not routed), and, once the engine has
    # started, a function that says how the attempt looks so far (seconds, counts, labels: numbers only) for the log line
    # the router writes when it stops waiting.
    member: str | None = None
    timing: Callable[[], dict | None] | None = None
    # D369. Once the engine has started, a function that says how many seconds ago the engine last produced a line (or, before
    # its first line, started); None for an engine that cannot say. The router reads it to tell a silent engine from a thinking one.
    idle: Callable[[], float | None] | None = None


@dataclass(frozen=True)
class TurnContext:
    system: str  # the member's system text
    prompt: str  # the transcript, for stdin
    directory: Path  # the segment's private folder
    work: Path  # an empty working folder inside it
    diagnostics: Diagnostics
    # D72. The pictures of the person's latest message and the prompt that notes them as shown. Only an engine that
    # can pass a picture on reads them (Claude Code); every other engine reads `prompt`, which notes them as unseen.
    pictures: tuple = field(default=(), repr=False)
    picture_prompt: str | None = field(default=None, repr=False)
    # D108. The light turn of a local model: `system` is the whole system prompt (the CLI's own default is replaced, not added to).
    light: bool = False
    # D139. The person's choice of Claude model and effort for this member (claude_choice.ClaudeChoice), read by Claude Code only.
    claude_choice: object = None


@dataclass(frozen=True)
class Finished:
    """The engine's final result was read. `failure` is asked when the segment acts on it."""

    text: str | None
    failure: Callable[[], dict | None]
    # D207. The model reached its output limit: the answer ends where the limit cut it (stream_json.StreamParser.cut_off).
    cut: bool = False


@dataclass(frozen=True)
class Outcome:
    """How the turn ended when no result line did: the RUN_ERROR to send, or None when the engine
    could not even start and says so in `error`."""

    error: dict | None = None


class Sink(Protocol):
    """Where an engine puts what it reads, in order: the parser items of stream_json.py (MessageStart,
    TextDelta, ToolUse, Refused), then Finished, then `end()` once its output is over."""

    async def put(self, item) -> None: ...

    async def end(self) -> None: ...

    def started(self) -> None: ...  # the engine is running; called once, before any put


class EngineAdapter(ABC):
    key: str
    label: str
    kind: str  # cli, app-server, acp, api
    capabilities: frozenset[str]

    @abstractmethod
    def masked(self) -> bool:
        """D440. Whether this engine's requests are masked somewhere after the transcript is written, other than on Claude Code's
        own side (cli_masking.for_claude_code): the segment then masks the text before it is cleaned. No default: an engine, or a
        wrapper around one, that does not answer cannot be built, so none can answer no by forgetting."""

    @abstractmethod
    def child_env(self, source: dict[str, str] | None = None) -> dict[str, str]:
        """The environment the engine's process is started with, built from `source` (the service's
        own environment by default) and the engine's own entry, never copied wholesale."""

    @abstractmethod
    async def probe(self) -> ProbeResult:
        """Whether the engine is installed, which version, and whether it is signed in: bounded to a few
        seconds, never a model call (it must not spend the person's subscription), never an account in
        the answer or in a log, and started like any turn (the engine's own environment, no secret of this
        service, a folder of its own, stopped at the deadline). Never raises."""

    def timing_summary(self, diagnostics: "Diagnostics") -> dict | None:
        """D366. How this attempt looks so far (seconds from its start to each first event, counts by label), for the line the
        router logs when it stops waiting for a first output. Numbers and fixed labels only. None when the engine keeps none."""
        return diagnostics.timing() if diagnostics.timing is not None else None

    def idle_seconds(self, diagnostics: "Diagnostics") -> float | None:
        """D369. Seconds since this attempt's engine last gave a line (its start, before the first line); None when the engine
        keeps no such clock or has not started. A line the segment holds back still counts: the engine is not silent."""
        return diagnostics.idle() if diagnostics.idle is not None else None

    @abstractmethod
    async def run_turn(self, ctx: TurnContext, sink: Sink, gate: Gate) -> Outcome:
        """Run one segment's turn. Stops the engine's process and tasks before it returns or when it
        is cancelled. Says how it went in `ctx.diagnostics.health`."""
