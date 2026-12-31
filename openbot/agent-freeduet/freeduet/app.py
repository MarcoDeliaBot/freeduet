"""agent-freeduet's HTTP surface: `GET /health` and `POST /` (AG-UI over SSE).

One service serves every team member (D1): OpenBot posts each member's runs to the managed
endpoint with `x-openbot-agent-token`, and the member is found by id (members.py). Each route but `/health`
asks for the server's key too (D442). The server's own
short model calls, `POST /v1/messages`, live in `freeduet/server_calls.py` (stream B; the plan's
`aux.py`, renamed because `aux` is a reserved file name on Windows). When that module is present it
is given `run_claude_text` and its `router` is mounted here; it checks `x-api-key` itself, against the same server key.
"""

import asyncio
import hmac
import importlib
import importlib.util
import json
import logging
import os
import sys
from collections.abc import AsyncIterator, Iterable
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, StreamingResponse

from . import agui, apply_alone, checkpoints, claude_cli, claude_status, connection_store, engine_choices, engine_panel, engine_router, engine_state, forget, masking, mistakes, origin, plan_cap, report, team_log, usage_counter
from .claude_engine import ClaudeEngine
from .engine_adapter import EngineAdapter
from .engines import claude_choice_for
from .members import MemberError, load_prompts, resolve_member
from .segment import SegmentNotes, run_segment

TOKEN_HEADER = "x-openbot-agent-token"
# D442: the key only the server and this service are given. The names date from D435, which made it for the learning routes.
SERVER_KEY_HEADER = "x-freeduet-learning-key"
SERVER_KEY_ENV = "FREEDUET_LEARNING_KEY"
# D444: one sentence for "no key here" and "none sent", true in both, so a caller learns nothing about which.
NO_SERVER_KEY = (
    "FreeDuet is not set up to answer: the server and the engine service do not have the same FREEDUET_LEARNING_KEY. "
    "Start FreeDuet with bash scripts/start.sh from the openbot folder (on Windows, with its launcher), which makes it. "
    "If that does not help, check the logs of the server and of the engine service."
)
# D444: the most that is read of a turn which is only going to be refused. A real turn can carry 32 MiB of files (the server's
# MAX_INLINED_BYTES_PER_RUN, channels/attachment-parts.ts), about 43 MiB as base64, besides the conversation's text.
REFUSED_BODY_MAX = 64 * 1024 * 1024
SERVER_CALLS_MODULE = "freeduet.server_calls"
SERVER_CALLS_PREFIX = "/v1/"
OPEN_PATHS = {"/health"}

log = logging.getLogger("freeduet")
from .engine_prices import UsageMeter, paid_usage  # noqa: E402


def _build_router(target: FastAPI):
    """The router for the engines file in use, or None when there is no state or the file cannot be read."""
    state = getattr(target.state, "engine_state", None)
    if state is None:
        return None
    engines_now = {engine.key: engine for engine in (ClaudeEngine(),)}
    return engine_router.router_from_environment(state, engines_now)


@asynccontextmanager
async def lifespan(target: FastAPI):
    # The engine state reads its file here, once, so that no turn reads (or logs) it.
    try:
        target.state.engine_state = engine_state.from_environment(ClaudeEngine())
    except Exception:  # noqa: BLE001 - recording is never a reason for the service not to start
        log.warning("engine state not started: it is made on first use", exc_info=True)
        target.state.engine_state = None
    target.state.engine_router = _build_router(target)
    if not _server_key():
        log.warning("%s is not set: every route but /health refuses. scripts/start.sh and the Windows launcher make it.", SERVER_KEY_ENV)
    try:
        yield
    finally:
        target.state.engine_state = None
        target.state.engine_router = None


app = FastAPI(title="agent-freeduet", docs_url=None, redoc_url=None, openapi_url=None, lifespan=lifespan)


def _token_ok(offered: str) -> bool:
    expected = (os.environ.get("MANAGED_AGENT_TOKEN") or "").strip()
    # No token configured means nobody is let in, not everybody.
    return bool(expected) and hmac.compare_digest(offered.strip().encode("utf-8"), expected.encode("utf-8"))


def _server_key() -> str:
    return (os.environ.get(SERVER_KEY_ENV) or "").strip()


def _server_key_ok(offered: str) -> bool:
    expected = _server_key()
    return bool(expected) and hmac.compare_digest(offered.strip().encode("utf-8"), expected.encode("utf-8"))


async def _turn_to_refuse(request: Request):
    """The turn a refused `POST /` holds, or None: too large to read, or not a turn."""
    declared = request.headers.get("content-length")
    if declared is not None and not (declared.isascii() and declared.isdigit() and len(declared) <= 12 and int(declared) <= REFUSED_BODY_MAX):
        return None
    body = bytearray()
    async for chunk in request.stream():
        body += chunk
        if len(body) > REFUSED_BODY_MAX:
            return None
    try:
        return agui.parse_run_input(json.loads(body))
    except (ValueError, RecursionError):  # RecursionError: JSON nested deeper than the parser goes
        return None


