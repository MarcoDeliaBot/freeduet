"""The OpenBot server's own model calls, answered on the person's engines (docs/SERVER_MODEL_CALLS.md).

D10 (docs/M1_PLAN.md): the server runs with ``BOT_PROVIDER=anthropic``,
``ANTHROPIC_BASE_URL=http://localhost:4230`` and, in its own process, ``ANTHROPIC_API_KEY=$FREEDUET_LEARNING_KEY`` (D442). This
router answers ``POST /v1/messages`` in Anthropic's Messages format, non-streaming and text only, and
routes every request by its purpose:

- **auto-review** (``approvals/policy.ts``) decides when the person is asked, so it runs only on a
  tier A engine, logins first (Claude Code in M1), never on an assistant;
- **titles, routing, tool selection, triage and voice summaries** (the light calls) run on the person's
  subscription first (D385: Claude Code, model ``haiku``, effort ``low``, at most 8 s), then the free assistants,
  then the person's local models (D238), then a paid light assistant last (D287);
- **skill-check** (D449, ``server/src/freeduet/learned-skills/``), the second model that checks a learned skill's draft
  against its notes, runs only on the person's Claude plan and on a model served on this computer with no key
  (:func:`skill_check_allowed`): never a paid engine, never an entry FreeDuet knows to be a cloud service. A program on
  this computer that passes requests on without saying so cannot be told apart. When none answers, the request fails and
  the draft stays not checked;
- anything not recognised is treated as auto-review, the strictest route.

The purpose is read from the fixed text each server caller puts at the very start of its prompt,
never from the untrusted content that follows it (an email body, a conversation excerpt, a request).
An auto-review marker found anywhere makes the request auto-review: ambiguity only ever escalates.

Metered engines are never run here: caps are enforced from M3, and no M1 code can spend money.

The runtime mounts :data:`router` and wires Claude Code in with :func:`configure`.
"""

from __future__ import annotations

import asyncio
import dataclasses
import enum
import hmac
import inspect
import logging
import math
import os
import re
import time
import uuid
from dataclasses import dataclass, field
from typing import Any, Awaitable, Callable, Mapping, Protocol

from fastapi import APIRouter, Depends, Request
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

from . import engines as engines_mod
from . import spend_guard
from . import masking
from . import mistakes
from .assistants import AssistantClient, AssistantError
from .engine_prices import UsageMeter, paid_usage
from .outside_text import clean, prepare
from .engines import Engine, EnginesConfig, EnginesFileError

log = logging.getLogger("freeduet.server_calls")

router = APIRouter()


# ── Purposes and their markers ───────────────────────────────────────────────────────────────────


class Purpose(enum.StrEnum):
    TITLE = "title"
    ROUTING = "routing"
    TOOL_SELECTION = "tool-selection"
    AUTO_REVIEW = "auto-review"
    TRIAGE = "triage"
    VOICE_SUMMARY = "voice-summary"
    SKILL_CHECK = "skill-check"
    UNKNOWN = "unknown"


#: Purposes that may only run on a tier A engine, never on an assistant.
STRICT_PURPOSES = frozenset({Purpose.AUTO_REVIEW, Purpose.UNKNOWN})

#: D449: what opens the system text of the skill check, and only of it (``learned-skills/check.ts``).
SKILL_CHECK_LEAD = "You check the draft of a skill against the notes it was made from."
#: D449: the longest one engine may take to check a draft: it reads several notes and a draft, so the light calls' 8 s is
#: too short. The server waits longer than this (``learned-skills/check.ts``).
SKILL_CHECK_TIMEOUT_S = 120.0
#: D449: the longest all engines together may take. The server gives up after 290 s: nothing goes on behind it.
SKILL_CHECK_TOTAL_S = 270.0
#: With less than this left, the next engine is not asked: no model answers in it.
SKILL_CHECK_LEAST_S = 5.0
#: D449: an Ollama model whose tag says "cloud" is answered by a cloud service through the local server.
_CLOUD_TAG = re.compile(r"(?:^|[:-])cloud$", re.IGNORECASE)


@dataclass(frozen=True)
class Marker:
    """Fixed text a server caller writes. ``lead`` must open ``field``; ``also`` must appear in it."""

    purpose: Purpose
    field: str  # "system" or "user"
    lead: str
    source: str
    also: tuple[str, ...] = ()


