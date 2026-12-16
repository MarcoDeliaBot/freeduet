"""D287: a paid engine end to end. The person's own API credits, a monthly limit that really stops.

What is real here: the router, the Claude Code engine over its fake CLI, the paid `CompatibleEngine`, the loopback hop with its meter,
the price table (a file of this test's own, at the host of the fake provider), the spend ledger and its file. What is made up: the
provider (a fake OpenAI-format server on 127.0.0.1 of this test's own), its usage numbers, the prices, the key (built at run time) and
the CLI, which is a small script that sends one request to the hop, as the real CLI does, and then plays a plan. No real provider, key
or network address is used.
"""

from __future__ import annotations

import asyncio
import json
import sys
from decimal import Decimal
from pathlib import Path

import pytest

from freeduet import compatible_engine, engine_prices, segment
from freeduet.app import app
from freeduet.claude_engine import ClaudeEngine
from freeduet.compatible_engine import CompatibleEngine
from freeduet.engine_router import Router
from freeduet.engine_state import EngineState
from freeduet import engines as engines_mod
from freeduet.engines import ordered_chain, parse_engines
from freeduet.ledger import Ledger
from fake_engines import NOW
from helpers import SETTLE_NEVER, post_run, run_body, standing
from wrapper_support import write_wrapper
from test_openai_format import Upstream, chunk

TESTS = Path(__file__).parent
KEY = "canary-" + "d287-paid-" + "9e41c07ab3d2"  # built at run time, never one literal
KEY_ENV = "FREEDUET_TEST_D287_KEY"
HOST_URL = "http://127.0.0.1"
ASK = [standing(), {"id": "u1", "role": "user", "content": "Say hello."}]

#: A CLI that does what the real one does first: one POST /v1/messages to the address it was given, with the key as bearer token.
POSTER = """\
import json, os, sys, urllib.request
STATE, FAKE = {state!r}, {fake!r}
if sys.argv[1:2] not in (["--version"], ["auth"]):
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({{}}))
    request = urllib.request.Request(
        os.environ["ANTHROPIC_BASE_URL"] + "/v1/messages",
        data=json.dumps({{"model": "x", "max_tokens": 10, "stream": True, "messages": [{{"role": "user", "content": "hi"}}]}}).encode(),
        headers={{"content-type": "application/json", "authorization": "Bearer " + os.environ["ANTHROPIC_AUTH_TOKEN"]}},
    )
    try:
        opener.open(request, timeout=10).read()
    except Exception:
        pass
os.environ["FAKE_CLAUDE_DIR"] = STATE
if os.name == "nt":  # D293: os.execv on Windows returns at once, with the arguments joined and no exit code
    import subprocess
    sys.exit(subprocess.call([sys.executable, FAKE, *sys.argv[1:]]))
os.execv(sys.executable, [sys.executable, FAKE, *sys.argv[1:]])
"""

PRICE = {"input": "1", "cached_input": "0.5", "cache_write": None, "output": "2", "source": "https://prices.example.test/page", "read_on": "2026-12-02"}


def usage(prompt=200_000, completion=100_000, cached=50_000) -> dict:
    """The provider's own numbers. At the test table's prices: (150000 * 1 + 50000 * 0.5 + 100000 * 2) / 1e6 = 0.375 USD."""
    return {"prompt_tokens": prompt, "completion_tokens": completion, "total_tokens": prompt + completion,
            "prompt_tokens_details": {"cached_tokens": cached}}


def reply(numbers=None):
    return (200, [chunk({"role": "assistant", "content": "Hello from the paid provider."}), chunk({}, "stop", numbers), "data: [DONE]\n\n"])