async def _refuse_without_a_server_key(request: Request):
    """No key is configured, or the caller sent none, so nothing runs. A turn from a caller that holds the token is answered
    with a failed run, so that the person reads what to do in the chat instead of a bare 401."""
    if _server_key():
        log.warning("refused %s: no %s header came with it", request.method, SERVER_KEY_HEADER)
        bare = {"error": "unauthorised"}
    else:
        log.warning("refused %s: %s is not set", request.method, SERVER_KEY_ENV)
        bare = {"error": "unauthorised", "detail": NO_SERVER_KEY}
    if request.method == "POST" and request.scope["path"] == "/":
        run = await _turn_to_refuse(request)
        if run is not None:

            async def refusal():
                yield agui.run_started(run)
                yield agui.run_error(NO_SERVER_KEY, "FREEDUET_NO_SERVER_KEY")

            return StreamingResponse(agui.sse(refusal(), agui.KEEPALIVE_SECONDS), media_type="text/event-stream")
    return JSONResponse(bare, status_code=401)


@app.middleware("http")
async def refuse_without_the_server_token(request: Request, call_next):
    # The path the router matches on. `request.url` is built with the Host header, which the caller chooses.
    path = request.scope["path"]
    # /v1/* belongs to server_calls.py, which checks the server key itself (as `x-api-key`).
    if path not in OPEN_PATHS and not path.startswith(SERVER_CALLS_PREFIX):
        if not _token_ok(request.headers.get(TOKEN_HEADER) or ""):
            return JSONResponse({"error": "unauthorised"}, status_code=401)
        # D442: MANAGED_AGENT_TOKEN is also held by other agent containers on this network, so it is never enough here.
        offered = (request.headers.get(SERVER_KEY_HEADER) or "").strip()
        if not _server_key() or (not offered and path == "/"):
            return await _refuse_without_a_server_key(request)
        if not _server_key_ok(offered):
            return JSONResponse({"error": "unauthorised"}, status_code=401)
    return await call_next(request)


@app.get("/health")
async def health():
    return {"ok": True, "service": "agent-freeduet"}


# ── ENGINE STATE (ENGINES_PLAN slice 2) ──────────────────────────────────────────────────────────
# Each member turn is reported to the engine breaker when it ends (engine_state.py). A member with ONE engine
# (the default install) behaves the same whatever the breaker says; with a chain the router asks it (slice 3). `GET /engines`
# is the agent's side of the server's `GET /api/freeduet/engines`: read-only, behind the same token check
# as `POST /` (it is in no OPEN_PATHS and not under /v1/).
def _engine_state() -> engine_state.EngineState:
    state = getattr(app.state, "engine_state", None)
    if state is None:  # the start-up did not run (a test client used without `with`)
        state = app.state.engine_state = engine_state.from_environment(ClaudeEngine())
    return state


def _engine_hold(engine_id: str) -> str | None:
    """D238: a sentence when the engine breaker holds this engine now (a limit that has not ended, a sign-in that is gone), else None.
    Reads only; any failure is "not held", so the engine is tried as before."""
    try:
        state = getattr(app.state, "engine_state", None)
        row = state.row(engine_id) if state is not None else None
        # Only a hold with an end (a limit): a sign-in that is gone is left to the member turns, which probe it and see a new sign-in.
        if row is None or row.available or row.limited_until is None:
            return None
        return "held by its limit until it ends"
    except Exception:  # noqa: BLE001
        return None


def _paid_hold(engine_id: str) -> str | None:
    """D287: the spend ledger's verdict on a paid light assistant, as a sentence, or None when it may be called. A state that cannot be
    read is a hold: nothing paid is called without the ledger."""
    try:
        state = getattr(app.state, "engine_state", None)
        if state is None:
            return "FreeDuet cannot read what paid engines have cost, so it does not call it."
        if not state.is_ledgered(engine_id):
            return "FreeDuet is not holding it to your limits, so it does not call it."
        hold = state.hold_of(engine_id)
        return hold.sentence(engine_id) if hold is not None else None
    except Exception:  # noqa: BLE001
        return "FreeDuet cannot read what paid engines have cost, so it does not call it."


def _paid_record(engine_id: str, usage) -> None:
    state = getattr(app.state, "engine_state", None)
    if state is not None:
        state.record_spend(engine_id, usage)


def _engine_for_a_turn() -> EngineAdapter | None:
    """Claude Code with its turns recorded. If the state cannot be had the turn runs unrecorded (None is
    the segment's own default engine): recording is never a reason to fail it."""
    try:
        return _engine_state().recorded(ClaudeEngine())
    except Exception:  # noqa: BLE001
        log.warning("engine state unavailable: this turn is not recorded", exc_info=True)
        return None