MARKERS: tuple[Marker, ...] = (
    Marker(
        Purpose.SKILL_CHECK,
        "system",
        SKILL_CHECK_LEAD,
        "openbot/server/src/freeduet/learned-skills/check.ts",
    ),
    Marker(
        Purpose.TITLE,
        "system",
        "You name conversations, like a title in a sidebar.",
        "openbot/server/src/channels/titler.ts",
    ),
    Marker(
        Purpose.VOICE_SUMMARY,
        "system",
        "Summarize this voice conversation in one or two concise sentences for its chat history.",
        "openbot/server/src/voice/summary.ts",
    ),
    Marker(
        Purpose.ROUTING,
        "user",
        "You route a person's message to the one coworker best suited to it.",
        "openbot/server/src/routing/classify.ts",
    ),
    Marker(
        Purpose.TOOL_SELECTION,
        "user",
        "You choose which capabilities to load for the message below. You are not answering it.",
        "openbot/server/src/plugins/selection.ts",
    ),
    Marker(
        Purpose.TRIAGE,
        "user",
        "You sort incoming email for ",
        "openbot/server/src/openduet/triage.ts",
        also=("Decide one thing: does this message need them, or can it wait?",),
    ),
    Marker(
        Purpose.AUTO_REVIEW,
        "user",
        "You review one action an AI assistant is about to take on a person's behalf, before it runs.",
        "openbot/server/src/approvals/policy.ts",
    ),
)

#: Any of these, anywhere in the request, makes it auto-review.
AUTO_REVIEW_ANYWHERE: tuple[str, ...] = (
    "You review one action an AI assistant is about to take on a person's behalf, before it runs.",
    '"verdict": "proceed" | "needs_approval" | "hand_off"',
)