class Paid:
    def __init__(self, router, state, ledger, path, dir_, upstream):
        self.router, self.state, self.ledger, self.path, self.dir, self.up = router, state, ledger, path, dir_, upstream

    def row(self, key="gw"):
        return next(row for row in self.state.snapshot().as_json()["engines"] if row["id"] == key)

    def runs(self) -> int:
        counter = self.dir / "count"
        return int(counter.read_text(encoding="utf-8")) if counter.exists() else 0

    def plan(self, *plans):
        (self.dir / "plans.json").write_text(json.dumps(list(plans)))


def build(tmp_path, monkeypatch, up, *, model="m1", chain_ids=("claude-code", "gw"), own_order=False, pin=None, monthly=10, daily=5, clock=None):
    monkeypatch.setenv(KEY_ENV, KEY)
    table = tmp_path / "prices.json"
    table.write_text(json.dumps({"currency": "USD", "rows": [{"host": "127.0.0.1", "model": "m1", **PRICE}]}))
    monkeypatch.setattr(engine_prices, "PRICES_FILE", table)
    engine_prices.forget()
    data = {
        "engines": {
            "claude-code": {"kind": "cli", "command": "claude", "billing": "subscription", "tier": "A", "enabled": True},
            "gw": {"kind": "anthropic-compatible", "base_url": up.url, "format": "openai", "credential_secret_ref": f"env:{KEY_ENV}",
                   "billing": "metered", "model": model, "enabled": True},
        },
        "chains": {"default": list(chain_ids), "freeduet": list(chain_ids)},
        "metered": {"enabled": True, "currency": "USD", "daily_cap": daily, "monthly_cap": monthly, "enforce": "ledger"},
    }
    if own_order:
        data["own_order"] = ["freeduet"]
    if pin:
        data["switching"] = {"freeduet": {"pin": pin}}
    config = parse_engines(data)
    state_dir = tmp_path / "fake-gw"
    state_dir.mkdir()
    script = tmp_path / "poster.py"
    script.write_text(POSTER.format(state=str(state_dir), fake=str(TESTS / "fake_claude.py")))
    wrapper = write_wrapper(tmp_path / "cli-gw", script)
    adapters = {"claude-code": ClaudeEngine(key="claude-code", label="Claude Code")}
    built = compatible_engine.adapters_from_config(config)
    if "gw" in built:
        adapters["gw"] = CompatibleEngine(config.engines["gw"], config, binary=str(wrapper))
    path = tmp_path / "ledger" / "engine-ledger.json"
    ledger = Ledger(path, now=clock)
    state = EngineState(None, now=NOW)
    router = Router(state, adapters, config, ledger=ledger)
    return Paid(router, state, ledger, path, state_dir, up)


def go(client, team, run_id="run-1"):
    app.state.engine_router, app.state.engine_state = team.router, team.state
    return post_run(client, run_body(ASK, run_id=run_id))[0]


def said(events) -> str:
    return "".join(event["delta"] for event in events if event["type"] == "TEXT_MESSAGE_CONTENT")


@pytest.fixture(autouse=True)
def _settle(monkeypatch):
    monkeypatch.setattr(segment, "SETTLE_SECONDS", SETTLE_NEVER)
    yield
    engine_prices.forget()


# The router runs in the test client's own loop, and the fake provider must run in a loop that stays alive while it does. So the
# provider runs on its own thread with its own loop for the length of each test.
import threading


class Provider:
    """A fake OpenAI-format provider on a thread of its own; `script` is the list of replies, one per request."""

    def __init__(self, *script):
        self.up = Upstream(*script)
        self.loop = asyncio.new_event_loop()
        self.thread = threading.Thread(target=self.loop.run_forever, daemon=True)

    def __enter__(self):
        self.thread.start()
        asyncio.run_coroutine_threadsafe(self.up.__aenter__(), self.loop).result(10)
        return self.up

    def __exit__(self, *_):
        asyncio.run_coroutine_threadsafe(self.up.__aexit__(), self.loop).result(10)
        self.loop.call_soon_threadsafe(self.loop.stop)
        self.thread.join(5)


# ── The ledger adds each turn's computed cost ────────────────────────────────────────────────────