def _claude_choice(router, member_id: str):
    """D139: the member's Claude model and effort from the engines file in use; None (no flag) when there is no file or none is set."""
    try:
        return claude_choice_for(member_id, router.config) if router is not None else None
    except Exception:  # noqa: BLE001 - a choice that cannot be read is the subscription's default, never a failed turn
        return None


def _members_overview() -> list[dict]:
    """Each member's engines and switching as the engines file gives them (``Router.overview``), for the server's
    Engines page. Empty when there is no router or no team file to name the members: the page then shows the
    engines and no members. Reading it never fails the endpoint."""
    router = getattr(app.state, "engine_router", None)
    if router is None:
        return []
    try:
        return router.overview(list(load_prompts()))
    except Exception:  # noqa: BLE001 - the members are an addition to the state, never a reason to refuse it
        log.warning("members overview unavailable", exc_info=True)
        return []


@app.get("/engines")
async def engines():
    body = _engine_state().snapshot().as_json()
    body["members"] = _members_overview()
    # The version of the person's choices this service honours (engine_choices.py): the server's page turns a
    # control on only where it is here.
    body["choices_version"] = engine_choices.VERSION
    return JSONResponse(body, headers={"Cache-Control": "no-store"})


@app.get("/engines/usage")
async def engines_usage():
    """D102: the token counter, read-only, behind the same token as `GET /engines`. Counts only (usage_counter.py)."""
    try:
        body = usage_counter.counter().view()
        body["limits"] = usage_counter.limits()  # D375
    except Exception:  # noqa: BLE001 - a counter that fails is "not available", never a refusal of the page
        log.warning("token counter unavailable", exc_info=True)
        body = {"timezone": "UTC", "window_days": usage_counter.WINDOW_DAYS, "rows": [], "engines": [], "problem": True}
    return JSONResponse(body, headers={"Cache-Control": "no-store"})


# ── THE PROVIDER CARDS (D109, engine_panel.py) ───────────────────────────────────────────────────
# The server calls these with the deployment token after it has decided WHO may (D106). A key arrives only in
# `PUT /engines/panel/{id}/key` and is never returned, logged or put in an error. A change takes effect from the next
# message: the router is rebuilt from the file, and the light assistants read the file again.
def _apply_file_change(changed: Iterable[str] = ()) -> None:
    """Rebuild the router from the file. `changed` (D280) names the entries whose address, model or format the change altered: their
    breaker records start clean, so a new model does not inherit the old one's lock. A record of any other engine is kept."""
    state = getattr(app.state, "engine_state", None)
    if state is not None:
        for engine_id in changed:
            state.reset(engine_id)
    before = state.engine_ids() if state is not None else set()
    app.state.engine_router = _build_router(app)
    router = app.state.engine_router
    if state is not None and router is not None:
        for gone in before - set(router.adapters):
            state.retire(gone)
    module = sys.modules.get(SERVER_CALLS_MODULE)
    reload_engines = getattr(module, "reload_engines", None)
    if callable(reload_engines):
        reload_engines()


def _refusal(error: engine_panel.PanelRefused) -> JSONResponse:
    payload: dict[str, str] = {"error": error.code}
    if error.kind is not None:
        payload["kind"] = error.kind  # D115: one word of a closed pair, never a value from the request
    return JSONResponse(payload, status_code=error.status, headers={"Cache-Control": "no-store"})


async def _json_body(request: Request) -> dict:
    try:
        body = await request.json()
    except ValueError:
        return {}
    return body if isinstance(body, dict) else {}


@app.get("/engines/masking")
async def masking_state():
    """D400: whether keys and personal data are hidden before a prompt leaves the computer (default on), and which engines that covers."""
    return JSONResponse({"enabled": masking.is_on()}, headers={"Cache-Control": "no-store"})


@app.put("/engines/masking")
async def masking_change(request: Request):
    """D400: the Settings switch. The body is {"enabled": true|false}; anything else is refused and nothing is written. It applies from
    the next request of a turn, and the choice is one small file in the data directory."""
    body = await _json_body(request)
    enabled = body.get("enabled")
    if not isinstance(enabled, bool):
        return JSONResponse({"error": "enabled must be true or false"}, status_code=400, headers={"Cache-Control": "no-store"})
    try:
        masking.set_enabled(enabled)
    except OSError:
        return JSONResponse({"error": "the setting could not be saved"}, status_code=500, headers={"Cache-Control": "no-store"})
    return JSONResponse({"enabled": masking.is_on()}, headers={"Cache-Control": "no-store"})


@app.get("/engines/plan-cap")
async def plan_cap_state():
    """D403: the cap on the plan's weekly use (default off), the use as the login's own stream last reported it, and whether the login is held now."""
    return JSONResponse(plan_cap.view("claude-code", in_force=getattr(app.state, "engine_router", None) is not None), headers={"Cache-Control": "no-store"})