def _norm(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def classify(system: str, messages: tuple[tuple[str, str], ...]) -> Purpose:
    """Which server caller sent this request. Anything ambiguous or unrecognised is UNKNOWN."""
    texts = [_norm(clean(system)), *(_norm(clean(text)) for _, text in messages)]
    # D449: before the auto-review rule. The system text is the server's own, and the user text holds notes a model wrote:
    # a note that quotes the reviewer's words must not move this call to the reviewer's engines, which may be paid ones.
    # No auto-review request has a system text.
    if texts[0].startswith(_norm(SKILL_CHECK_LEAD)):
        return Purpose.SKILL_CHECK
    review_markers = [_norm(marker) for marker in AUTO_REVIEW_ANYWHERE]
    if any(marker in text for text in texts for marker in review_markers):
        return Purpose.AUTO_REVIEW
    # Every server caller sends exactly one user message.
    if len(messages) != 1 or messages[0][0] != "user":
        return Purpose.UNKNOWN
    system_text, user_text = texts[0], texts[1]
    found: set[Purpose] = set()
    for marker in MARKERS:
        if marker.field == "system":
            subject = system_text
        elif not system_text:
            subject = user_text
        else:
            # The completer-based callers never send a system prompt.
            continue
        if subject.startswith(_norm(marker.lead)) and all(
            _norm(extra) in subject for extra in marker.also
        ):
            found.add(marker.purpose)
    return found.pop() if len(found) == 1 else Purpose.UNKNOWN


# ── Requests ─────────────────────────────────────────────────────────────────────────────────────


class BadRequest(ValueError):
    """The request is not a text-only, non-streaming Messages request."""


@dataclass(frozen=True)
class TextRequest:
    model: str
    system: str
    messages: tuple[tuple[str, str], ...]
    max_tokens: int | None = None
    #: D449: the server's own longer time limit for one engine; None is each caller's usual one. Never read from the body.
    timeout_s: float | None = None


def _text_of(content: Any, where: str) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for block in content:
            if not isinstance(block, Mapping) or block.get("type") != "text":
                kind = block.get("type") if isinstance(block, Mapping) else type(block).__name__
                raise BadRequest(f"{where}: only text blocks are supported here, not {kind!r}")
            text = block.get("text")
            if not isinstance(text, str):
                raise BadRequest(f"{where}: a text block needs `text`")
            parts.append(text)
        return "\n".join(parts)
    raise BadRequest(f"{where} must be a string or a list of text blocks")


def parse_request(body: Any) -> TextRequest:
    if not isinstance(body, Mapping):
        raise BadRequest("The body must be a JSON object.")
    if body.get("stream"):
        raise BadRequest("Streaming is not supported here; send `stream: false`.")
    if body.get("tools") or body.get("tool_choice"):
        raise BadRequest("Tools are not supported here: this endpoint answers text only.")
    model = body.get("model")
    if not isinstance(model, str) or not model.strip():
        raise BadRequest("`model` is required.")
    system_raw = body.get("system")
    system = "" if system_raw is None else _text_of(system_raw, "`system`")
    raw_messages = body.get("messages")
    if not isinstance(raw_messages, list) or not raw_messages:
        raise BadRequest("`messages` must be a non-empty list.")
    messages: list[tuple[str, str]] = []
    for index, message in enumerate(raw_messages):
        where = f"`messages[{index}]`"
        if not isinstance(message, Mapping) or message.get("role") not in ("user", "assistant"):
            raise BadRequest(f"{where} needs a role of user or assistant.")
        messages.append((message["role"], _text_of(message.get("content"), f"{where}.content")))
    max_tokens = body.get("max_tokens")
    if max_tokens is not None and (
        isinstance(max_tokens, bool) or not isinstance(max_tokens, int) or max_tokens < 1
    ):
        raise BadRequest("`max_tokens` must be a whole number of 1 or more.")
    return TextRequest(
        model=model.strip(), system=system, messages=tuple(messages), max_tokens=max_tokens
    )


def render_prompt(messages: tuple[tuple[str, str], ...]) -> str:
    """The conversation as one prompt for a CLI. A single user message is passed as it is."""
    if len(messages) == 1 and messages[0][0] == "user":
        return messages[0][1]
    labels = {"user": "User", "assistant": "Assistant"}
    return "\n\n".join(f"{labels[role]}:\n{text}" for role, text in messages)


def estimate_tokens(text: str) -> int:
    return math.ceil(len(text) / 4)


# ── Runtime wiring ───────────────────────────────────────────────────────────────────────────────


class EngineUnavailable(RuntimeError):
    """An engine refused before answering. Its message is safe to show and to log."""


class RunClaudeText(Protocol):
    """Runs Claude Code once, text only, no tools, and returns its answer. Sync or async.

    Provided by the member runtime (``claude_cli.py``). ``system`` may be empty; ``model`` is None for
    the CLI's own default. Raise :class:`EngineUnavailable` with a plain reason (not signed in, a
    usage limit) when it cannot answer.
    """

    def __call__(self, system: str, prompt: str, model: str | None) -> str | Awaitable[str]: ...


def claude_not_wired(system: str, prompt: str, model: str | None) -> str:
    raise EngineUnavailable("Claude Code is not connected to this service yet")


@dataclass
class AuxRuntime:
    run_claude_text: RunClaudeText = claude_not_wired
    engines: EnginesConfig | None = None
    assistant: AssistantClient = field(default_factory=AssistantClient)
    #: Resolves an engine's ``credential_secret_ref``. None in M1: keyed engines are skipped.
    resolve_secret: Callable[[str], str | None] | None = None
    #: None reads ``FREEDUET_LEARNING_KEY`` at request time.
    local_key: str | None = None
    #: D238: what the engine breaker says of an engine now: a short sentence when it holds it (a usage limit that has not ended, a sign-in
    #: that is gone), else None. The service wires it to its engine state; without it every engine is tried, as before.
    engine_hold: Callable[[str], str | None] | None = None
    #: D287: a paid light assistant is called only with both of these (the spend ledger's verdict, and where its cost is written down).
    #: `paid_hold` answers a sentence when the person's limits hold the engine now, else None; `paid_record` takes the call's usage.
    paid_hold: Callable[[str], str | None] | None = None
    paid_record: Callable[[str, Any], None] | None = None
    #: D372: the clock for the helper hold below (seconds, monotonic). Tests pass their own.
    clock: Callable[[], float] = time.monotonic
    #: D372: a free helper that just failed to answer -> (time it is tried again, why). In memory, per process; emptied by `reload_engines`.
    helper_holds: dict[str, tuple[float, str]] = field(default_factory=dict)

    def engines_config(self) -> EnginesConfig:
        if self.engines is None:
            self.engines = engines_mod.load_engines()
        return self.engines

    def expected_key(self) -> str:
        if self.local_key is not None:
            return self.local_key
        # D442: not FREEDUET_LOCAL_KEY, which .env repeats as ANTHROPIC_API_KEY and compose hands to other agent containers.
        return (os.environ.get("FREEDUET_LEARNING_KEY") or "").strip()


_runtime: AuxRuntime | None = None


def configure(
    *,
    run_claude_text: RunClaudeText | None = None,
    engines: EnginesConfig | None = None,
    assistant: AssistantClient | None = None,
    resolve_secret: Callable[[str], str | None] | None = None,
    local_key: str | None = None,
) -> AuxRuntime:
    """Wire the router at start-up. Loads engines.yaml now, so a bad file stops the service early."""
    global _runtime
    _runtime = AuxRuntime(
        run_claude_text=run_claude_text or claude_not_wired,
        engines=engines if engines is not None else engines_mod.load_engines(),
        assistant=assistant or AssistantClient(),
        resolve_secret=resolve_secret,
        local_key=local_key,
    )
    return _runtime


def reload_engines() -> None:
    """Read engines.yaml again at the next request (the Engines page changed it, D109)."""
    if _runtime is not None:
        _runtime.engines = None
        _runtime.helper_holds.clear()  # D372: the settings changed, so a helper may be fixed


def get_runtime() -> AuxRuntime:
    """FastAPI dependency. Tests may override it with ``app.dependency_overrides``."""
    global _runtime
    if _runtime is None:
        _runtime = AuxRuntime()
    return _runtime


# ── Routing ──────────────────────────────────────────────────────────────────────────────────────


def skill_check_allowed(engine: Engine) -> bool:
    """D449: the engines that may read a draft skill and its notes: the person's own sign-in (Claude Code, the one login
    this module can call) and a model on this computer that takes no key. Everything else is out, whatever the chain
    says. An entry with a key is out even on this computer or the home network: it can be a gateway to a paid service
    that nothing in the file marks. (So a model server on another computer of the home network is not used: the engines
    file accepts it only with https and a key.) :meth:`AssistantClient.served_elsewhere` is asked too, before the text is
    sent."""
    if engine.billing == "subscription":
        return _is_claude_code(engine)
    return (
        engines_mod.is_local_model(engine)
        and engine.no_key
        and not engine.credential_secret_ref
        and not _CLOUD_TAG.search(engine.model or "")
    )


def plan(purpose: Purpose, config: EnginesConfig) -> list[Engine]:
    """The engines to try for a purpose, in order."""
    if purpose is Purpose.SKILL_CHECK:
        if mistakes.mode() == "off":  # D454: the person's learning switch: no check, however it was asked for
            return []
        allowed = [
            engine
            for engine in engines_mod.ordered_chain(engines_mod.DEFAULT_CHAIN, config)
            if skill_check_allowed(engine)
        ]
        return sorted(allowed, key=lambda engine: engine.billing != "subscription")  # the sign-in first
    if purpose in STRICT_PURPOSES:
        # Tier A, logins first, and never an engine that serves as an assistant.
        return [
            engine
            for engine in engines_mod.ordered_chain(
                engines_mod.DEFAULT_CHAIN, config, min_tier="A"
            )
            if engine.id not in config.assistants.chain
        ]
    logins = [
        engine
        for engine in engines_mod.ordered_chain(engines_mod.DEFAULT_CHAIN, config)
        if engine.billing == "subscription"
    ]
    assistants = engines_mod.assistant_chain(config)
    free = [engine for engine in assistants if engine.billing == "free"]
    paid = [engine for engine in assistants if engine.billing == "metered"]  # D287: the person's own credits, always LAST
    planned = [*logins, *(engine for engine in free if engine not in logins)]  # D385: the logins first
    # D238: last, the person's own local models of the default chain (on this machine, free): when the free assistants and the
    # logins are all out (Claude at its weekly limit, a free router answering 503), a title, a route or a tool choice still gets an answer,
    # and nothing leaves the computer. Never a cloud engine, never a metered one.
    local = [
        engine
        for engine in engines_mod.ordered_chain(engines_mod.DEFAULT_CHAIN, config)
        if engines_mod.is_local_model(engine) and engine not in planned
    ]
    return [*planned, *local, *paid]


def _is_claude_code(engine: Engine) -> bool:
    command = (engine.command or "").strip()
    return engine.kind == "cli" and os.path.basename(command) == "claude"


#: D385: a light call on Claude Code runs on the light, fast setting of the plan (words of claude_choice.MODELS and EFFORTS), unless the
#: engines file names a model for the engine.
LIGHT_CLAUDE_MODEL = "haiku"
LIGHT_CLAUDE_EFFORT = "low"
#: D385: the longest a light call waits for Claude Code before the next engine of the plan is tried: the same 8 s a free helper gets
#: (assistants.DEFAULT_TIMEOUT_S). The CLI's own bound is 9 s (claude_cli.TEXT_TIMEOUT_SECONDS), and the server gives up after 10 s.
LIGHT_CLAUDE_TIMEOUT_S = 8.0


def _claude_model(engine: Engine, request: TextRequest, light: bool = False) -> str | None:
    if engine.model:
        return engine.model
    if light:
        return LIGHT_CLAUDE_MODEL
    # The server's own model name, only when it is a Claude model the CLI can take.
    return request.model if request.model.startswith("claude-") else None


def _takes(run: Any, name: str) -> bool:
    try:
        params = inspect.signature(run).parameters
    except (TypeError, ValueError):
        return False
    return name in params or any(p.kind is inspect.Parameter.VAR_KEYWORD for p in params.values())


async def _call_claude(
    run: RunClaudeText,
    system: str,
    prompt: str,
    model: str | None,
    effort: str | None = None,
    timeout: float | None = None,
) -> str:
    extra: dict[str, Any] = {"effort": effort} if effort and _takes(run, "effort") else {}
    if timeout is not None and _takes(run, "timeout"):
        extra["timeout"] = timeout
    is_async = inspect.iscoroutinefunction(run) or inspect.iscoroutinefunction(
        getattr(run, "__call__", None)
    )
    if is_async:
        result: Any = await run(system, prompt, model, **extra)
    else:
        result = await run_in_threadpool(lambda: run(system, prompt, model, **extra))
        if inspect.isawaitable(result):
            result = await result
    if not isinstance(result, str):
        raise EngineUnavailable("Claude Code returned no text")
    return result


async def _run_engine(runtime: AuxRuntime, engine: Engine, request: TextRequest, light: bool = False) -> str:
    """One engine. A request with its own time limit (D449) is stopped at it, whatever the engine's own limits are."""
    if request.timeout_s is None:
        return await _run_masked(runtime, engine, request, light)
    try:
        return await asyncio.wait_for(_run_checking(runtime, engine, request), request.timeout_s)
    except TimeoutError:
        raise EngineUnavailable(f"no answer within {request.timeout_s:g} s") from None


async def _run_checking(runtime: AuxRuntime, engine: Engine, request: TextRequest) -> str:
    """D449: a local server is asked first whether the model is its own: an Ollama cloud model can be copied under any
    name, and then only the server knows."""
    if engines_mod.is_local_model(engine) and await runtime.assistant.served_elsewhere(
        base_url=engine.base_url or "", model=engine.model or ""
    ):
        raise EngineUnavailable("the local server does not say this model runs on this computer")
    return await _run_masked(runtime, engine, request, light=False)


async def _run_masked(runtime: AuxRuntime, engine: Engine, request: TextRequest, light: bool) -> str:
    """D440. Mail and pages ride in these calls, so the engine gets the text without hidden characters; for an engine that is
    masked (D400) it is masked before the cleaning and again after it, and the answer is put back. Claude Code's runner
    (`claude_cli.run_text`) does both itself."""
    if engine.billing != "metered" and _is_claude_code(engine):
        return await _run_prepared(runtime, engine, request, light)
    masker = masking.Masker() if masking.should_mask(engine) else None
    try:
        ready = dataclasses.replace(
            request,
            system=prepare(request.system, masker),
            messages=tuple((role, prepare(text, masker)) for role, text in request.messages),
        )
        answer_text = await _run_prepared(runtime, engine, ready, light)
        return masker.restore_text(answer_text) if masker is not None else answer_text
    finally:
        if masker is not None:
            masker.clear()


async def _run_prepared(runtime: AuxRuntime, engine: Engine, request: TextRequest, light: bool) -> str:
    if engine.billing == "metered":
        return await _run_paid(runtime, engine, request)
    if _is_claude_code(engine):
        call = _call_claude(
            runtime.run_claude_text,
            request.system,
            render_prompt(request.messages),
            _claude_model(engine, request, light),
            LIGHT_CLAUDE_EFFORT if light else None,
            request.timeout_s,
        )
        if not light:
            return await call
        try:
            return await asyncio.wait_for(call, LIGHT_CLAUDE_TIMEOUT_S)  # D385: a slow Claude does not stall the person
        except TimeoutError:
            raise EngineUnavailable(f"Claude Code did not answer within {LIGHT_CLAUDE_TIMEOUT_S:g} s") from None
    if engine.kind == "openai-compatible" and engine.billing == "free":
        api_key = None
        if engine.credential_secret_ref:
            resolve = runtime.resolve_secret
            api_key = resolve(engine.credential_secret_ref) if resolve else None
            if not api_key:
                raise EngineUnavailable("its credential is not available to agent-freeduet")
        return await runtime.assistant.complete(
            base_url=engine.base_url or "",
            model=engine.model or "",
            system=request.system,
            messages=request.messages,
            api_key=api_key,
            max_tokens=request.max_tokens,
            mask=masking.should_mask(engine),  # D400
        )
    if engine.kind == engines_mod.COMPATIBLE_KIND and engines_mod.is_local_model(engine):
        # D238: a model on this machine that speaks the Messages format (Ollama). Only a local one: a gateway is still not used for the
        # server's own calls, even when it is named an assistant, because the text of a review or a mail would leave the computer.
        api_key = None
        if engine.credential_secret_ref:
            resolve = runtime.resolve_secret
            api_key = resolve(engine.credential_secret_ref) if resolve else None
            if not api_key:
                raise EngineUnavailable("its credential is not available to agent-freeduet")
        elif engine.no_key:
            api_key = "ollama"  # the placeholder a local server that takes no key is given, as the member path gives it
        longer = {} if request.timeout_s is None else {"timeout_s": request.timeout_s}  # D449
        return await runtime.assistant.complete_anthropic(
            base_url=engine.base_url or "",
            model=engine.model or "",
            system=request.system,
            messages=request.messages,
            api_key=api_key,
            max_tokens=request.max_tokens,
            **longer,
        )
    raise EngineUnavailable(f"the `{engine.kind}` engine is not available in this version")


async def _run_paid(runtime: AuxRuntime, engine: Engine, request: TextRequest) -> str:
    """D287. A paid light assistant: only one that meets every condition of the paid gate (the maintainer's switch, the person's caps and
    `enforce: ledger`, a price for the exact model), only while the spend ledger does not hold it, and every call's cost is written down
    with the usage the provider returned. Anything less is the old refusal: nothing is sent."""
    config = runtime.engines_config()
    if (
        engine.kind != "openai-compatible"
        or engines_mod.paid_gateway_gap(engine, config) is not None
        or engine.id not in engines_mod.paid_assistant_ids(config)
        or runtime.paid_hold is None
        or runtime.paid_record is None
    ):
        raise EngineUnavailable("metered engines are not run before caps are enforced (M3)")
    held = runtime.paid_hold(engine.id)
    if held:
        raise EngineUnavailable(held)
    resolve = runtime.resolve_secret
    api_key = resolve(engine.credential_secret_ref) if resolve and engine.credential_secret_ref else None
    if not api_key:
        raise EngineUnavailable("its credential is not available to agent-freeduet")
    meter = UsageMeter()
    entry = spend_guard.track(meter, engine.base_url, engine.model)  # D287: the ledger's verdict counts this call while it runs
    try:
        return await runtime.assistant.complete(
            base_url=engine.base_url or "", model=engine.model or "", system=request.system, messages=request.messages,
            api_key=api_key, max_tokens=request.max_tokens, meter=meter, mask=masking.should_mask(engine),  # D400
        )
    finally:
        try:
            used = paid_usage(meter, engine.base_url, engine.model, entry)
            runtime.paid_record(engine.id, used)
        except Exception:  # noqa: BLE001 - writing the cost down must never hide the answer
            log.warning("server call: a paid call's spend was not recorded", exc_info=True)
        finally:
            spend_guard.ended(entry)
            spend_guard.settle(entry)  # recorded above (or nothing to record): it is not in flight any more


def _describe(error: Exception) -> str:
    if isinstance(error, (EngineUnavailable, AssistantError)):
        return re.sub(r"\s+", " ", str(error)).strip()[:200] or type(error).__name__
    # Anything else may carry a CLI's raw output; name the kind of failure only.
    return f"failed ({type(error).__name__})"


#: D372: how long a free helper that did not answer is skipped by the server's short calls. A timeout or a refused connection means the
#: helper is off or stuck (a local model not started, a sleeping computer): a call waits up to 8 s on it, so 5 minutes saves that wait
#: on every call of a run (a brief made 35 such calls in 87 s) and the helper is still tried again soon after it comes back. An empty
#: answer is often a one-off (a model that thought and wrote no text), so it is held for 2 minutes only.
HELPER_HOLD_FAILED_S = 300.0
HELPER_HOLD_EMPTY_S = 120.0
_EMPTY_ANSWER = "empty answer"


def _hold_seconds(error: Exception | None) -> float | None:
    """How long to skip a free helper after this failure, or None when the failure is not a "does not answer" one (a bad status, a
    missing credential, a too long input: those are not remembered here)."""
    if error is None:
        return HELPER_HOLD_EMPTY_S
    if isinstance(error, AssistantError):
        text = str(error)
        if text.startswith(("no answer within", "unreachable")):
            return HELPER_HOLD_FAILED_S
        if text in ("the engine's answer had no text", "the engine's answer was empty"):
            return HELPER_HOLD_EMPTY_S
    return None


def _helper_held(runtime: AuxRuntime, engine: Engine) -> bool:
    """True while a free helper is in its D372 hold. Logs once when the hold ends. Only `billing: free`, never the login or a paid one."""
    if engine.billing != "free" or _is_claude_code(engine):
        return False
    entry = runtime.helper_holds.get(engine.id)
    if entry is None:
        return False
    if runtime.clock() >= entry[0]:
        del runtime.helper_holds[engine.id]
        log.info("server call: %s is tried again", engine.id)
        return False
    return True


def _hold_helper(runtime: AuxRuntime, engine: Engine, error: Exception | None) -> None:
    if engine.billing != "free" or _is_claude_code(engine):
        return
    seconds = _hold_seconds(error)
    if seconds is None:
        return
    new = engine.id not in runtime.helper_holds
    runtime.helper_holds[engine.id] = (runtime.clock() + seconds, _EMPTY_ANSWER if error is None else _describe(error))
    if new:
        log.warning("server call: %s is skipped for %d s after: %s", engine.id, seconds, runtime.helper_holds[engine.id][1])


class NoEngineAnswered(RuntimeError):
    def __init__(self, failures: list[str]):
        self.failures = failures
        super().__init__("; ".join(failures) or "no engine is enabled for this request")


async def _try(
    runtime: AuxRuntime, engine: Engine, request: TextRequest, purpose: Purpose, failures: list[str]
) -> str | None:
    """Run one engine. Its text, or None after writing the reason to `failures` (and holding a free helper that did not answer, D372)."""
    started = time.monotonic()
    try:
        light = purpose not in STRICT_PURPOSES and purpose is not Purpose.SKILL_CHECK  # D449: a check is not a light call
        text = await _run_engine(runtime, engine, request, light=light)
    except Exception as error:  # noqa: BLE001 - every failure moves to the next engine
        if purpose not in STRICT_PURPOSES:
            log.info("server call %s: %s took %.1f s (no answer)", purpose, engine.id, time.monotonic() - started)
        failures.append(f"{engine.id}: {_describe(error)}")
        log.warning("server call %s: %s did not answer: %s", purpose, engine.id, failures[-1])
        _hold_helper(runtime, engine, error)
        return None
    if purpose not in STRICT_PURPOSES:
        log.info("server call %s: %s took %.1f s", purpose, engine.id, time.monotonic() - started)
    if text.strip():
        runtime.helper_holds.pop(engine.id, None)
        return text.strip()
    failures.append(f"{engine.id}: empty answer")
    _hold_helper(runtime, engine, None)
    return None


async def answer(
    runtime: AuxRuntime, request: TextRequest, purpose: Purpose, config: EnginesConfig
) -> tuple[str, Engine]:
    """Try each planned engine until one answers with text."""
    deadline = runtime.clock() + SKILL_CHECK_TOTAL_S if purpose is Purpose.SKILL_CHECK else None

    def timed() -> TextRequest | None:
        """The request for the next engine: for a skill check with the time that is left, or None when too little is."""
        if deadline is None:
            return request
        left = deadline - runtime.clock()
        return dataclasses.replace(request, timeout_s=min(SKILL_CHECK_TIMEOUT_S, left)) if left >= SKILL_CHECK_LEAST_S else None

    failures: list[str] = []
    size = estimate_tokens(request.system + "".join(text for _, text in request.messages))
    skipped: list[Engine] = []  # D372: free helpers in their hold; tried at the end if nothing else answered
    for engine in plan(purpose, config):
        if engine.billing == "free" and size > config.assistants.max_input_tokens:
            failures.append(f"{engine.id}: longer than assistants.max_input_tokens")
            continue
        held = runtime.engine_hold(engine.id) if runtime.engine_hold is not None else None
        if held:
            # D238: the breaker already knows this engine is out (its limit has not ended): do not start it to learn that again.
            failures.append(f"{engine.id}: {held}")
            log.info("server call %s: %s skipped: %s", purpose, engine.id, held)
            continue
        if _helper_held(runtime, engine):
            skipped.append(engine)
            continue
        ready = timed()
        if ready is None:
            break
        text = await _try(runtime, engine, ready, purpose, failures)
        if text:
            return text, engine
    for engine in skipped:
        # D372: a hold never makes a call fail with nothing tried: the held helpers are tried once, after the others.
        ready = timed()
        if ready is None:
            break
        text = await _try(runtime, engine, ready, purpose, failures)
        if text:
            return text, engine
    raise NoEngineAnswered(failures)


# ── HTTP ─────────────────────────────────────────────────────────────────────────────────────────


def _error(status: int, kind: str, message: str) -> JSONResponse:
    return JSONResponse(
        {"type": "error", "error": {"type": kind, "message": message}}, status_code=status
    )


def authorised(given: str | None, expected: str) -> bool:
    """Constant-time key check. An empty expected key refuses everything."""
    if not expected or given is None:
        return False
    return hmac.compare_digest(given.encode("utf-8"), expected.encode("utf-8"))


def message_response(text: str, request: TextRequest) -> dict[str, Any]:
    prompt = request.system + "".join(content for _, content in request.messages)
    return {
        "id": f"msg_{uuid.uuid4().hex}",
        "type": "message",
        "role": "assistant",
        "model": request.model,
        "content": [{"type": "text", "text": text}],
        "stop_reason": "end_turn",
        "stop_sequence": None,
        "usage": {"input_tokens": estimate_tokens(prompt), "output_tokens": estimate_tokens(text)},
    }


@router.post("/v1/messages")
async def create_message(request: Request, runtime: AuxRuntime = Depends(get_runtime)):
    if not runtime.expected_key():
        log.warning("refused /v1/messages: FREEDUET_LEARNING_KEY is not set")
        return _error(401, "authentication_error", "FREEDUET_LEARNING_KEY is not set: start FreeDuet with scripts/start.sh (Windows: its launcher).")
    if not authorised(request.headers.get("x-api-key"), runtime.expected_key()):
        return _error(401, "authentication_error", "The x-api-key header is missing or wrong.")
    try:
        body = await request.json()
    except ValueError:
        return _error(400, "invalid_request_error", "The body must be JSON.")
    try:
        parsed = parse_request(body)
    except BadRequest as error:
        return _error(400, "invalid_request_error", str(error))
    try:
        config = runtime.engines_config()
    except EnginesFileError:
        log.exception("engines file is not valid")
        return _error(500, "api_error", "engines.yaml is not valid; see agent-freeduet's log.")
    purpose = classify(parsed.system, parsed.messages)
    try:
        text, engine = await answer(runtime, parsed, purpose, config)
    except NoEngineAnswered as error:
        return _error(503, "api_error", f"No engine could answer this request: {error}")
    log.info("server call %s answered by %s", purpose, engine.id)
    headers = {"x-freeduet-purpose": str(purpose), "x-freeduet-engine": engine.id}
    if purpose is Purpose.SKILL_CHECK:
        # D449: the card names the model that checked; empty is the engine's own default. Header text is plain ASCII.
        model = _claude_model(engine, parsed) if _is_claude_code(engine) else engine.model
        headers["x-freeduet-model"] = re.sub(r"[^\x21-\x7e]", "", model or "")[:100]
    return JSONResponse(message_response(text, parsed), headers=headers)