def test_each_turn_of_a_paid_engine_adds_the_cost_worked_out_from_the_providers_usage_and_the_price(client, fake_cli, tmp_path, monkeypatch):
    with Provider(reply(usage()), reply(usage(100_000, 0, 0))) as up:
        team = build(tmp_path, monkeypatch, up, chain_ids=("gw",), pin="gw")
        go(client, team, "run-1")
        first = team.row()["spend"]["month"]["engine"]
        assert (first["turns"], first["input_tokens"], first["output_tokens"], first["cost_unknown_turns"]) == (1, 200_000, 100_000, 0)
        assert Decimal(str(first["cost"])) == Decimal("0.375")
        go(client, team, "run-2")
        second = team.row()["spend"]["month"]
        assert second["engine"]["turns"] == 2 and Decimal(str(second["spent"])) == Decimal("0.475")  # 0.375 + 100000 * 1 / 1e6
        assert second["engine"]["input_tokens"] == 300_000
    sent = up.requests[0]
    assert sent[2]["model"] == "m1" and sent[2]["stream_options"] == {"include_usage": True}
    assert sent[1]["authorization"] == f"Bearer {KEY}"  # the key goes to the provider, and only there


def test_the_ledger_file_holds_numbers_only_never_the_key_a_text_or_a_path(client, fake_cli, tmp_path, monkeypatch):
    with Provider(reply(usage())) as up:
        team = build(tmp_path, monkeypatch, up, chain_ids=("gw",), pin="gw")
        go(client, team)
    written = team.path.read_text(encoding="utf-8")
    document = json.loads(written)
    assert set(document["turns"][0]) == {"at", "engine", "input_tokens", "output_tokens", "cost"} and document["turns"][0]["cost"] == "0.375"
    for private in (KEY, "Hello from the paid provider", "Say hello", "freeduet", str(tmp_path)):
        assert private not in written


# ── At the cap the engine is held and the chain moves on ─────────────────────────────────────────


def test_at_the_monthly_limit_the_paid_engine_is_not_started_again_and_the_chain_moves_on_to_the_login(client, fake_cli, tmp_path, monkeypatch):
    # The person confirmed their own order for this member (D115): the paid engine first, Claude Code second.
    with Provider(reply(usage()), reply(usage())) as up:
        team = build(tmp_path, monkeypatch, up, chain_ids=("gw", "claude-code"), own_order=True, monthly=0.5, daily=5)
        go(client, team, "run-1")  # 0.375 spent: under the limit of 0.5
        go(client, team, "run-2")  # 0.75 spent: the turn that crosses the limit finishes and counts
        assert team.runs() == 2 and len(up.requests) == 2
        fake_cli.plan([{"text": "Claude Code answered."}])
        third = go(client, team, "run-3")
        assert said(third).endswith("Claude Code answered.")
        assert team.runs() == 2 and len(up.requests) == 2  # held: not started, not asked
        row = team.row()
        assert row["spend"]["held"] == "monthly" and row["available"] is False
        assert "monthly limit" in row["refusal"] and "0.50 USD" in row["refusal"]
        assert Decimal(str(row["spend"]["month"]["spent"])) == Decimal("0.75")


def test_a_pinned_member_stops_at_the_limit_and_says_so_it_never_falls_to_another_engine(client, fake_cli, tmp_path, monkeypatch):
    with Provider(reply(usage())) as up:
        team = build(tmp_path, monkeypatch, up, chain_ids=("claude-code", "gw"), pin="gw", monthly=0.3, daily=5)
        go(client, team, "run-1")
        stopped = go(client, team, "run-2")
        assert stopped[-1]["type"] == "RUN_ERROR" and "monthly limit" in stopped[-1]["message"]
        assert len(up.requests) == 1 and not (fake_cli.dir / 'count').exists()  # Claude Code was never started