@app.put("/engines/plan-cap")
async def plan_cap_change(request: Request):
    """D403: the body is {"percent": 1..99} to set the cap or {"percent": null} to take it away. Anything else is refused and nothing is
    written. It applies from the next turn; the choice is one small file in the data directory."""
    body = await _json_body(request)
    percent = body.get("percent") if "percent" in body else False
    if percent is False or (percent is not None and (isinstance(percent, bool) or not isinstance(percent, int) or not 1 <= percent <= 99)):
        return JSONResponse({"error": "percent must be a whole number from 1 to 99, or null"}, status_code=400, headers={"Cache-Control": "no-store"})
    try:
        plan_cap.set_cap("claude-code", percent)
    except OSError:
        return JSONResponse({"error": "the setting could not be saved"}, status_code=500, headers={"Cache-Control": "no-store"})
    return JSONResponse(plan_cap.view("claude-code", in_force=getattr(app.state, "engine_router", None) is not None), headers={"Cache-Control": "no-store"})


# ── LEARNING FROM MISTAKES (D435) ────────────────────────────────────────────────────────────────
# Behind the token and the server key like every route here (D442). The server's own routes decide WHO may (the person, at the
# computer); no member tool reaches this service's HTTP routes.
def _learning_reply(build) -> JSONResponse:
    try:
        return JSONResponse(build(), headers={"Cache-Control": "no-store"})
    except (OSError, ValueError):
        return JSONResponse({"error": "the setting could not be read or saved"}, status_code=500, headers={"Cache-Control": "no-store"})


@app.get("/learning")
async def learning_state():
    now = team_log.now_iso()
    return _learning_reply(lambda: apply_alone.overview(now=now))


@app.get("/learning/candidates")
async def learning_candidates():
    return _learning_reply(lambda: apply_alone.candidates(now=team_log.now_iso()))


@app.get("/learning/lessons/{lesson}")
async def learning_lesson(lesson: str):
    return _learning_reply(lambda: {"lesson": apply_alone.state(lesson)})


@app.post("/learning/lessons/{lesson}/reported")
async def learning_reported(lesson: str):
    return _learning_reply(lambda: {"reported": apply_alone.mark_reported(lesson, now=team_log.now_iso())})


@app.post("/learning/lessons/{lesson}/told")
async def learning_told(lesson: str):
    return _learning_reply(lambda: {"told": apply_alone.mark_told(lesson, now=team_log.now_iso())})


@app.put("/learning")
async def learning_change(request: Request):
    """The body is {"mode": "off"|"propose"|"apply"}; anything else is refused and nothing is written."""
    value = (await _json_body(request)).get("mode")
    if value not in mistakes.MODES:
        return JSONResponse({"error": "mode must be off, propose or apply"}, status_code=400)
    return _learning_reply(lambda: {"mode": apply_alone.change_mode(value, now=team_log.now_iso())})


@app.post("/learning/lessons/{lesson}/apply")
async def learning_apply(lesson: str):
    return _learning_reply(lambda: {"applied": apply_alone.apply(lesson, now=team_log.now_iso())})


@app.delete("/learning/lessons/{lesson}")
async def learning_switch_off(lesson: str):
    return _learning_reply(lambda: {"removed": apply_alone.switch_off(lesson, now=team_log.now_iso())})


@app.post("/conversations/forget")
async def conversations_forget(request: Request):
    """D479: remove the records of threads the person deleted for good. Behind the token and the server key."""
    threads = (await _json_body(request)).get("threads")
    if not isinstance(threads, list) or len(threads) > 1000 or not all(isinstance(thread, str) for thread in threads):
        return JSONResponse({"error": "threads must be a list of at most 1000 ids"}, status_code=400)
    removed, left = await asyncio.to_thread(forget.forget_report, threads)
    answer = {"removed": removed, **({"left": left} if left else {})}
    return JSONResponse(answer, headers={"Cache-Control": "no-store"})


@app.get("/engines/panel")
async def engines_panel():
    return JSONResponse(engine_panel.panel_state(), headers={"Cache-Control": "no-store"})


@app.put("/engines/panel/{provider}")
async def engines_panel_change(provider: str, request: Request):
    body = await _json_body(request)
    # D121: an Ollama card's context size is asked of Ollama itself, outside the lock (a request may take a few seconds).
    # An unreadable size is simply not written. Only the model of this change is asked; a change of another kind asks nothing.
    context = None
    if provider == "ollama" and isinstance(body.get("model"), str):
        context = await engine_panel.local_context(provider, body.get("model"), body.get("baseUrl"))
    try:
        async with engine_panel._lock:
            settings = engine_panel.engine_settings()
            card = engine_panel.apply_change(
                provider, enabled=body.get("enabled"), base_url=body.get("baseUrl"), model=body.get("model"),
                members=body.get("members"), context_tokens=context,
            )
            _apply_file_change(engine_panel.changed_engines(settings, engine_panel.engine_settings()))
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    return JSONResponse({"provider": card}, headers={"Cache-Control": "no-store"})


@app.put("/engines/panel/members/{member}/order")
async def engines_panel_order(member: str, request: Request):
    """D112: one member's engines in a new order. The body is {"order": [engine ids]}, the whole chain as the page shows it,
    and, for an order that leaves the logins-first group order, {"confirmed": true} (D115)."""
    body = await _json_body(request)
    try:
        async with engine_panel._lock:
            # Read inside the lock: a card change made meanwhile rebuilds the router, and this must see that chain.
            router = getattr(app.state, "engine_router", None)
            shown = None
            if router is not None:
                try:
                    found = router.overview([member])
                    shown = list(found[0]["chain"]) if found else None
                except Exception:  # noqa: BLE001 - without the router's view the file's own chain decides
                    shown = None
            result = engine_panel.apply_order(
                member, body.get("order"), current=shown, confirmed=body.get("confirmed", False)
            )
            if result["changed"]:
                _apply_file_change()
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    return JSONResponse(result, headers={"Cache-Control": "no-store"})


@app.put("/engines/panel/members/{member}/claude")
async def engines_panel_claude(member: str, request: Request):
    """D139: one member's Claude model and effort. The body is {"model": word|null, "effort": word|null}; a word off the closed
    lists is refused (claude_choice.py), and null is the subscription's default."""
    body = await _json_body(request)
    try:
        async with engine_panel._lock:
            result = engine_panel.apply_claude_choice(member, body.get("model"), body.get("effort"))
            if result["changed"]:
                _apply_file_change()
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    return JSONResponse(result, headers={"Cache-Control": "no-store"})


@app.put("/engines/panel/{provider}/key")
async def engines_panel_save_key(provider: str, request: Request):
    body = await _json_body(request)
    try:
        async with engine_panel._lock:
            engine_panel.save_key(provider, body.get("key"))
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    return JSONResponse({"keySaved": True}, headers={"Cache-Control": "no-store"})


@app.put("/engines/panel/{provider}/paid")
async def engines_panel_save_paid(provider: str, request: Request):
    """D287. SAVE on a paid card: {"key": text|null, "monthlyCap": number, "model": text, "members": [ids]|null}. Writes the key, the entry and
    the person's own `metered:` words, then asks the provider one small question with the saved key. The key is never in the answer."""
    body = await _json_body(request)
    try:
        async with engine_panel._lock:
            settings = engine_panel.engine_settings()
            card = engine_panel.apply_paid(
                provider, key=body.get("key"), monthly_cap=body.get("monthlyCap"), model=body.get("model"), members=body.get("members"),
                replace_cap=body.get("replaceCap"),
            )
            _apply_file_change(engine_panel.changed_engines(settings, engine_panel.engine_settings()))
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    meter = UsageMeter()
    try:
        checked = await engine_panel.test_provider(provider, meter=meter)
    except engine_panel.PanelRefused as error:
        checked = {"ok": False, "code": error.code}
    try:
        # D287 review: the test request costs money like any other (a thinking model can bill more than its max_tokens), so it is written down.
        used = paid_usage(meter, card.get("baseUrl"), card.get("model"))
        if used is not None:
            _paid_record(engine_panel._provider(provider).assist_id, used)
    except Exception:  # noqa: BLE001 - writing the cost down must never hide the answer
        log.warning("engine panel: a paid card's test was not written down", exc_info=True)
    return JSONResponse({"provider": card, "test": checked}, headers={"Cache-Control": "no-store"})


@app.delete("/engines/panel/{provider}/paid")
async def engines_panel_switch_off_paid(provider: str):
    """D287. The one button that switches a paid card off: the next message cannot use it."""
    try:
        async with engine_panel._lock:
            card = engine_panel.switch_off_paid(provider)
            _apply_file_change()
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    return JSONResponse({"provider": card}, headers={"Cache-Control": "no-store"})


@app.post("/engines/panel/{provider}/paid/clear-unknown")
async def engines_panel_clear_unknown(provider: str):
    """D287 review. The person read why a paid engine is held ("a turn did not report what it cost") and chose to start again: the unknown turns
    of this month stop holding it. Nothing is added to the spend (the real figure is on the provider's own usage page), and the router is not
    rebuilt: the ledger is shared, so the next turn sees it."""
    try:
        provider_card = engine_panel._provider(provider)
        if not provider_card.paid or provider_card.blocked is not None:
            raise engine_panel.PanelRefused("not_paid_card")
        async with engine_panel._lock:
            from .engine_state import ledger_file
            from .ledger import shared

            cleared = shared(ledger_file()).clear_unknown({provider_card.assist_id, provider_card.member_id})
            card = next(c for c in engine_panel.panel_state()["providers"] if c["id"] == provider)
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    log.warning("engine panel: the person cleared %d unknown paid turn(s) of this month of %s (the cost of those turns stays uncounted)", cleared, provider)
    return JSONResponse({"provider": card, "cleared": cleared}, headers={"Cache-Control": "no-store"})