def test_a_provider_answer_without_usage_is_counted_at_the_most_it_could_cost_so_nothing_locks_for_a_month(client, fake_cli, tmp_path, monkeypatch):
    # D287 review: a request that returned no usage is counted at its bound (its whole prompt at the input price and every output token its
    # `max_tokens` allowed), never zero and never "unknown until the 1st of the month". The fake CLI's request has max_tokens 10.
    with Provider(reply(None)) as up:
        team = build(tmp_path, monkeypatch, up, chain_ids=("gw", "claude-code"), own_order=True)
        go(client, team, "run-1")
        row = team.row()
        assert row["spend"]["month"]["engine"]["cost_unknown_turns"] == 0 and row["spend"]["held"] is None
        spent = Decimal(str(row["spend"]["month"]["spent"]))
        assert Decimal("0.00002") <= spent < Decimal("0.001")  # 10 output tokens at 2 USD per million plus about 150 bytes at 1 USD


# ── A model with no price never runs ─────────────────────────────────────────────────────────────


def test_a_model_with_no_price_is_refused_before_it_runs_nothing_is_sent_to_the_provider(client, fake_cli, tmp_path, monkeypatch):
    with Provider(reply(usage())) as up:
        team = build(tmp_path, monkeypatch, up, model="no-such-model", chain_ids=("gw",), pin="gw")
        assert "gw" not in team.router.adapters  # no adapter: nothing can start it
        events = go(client, team)
        assert events[-1]["type"] == "RUN_ERROR" and "no price" in events[-1]["message"]
        assert up.requests == [] and not team.path.exists()
        assert "no price" in team.row()["refusal"]


# ── The order: a paid engine is never before a login or a free engine without the person's own order ─


def test_a_paid_engine_is_after_the_logins_and_free_engines_whatever_order_the_file_writes(tmp_path, monkeypatch):
    monkeypatch.setenv(KEY_ENV, KEY)
    table = tmp_path / "prices.json"
    table.write_text(json.dumps({"currency": "USD", "rows": [{"host": "127.0.0.1", "model": "m1", **PRICE}]}))
    monkeypatch.setattr(engine_prices, "PRICES_FILE", table)
    engine_prices.forget()
    entry = {"kind": "anthropic-compatible", "format": "openai", "credential_secret_ref": f"env:{KEY_ENV}", "model": "m1", "enabled": True}
    engines = {
        "paid": {**entry, "base_url": "http://127.0.0.1:1", "billing": "metered"},
        "free": {**entry, "base_url": "http://127.0.0.1:2", "billing": "free", "tier": "C"},
        "login": {"kind": "cli", "command": "claude", "billing": "subscription", "tier": "A", "enabled": True},
    }
    metered = {"enabled": True, "currency": "USD", "daily_cap": 1, "monthly_cap": 9, "enforce": "ledger"}
    for order in (["paid", "free", "login"], ["free", "paid", "login"], ["login", "paid", "free"]):
        config = parse_engines({"engines": engines, "chains": {"default": order, "chef": order}, "metered": metered})
        assert [e.id for e in ordered_chain("chef", config)] == ["login", "free", "paid"], order
    # Only the person's own, confirmed order (`own_order`) keeps a paid engine first.
    config = parse_engines({"engines": engines, "chains": {"default": ["login"], "chef": ["paid", "login"]}, "metered": metered, "own_order": ["chef"]})
    assert [e.id for e in ordered_chain("chef", config)] == ["paid", "login"]


# ── The light assistants: the same limits, the same ledger, always after the logins and the free engines ──

import httpx

from freeduet import server_calls as aux
from freeduet.assistants import AssistantClient
from freeduet.server_calls import TextRequest