@app.delete("/engines/panel/{provider}/key")
async def engines_panel_remove_key(provider: str):
    try:
        async with engine_panel._lock:
            engine_panel.remove_key(provider)
            # A cloud engine with no key cannot answer, so the card goes off with it.
            card = next((c for c in engine_panel.panel_state()["providers"] if c["id"] == provider), None)
            if card is not None and card["enabled"] and card["needsKey"] and not engine_panel.own_file_in_use():
                if card.get("paid") is not None:
                    engine_panel.switch_off_paid(provider)  # D287: a paid card goes off through its own button's path
                else:
                    engine_panel.apply_change(provider, enabled=False)
                _apply_file_change()
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    return JSONResponse({"keySaved": False}, headers={"Cache-Control": "no-store"})


# ── CONNECTIONS (D382, docs/design/connect-your-ai.md section 13) ────────────────────────────────
# The encrypted store for a plan sign-in: a status, a remove and (D383, phase 3a) one PUT that the server calls after its own sign-in.
# The token is in no answer; the status has four fields. The server decides WHO may (D106).
def _connection_refusal(error: connection_store.ConnectionRefused) -> JSONResponse:
    status_code = {"unknown_provider": 404, "not_set_up": 503}.get(error.code, 500)
    return JSONResponse({"error": error.code}, status_code=status_code, headers={"Cache-Control": "no-store"})


@app.get("/connections/{provider}")
async def connections_status(provider: str):
    try:
        body = connection_store.status(provider)
    except connection_store.ConnectionRefused as error:
        return _connection_refusal(error)
    return JSONResponse(body, headers={"Cache-Control": "no-store"})


PLAN_TOKEN_PREFIX = "sk-ant-oat01"
PLAN_TOKEN_MAX = 4096
PLAN_TOKEN_MIN = 30  # longer than this, as the server requires
CONNECTION_BODY_MAX = 16 * 1024


@app.put("/connections/{provider}")
async def connections_write(provider: str, request: Request):
    """D383 (phase 3a): the server hands over a plan token once, after its own PKCE exchange. Body ``{token, expiresAt?}``.
    A token that is not a plan token (``sk-ant-oat01``, so never an API key) or is over 4096 characters is refused. The answer is the
    status (the four keys) and never the token, whatever happens."""
    declared = request.headers.get("content-length")
    if declared is not None and (not declared.isdigit() or int(declared) > CONNECTION_BODY_MAX):
        return JSONResponse({"error": "too_large"}, status_code=413, headers={"Cache-Control": "no-store"})
    chunks: list[bytes] = []
    size = 0
    async for chunk in request.stream():
        size += len(chunk)
        if size > CONNECTION_BODY_MAX:
            return JSONResponse({"error": "too_large"}, status_code=413, headers={"Cache-Control": "no-store"})
        chunks.append(chunk)
    try:
        body = json.loads(b"".join(chunks))
    except ValueError:
        return JSONResponse({"error": "bad_body"}, status_code=400, headers={"Cache-Control": "no-store"})
    token = body.get("token") if isinstance(body, dict) else None
    expires_at = body.get("expiresAt") if isinstance(body, dict) else None
    if not isinstance(token, str) or not token.startswith(PLAN_TOKEN_PREFIX) or not PLAN_TOKEN_MIN < len(token) <= PLAN_TOKEN_MAX:
        return JSONResponse({"error": "not_a_plan_token"}, status_code=400, headers={"Cache-Control": "no-store"})
    if expires_at is not None and (isinstance(expires_at, bool) or not isinstance(expires_at, int) or expires_at < 0):
        return JSONResponse({"error": "bad_body"}, status_code=400, headers={"Cache-Control": "no-store"})
    try:
        connection_store.write(provider, token, expires_at)
        body = connection_store.status(provider)
    except connection_store.ConnectionRefused as error:
        return _connection_refusal(error)
    return JSONResponse(body, headers={"Cache-Control": "no-store"})


@app.delete("/connections/{provider}")
async def connections_remove(provider: str):
    try:
        removed = connection_store.remove(provider)
    except connection_store.ConnectionRefused as error:
        return _connection_refusal(error)
    return JSONResponse({"removed": removed}, headers={"Cache-Control": "no-store"})


@app.post("/engines/panel/{provider}/models")
async def engines_panel_models(provider: str):
    try:
        result = await engine_panel.list_models(provider)
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    return JSONResponse(result, headers={"Cache-Control": "no-store"})


@app.post("/engines/panel/{provider}/free-models")
async def engines_panel_free_models(provider: str):
    """D116: the free models that support tools, from OpenRouter's public list (no key is sent), cached; the router alone
    when the list cannot be fetched."""
    try:
        result = await engine_panel.free_tool_models(provider)
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    return JSONResponse(result, headers={"Cache-Control": "no-store"})


@app.post("/engines/panel/google/speak")
async def engines_panel_google_speak(request: Request):
    """D327: the read-aloud voice. Only `{text, voice}`; the key of the free `google` provider is read here and goes nowhere else."""
    from fastapi.responses import Response

    body = await _json_body(request)
    try:
        wav = await engine_panel.speak_google(body.get("text"), body.get("voice"))
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    return Response(wav, media_type="audio/wav", headers={"Cache-Control": "no-store"})


@app.post("/engines/panel/{provider}/test")
async def engines_panel_test(provider: str):
    try:
        result = await engine_panel.test_provider(provider)
    except engine_panel.PanelRefused as error:
        return _refusal(error)
    return JSONResponse(result, headers={"Cache-Control": "no-store"})
# ─────────────────────────────────────────────────────────────────────────────────────────────────


@app.post("/engines/claude/check")
async def check_claude():
    """Check again (docs/design/first-start.md section 4): ask Claude Code now whether it is installed and signed in,
    with no restart. The probe runs the two commands of `claude_cli.probe` (no prompt, no model answer). What it finds
    is kept for `GET /engines`, and the breaker is told the sign-in it saw, so a sign-in made after the start clears
    `signed_out` at once. The answer holds three facts and the one status they make (claude_status.py), and never an
    account: the probe reads none."""
    result = await _engine_state().probe(ClaudeEngine())
    body = {
        "installed": result.installed,
        "signed_in": result.signed_in,
        "version": result.version,
        "status": claude_status.status_of(result),
    }
    return JSONResponse(body, headers={"Cache-Control": "no-store"})
# ─────────────────────────────────────────────────────────────────────────────────────────────────


TERMINAL = {"RUN_FINISHED", "RUN_ERROR"}


# ── CHECKPOINT CALL SITE (D13, D15) ──────────────────────────────────────────────────────────────
# After every segment (a finished turn, a turn that ended on a tool call OpenBot runs, an error):
# the member's report becomes a checkpoint (report.py maps it, checkpoints.py writes it under
# <FREEDUET_DATA_DIR>/handoff/<botId>/<threadId>/) and one line goes to the team log (team_log.py).
# Each is written or logged as not written; neither ever fails the run. When the report guard asked
# for the report (report_guard.py), the team-log line says so in `report_guard`.
def _checkpoint_writer():
    return lambda run_id, agent, phase, state: checkpoints.save_checkpoint(
        checkpoints.default_root(), run_id, agent, phase, state
    )


async def _save_checkpoint(run: agui.RunInput, phase: str, state: dict) -> None:
    try:
        writer = _checkpoint_writer()
        if writer is not None:
            await asyncio.to_thread(writer, run.thread_id, run.bot_id, phase, state)
    except Exception:  # noqa: BLE001 - ValueError for an invalid id, or any I/O failure
        log.warning("checkpoint not written for this segment", exc_info=True)


async def _append_team_log(run: agui.RunInput, assessment: report.Assessment, report_guard: str | None = None,
                           cannot_guard: str | None = None, handoff_claim_guard: str | None = None,
                           iron_rule: str | None = None) -> None:
    try:
        entry = team_log.make_entry(
            member=run.bot_id,
            thread=run.thread_id,
            run=run.run_id,
            outcome=assessment.outcome,
            summary=assessment.summary,
            from_iris=origin.from_iris(run.messages, run.assertion),
            approvals=assessment.approvals,
            report_guard=report_guard,
            cannot_guard=cannot_guard,
            handoff_claim_guard=handoff_claim_guard,
            iron_rule=iron_rule,
        )
        await asyncio.to_thread(team_log.append, entry)
    except Exception:  # noqa: BLE001 - a missing data folder, a full disk
        log.warning("team-log line not written for this segment", exc_info=True)


async def _record_segment(run: agui.RunInput, summary: "_SegmentSummary", terminal: dict) -> None:
    summary.recorded = True
    try:
        assessment = report.assess(summary.facts(terminal))
    except Exception:  # noqa: BLE001
        log.warning("segment not assessed: no checkpoint and no team-log line", exc_info=True)
        return
    await _save_checkpoint(run, assessment.phase, assessment.state)
    await _append_team_log(run, assessment, summary.notes.report_guard, summary.notes.cannot_guard,
                           summary.notes.handoff_claim_guard, summary.notes.iron_rule)
# ─────────────────────────────────────────────────────────────────────────────────────────────────