def assistants_config(monthly=10, extra_free=True):
    engines = {
        "login": {"kind": "cli", "command": "claude", "billing": "subscription", "tier": "A", "enabled": True},
        "paid": {"kind": "openai-compatible", "base_url": "https://api.z.ai/api/paas/v4", "billing": "metered", "model": "glm-4.5-air", "tier": "C",
                 "credential_secret_ref": "env:K_D287", "enabled": True},
    }
    chain = ["paid"]
    if extra_free:
        engines["free"] = {"kind": "openai-compatible", "base_url": "https://api.groq.com/openai/v1", "billing": "free", "model": "x", "tier": "C", "enabled": True}
        chain = ["paid", "free"]  # the file lists the paid one first
    return parse_engines({
        "engines": engines, "chains": {"default": ["login"]}, "assistants": {"enabled": True, "chain": chain},
        "metered": {"enabled": True, "currency": "USD", "daily_cap": 1, "monthly_cap": monthly, "enforce": "ledger"},
    })


def test_a_paid_assistant_is_planned_last_after_the_logins_and_the_free_engines_whatever_order_the_file_lists():
    config = assistants_config()
    planned = [e.id for e in aux.plan(aux.Purpose.TITLE, config)]
    assert planned.index("login") < planned.index("free") < planned.index("paid")  # D385: the logins first and planned[-1] == "paid"


def make_runtime(config, replies, *, hold=None, record=None):
    seen = []

    def handler(request: httpx.Request):
        seen.append(json.loads(request.content))
        status, body = replies.pop(0)
        return httpx.Response(status, json=body)

    runtime = aux.AuxRuntime(
        engines=config, assistant=AssistantClient(transport=httpx.MockTransport(handler)),
        resolve_secret=lambda ref: KEY, paid_hold=hold, paid_record=record,
    )
    return runtime, seen


def good(prompt=1000, completion=500, cached=200):
    return (200, {"choices": [{"message": {"content": "Hello."}}], "usage": {
        "prompt_tokens": prompt, "completion_tokens": completion, "total_tokens": prompt + completion,
        "prompt_tokens_details": {"cached_tokens": cached}}})


def paid_request():
    return TextRequest(model="x", system="s", messages=(("user", "hi"),), max_tokens=50)


def test_a_paid_assistant_call_writes_its_cost_down_with_the_usage_the_provider_returned():
    config, recorded = assistants_config(), []
    runtime, seen = make_runtime(config, [good()], hold=lambda _id: None, record=lambda engine, used: recorded.append((engine, used)))
    text = asyncio.run(aux._run_engine(runtime, config.engines["paid"], paid_request()))
    assert text == "Hello." and "stream_options" not in seen[0]
    (engine, used), = recorded
    # glm-4.5-air: input 0.2, cached 0.03, output 1.1 per million: (800 * 0.2 + 200 * 0.03 + 500 * 1.1) / 1e6 = 0.000716
    assert engine == "paid" and (used.input_tokens, used.output_tokens) == (1000, 500) and used.cost == Decimal("0.000716") and used.currency == "USD"


def test_a_paid_assistant_the_ledger_holds_is_not_called_at_all():
    config, recorded = assistants_config(), []
    runtime, seen = make_runtime(config, [good()], hold=lambda _id: "paid reached the monthly limit you set (10.00 USD).", record=lambda *a: recorded.append(a))
    with pytest.raises(aux.EngineUnavailable) as caught:
        asyncio.run(aux._run_engine(runtime, config.engines["paid"], paid_request()))
    assert "monthly limit" in str(caught.value) and seen == [] and recorded == []


def test_a_paid_assistant_with_no_ledger_wired_is_refused_as_before_and_nothing_is_sent():
    config = assistants_config()
    runtime, seen = make_runtime(config, [good()])
    with pytest.raises(aux.EngineUnavailable):
        asyncio.run(aux._run_engine(runtime, config.engines["paid"], paid_request()))
    assert seen == []


def test_a_paid_assistant_answer_with_no_usage_is_recorded_at_its_bound_never_zero_and_never_unknown():
    config, recorded = assistants_config(), []
    runtime, _ = make_runtime(config, [(200, {"choices": [{"message": {"content": "Hello."}}]})], hold=lambda _id: None, record=lambda e, u: recorded.append(u))
    asyncio.run(aux._run_engine(runtime, config.engines["paid"], paid_request()))
    assert recorded[0].cost is not None and recorded[0].cost > 0  # D287 review: its bound (prompt bytes + max_tokens, priced), so nothing locks