class _SegmentSummary:
    """What a segment did: the text of each message, the tools it called and which of those came
    back within the segment (deployment tools). A call without a result is one OpenBot now runs."""

    MAX_TEXT = 20000  # the report is at the end

    def __init__(self, run: agui.RunInput):
        self.run = run
        self.text: dict[str, list[str]] = {}
        self.calls: dict[str, str] = {}
        self.answered: set[str] = set()
        self.recorded = False
        self.notes = SegmentNotes()  # filled in by the segment: whether the report guard asked

    def see(self, event: dict) -> None:
        kind = event["type"]
        if kind == "TEXT_MESSAGE_CONTENT":
            self.text.setdefault(event.get("messageId") or "", []).append(event["delta"])
        elif kind == "TOOL_CALL_START":
            self.calls[event["toolCallId"]] = event["toolCallName"]
        elif kind == "TOOL_CALL_RESULT":
            self.answered.add(event["toolCallId"])

    def facts(self, terminal: dict) -> report.SegmentFacts:
        objective, constraints = origin.request(self.run.messages)
        text = "\n\n".join("".join(parts) for parts in self.text.values())
        return report.SegmentFacts(
            text=text[-self.MAX_TEXT:],
            objective=objective,
            handed_tools=[name for call_id, name in self.calls.items() if call_id not in self.answered],
            constraints=constraints,
            error=str(terminal.get("message") or "") if terminal["type"] == "RUN_ERROR" else None,
        )


async def _events(run: agui.RunInput) -> AsyncIterator[dict]:
    """The run's events, always ending in RUN_FINISHED or RUN_ERROR, whatever goes wrong."""
    try:
        member = resolve_member(run.bot_id, run.messages)
    except MemberError as error:
        yield agui.run_started(run)
        yield agui.run_error(str(error), "FREEDUET_UNKNOWN_MEMBER")
        return
    summary = _SegmentSummary(run)
    started = False
    router = getattr(app.state, "engine_router", None)
    if router is not None and router.engaged(member.id):  # a chain of more than one engine, or a pin (ENGINES_PLAN slice 3)
        stream = router.run(run, member, summary.notes)
    else:  # the default install: Claude Code alone, exactly as before
        stream = run_segment(run, member, summary.notes, _engine_for_a_turn(), claude_choice=_claude_choice(router, member.id))
    try:
        async for event in stream:
            started = started or event["type"] == "RUN_STARTED"
            summary.see(event)
            if event["type"] in TERMINAL:
                await _record_segment(run, summary, event)
            yield event
    except Exception:
        log.exception("segment failed", extra={"thread_id": run.thread_id})
        if not started:
            yield agui.run_started(run)
        error = agui.run_error("agent-freeduet failed on this turn. Send it again; if it keeps failing, check its log.")
        if not summary.recorded:
            await _record_segment(run, summary, error)
        yield error


@app.post("/")
async def run_agent(request: Request):
    try:
        run = agui.parse_run_input(await request.json())
    except ValueError as error:  # also covers a body that is not JSON
        return JSONResponse({"error": str(error) or "invalid body"}, status_code=400)
    return StreamingResponse(
        agui.sse(_events(run), agui.KEEPALIVE_SECONDS),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


def claude_text_runner(module):
    """The `run_claude_text` handed to server_calls: the person's Claude Code login, locked down
    with no tools at all; a plain failure becomes the module's EngineUnavailable."""

    async def run_claude_text(
        system: str, prompt: str, model: str | None = None, effort: str | None = None, timeout: float | None = None
    ) -> str:
        longer = {} if timeout is None else {"timeout": timeout}  # D449: the skill check waits longer
        try:
            return await claude_cli.run_text(system or "", prompt, model, effort=effort, **longer)
        except claude_cli.TextCallFailed as error:
            raise module.EngineUnavailable(str(error)) from None

    return run_claude_text


def _resolve_secret(reference: str) -> str | None:
    """The key a free `openai-compatible` entry names (D109): `file:` or `env:` as the loader's `parse_secret_ref` allows, read
    with the same refusals as a member's key (compatible_engine.read_key). Never raises, never says what it read."""
    from .compatible_engine import read_key

    return read_key(reference, os.environ)


def mount_server_calls(target: FastAPI, module_name: str = SERVER_CALLS_MODULE) -> bool:
    """Mount stream B's `/v1/messages` router when its module exists. A module that exists but
    fails to import is an error, not a silent absence."""
    if importlib.util.find_spec(module_name) is None:
        return False
    module = importlib.import_module(module_name)
    runtime = module.configure(run_claude_text=claude_text_runner(module))
    # D109: a free `openai-compatible` entry keeps its key in a file the Engines page wrote; the light assistants read it here.
    if getattr(runtime, "resolve_secret", False) is None:
        runtime.resolve_secret = _resolve_secret
    # D238: the server's own short calls (the reviewer, titles, routing) do not start an engine the breaker already holds.
    if hasattr(runtime, "engine_hold"):
        runtime.engine_hold = _engine_hold
    # D287: a paid light assistant asks the spend ledger before a call and writes the call's cost down after it.
    if hasattr(runtime, "paid_hold"):
        runtime.paid_hold = _paid_hold
        runtime.paid_record = _paid_record
    target.include_router(module.router)
    return True


mount_server_calls(app)