def test_a_paid_assistant_that_failed_before_it_was_billed_records_nothing_and_one_that_timed_out_after_sending_is_counted_at_its_bound():
    config, recorded = assistants_config(), []
    runtime, _ = make_runtime(config, [(401, {"error": "bad"})], hold=lambda _id: None, record=lambda e, u: recorded.append(u))
    with pytest.raises(Exception):
        asyncio.run(aux._run_engine(runtime, config.engines["paid"], paid_request()))
    assert recorded == [None]  # refused: nothing billed, so no turn

    def slow(request):
        raise httpx.ReadTimeout("slow", request=request)

    recorded.clear()
    runtime = aux.AuxRuntime(engines=config, assistant=AssistantClient(transport=httpx.MockTransport(slow)), resolve_secret=lambda ref: KEY,
                             paid_hold=lambda _id: None, paid_record=lambda e, u: recorded.append(u))
    with pytest.raises(Exception):
        asyncio.run(aux._run_engine(runtime, config.engines["paid"], paid_request()))
    assert recorded[0] is not None and recorded[0].cost is not None and recorded[0].cost > 0  # it may have been billed: counted at the most it could cost


# ── D287 review: an old hand-written paid entry is live after the upgrade, so the start says so ───────────────


def test_each_live_paid_engine_is_named_in_the_log_once_at_start(tmp_path, monkeypatch, caplog):
    from freeduet import engine_router

    monkeypatch.setattr(engine_router, "_ANNOUNCED_PAID", set())
    with Provider(reply(usage())) as up:
        with caplog.at_level("WARNING", logger="freeduet.engine_router"):
            build(tmp_path, monkeypatch, up)
            # a router rebuilt by a card change does not repeat the line
            monkeypatch.setattr(engine_router, "_ANNOUNCED_PAID", engine_router._ANNOUNCED_PAID)
            second = tmp_path / "second"
            second.mkdir()
            build(second, monkeypatch, up)
    lines = [r.getMessage() for r in caplog.records if "is live" in r.getMessage()]
    assert len(lines) == 1 and lines[0].startswith("paid engine gw is live") and "10" in lines[0] and "USD" in lines[0]
    assert KEY not in lines[0]


def test_a_paid_engine_the_router_did_not_attach_to_the_ledger_is_never_started(client, fake_cli, tmp_path, monkeypatch):
    with Provider(reply(usage())) as up:
        team = build(tmp_path, monkeypatch, up, chain_ids=("gw",), pin="gw")
        team.router.adapters["gw"]._spend = None  # nothing holds it to the limits
        events = go(client, team)
        assert events[-1]["type"] == "RUN_ERROR" and "not held to your limits" in events[-1]["message"]
        assert up.requests == [] and not (team.dir / "count").exists()  # no CLI started, nothing asked of the provider


def test_a_paid_entry_that_says_gemini_live_is_refused_with_a_plain_sentence():
    # D287 review 2: the Live route has no spend guard and no usage count
    data = {
        "engines": {"live": {"kind": "anthropic-compatible", "base_url": "https://generativelanguage.googleapis.com", "format": "gemini-live",
                             "billing": "metered", "model": sorted(engines_mod.GEMINI_LIVE_MODELS)[0], "enabled": True,
                             "credential_secret_ref": "env:SOME_KEY_NAME"}},
        "metered": {"enabled": True, "currency": "USD", "daily_cap": 1, "monthly_cap": 5, "enforce": "ledger"},
    }
    with pytest.raises(engines_mod.EnginesFileError) as caught:
        parse_engines(data)
    assert "cannot be `billing: metered`" in str(caught.value) and "Live session" in str(caught.value)
