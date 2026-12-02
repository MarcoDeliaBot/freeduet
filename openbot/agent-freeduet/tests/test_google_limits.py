"""D280: Google's limits are limits, not credits; a turn too big for Live passes on; a changed engine starts clean.

Runs against fake servers of these tests' own on 127.0.0.1 (an OpenAI-format server and a Live WebSocket server). No real Google
service is asked and no real key is used. The 429 body below is the one Google answered on 30 November 2026 (Gemini 3.8 Flash, free
tier), with the long text shortened where it adds nothing. NOT run here: a real Google answer.
"""

from __future__ import annotations

import asyncio
import json
from datetime import UTC, datetime, timedelta

import httpx
import pytest

from freeduet import engine_panel as panel, gemini_live, google_limits
from freeduet.app import app
from freeduet.engine_state import EngineState
from freeduet.failure_classifier import CREDITS, RATE_LIMIT, REJECTED, USAGE_LIMIT, Failure, classify_failure
from freeduet.system_role_proxy import SystemRoleProxy
from gateway_support import chain
from helpers import MANAGED_TOKEN
from test_compatible_engine_chain import posted, said
from test_engine_panel import AUTH, data  # noqa: F401 - the fixture of the page's tests
from test_live_engine import CLI_HEADERS, Close, FakeLive, Rig, calls, request, run, turn_requests, words, done
from test_openai_format import Upstream, messages_request

SHORT = "You exceeded your current quota, please check your plan and billing details."  # a close reason holds 123 bytes at most
NOW = datetime(2026, 11, 30, 6, 0, tzinfo=UTC)
QUOTA_SENTENCE = (
    "You exceeded your current quota, please check your plan and billing details. For more information on this error, head to: "
    "https://ai.google.dev/gemini-api/docs/rate-limits. To monitor your current usage, head to: https://ai.dev/rate-limit. "
    "* Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 20, model: gemini-3.8-flash"
)


def google_429(quota_id="GenerateRequestsPerDayPerProjectPerModel-FreeTier", value="20", delay="10926s") -> str:
    details = [{
        "@type": "type.googleapis.com/google.rpc.QuotaFailure",
        "violations": [{
            "quotaMetric": "generativelanguage.googleapis.com/generate_content_free_tier_requests", "quotaId": quota_id,
            "quotaDimensions": {"location": "global", "model": "gemini-3.8-flash"}, "quotaValue": value,
        }],
    }]
    if delay:
        details.append({"@type": "type.googleapis.com/google.rpc.RetryInfo", "retryDelay": delay})
    return json.dumps([{"error": {"code": 429, "message": QUOTA_SENTENCE, "status": "RESOURCE_EXHAUSTED", "details": details}}])


async def hop_answer(body: str, *, google: bool):
    """What the CLI is given when the OpenAI-format upstream answers 429 with `body`."""
    async with Upstream((429, [body])) as up:
        async with SystemRoleProxy(up.url, openai_format=True, pinned_model="gemini-3.8-flash", google_limits=google) as hop:
            async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
                response = await client.post(f"{hop.url}/v1/messages", json=messages_request(), headers=CLI_HEADERS)
    return response.status_code, response.json()


def read(status, body) -> Failure:
    """The classifier's reading of the CLI's own words for that answer, as the breaker gets them."""
    return classify_failure(f"API Error: {status} {json.dumps(body)}", status=status, now=NOW)


# ── Google's 429 ─────────────────────────────────────────────────────────────────────────────────


def test_googles_daily_free_tier_429_is_a_usage_limit_until_its_retry_delay_and_never_credits():
    status, body = asyncio.run(hop_answer(google_429(), google=True))
    assert status == 429 and body["error"]["type"] == "rate_limit_error"
    failure = read(status, body)
    assert failure.kind == USAGE_LIMIT and failure.kind != CREDITS
    assert failure.retry_at == NOW + timedelta(seconds=10926)  # 3 h 2 m: the RetryInfo of Google's answer
    assert "billing" not in body["error"]["message"] and "exceeded your current quota" not in body["error"]["message"].lower()


def test_a_per_minute_429_is_a_short_rate_limit_with_its_delay():
    status, body = asyncio.run(hop_answer(google_429("GenerateContentInputTokensPerModelPerMinute-FreeTier", "250000", "37s"), google=True))
    failure = read(status, body)
    assert status == 429 and failure.kind == RATE_LIMIT
    assert failure.retry_at == NOW + timedelta(seconds=37)


@pytest.mark.parametrize("raw", ["not json", "{}", json.dumps({"error": {"message": QUOTA_SENTENCE}}), json.dumps([{"error": {"message": QUOTA_SENTENCE}}])])
def test_a_google_429_with_no_details_is_a_rate_limit_whatever_its_words_say(raw):
    status, body = asyncio.run(hop_answer(raw, google=True))
    assert status == 429 and read(status, body).kind == RATE_LIMIT


def test_the_same_words_from_another_host_still_read_as_credits():
    # Guard of unchanged behaviour: OpenAI says "exceeded your current quota" for an account with no balance.
    status, body = asyncio.run(hop_answer(google_429(), google=False))
    assert status == 429 and read(status, body).kind == CREDITS
    assert classify_failure(QUOTA_SENTENCE, status=429, now=NOW).kind == CREDITS


def test_the_delay_words_are_read_back_by_the_classifier_for_every_size():
    for seconds, said_as in ((37, "37s"), (90, "1m 30s"), (10926, "3h 2m 6s"), (3 * 86400 + 5, "3d 5s")):
        assert google_limits.duration_words(seconds) == said_as
        text = f"Try again in {said_as}."
        assert classify_failure("rate limit. " + text, status=429, now=NOW).retry_at == NOW + timedelta(seconds=seconds)
    assert google_limits.duration_words(None) is None and google_limits.duration_words(40 * 86400) is None


# ── Live: a turn too big ─────────────────────────────────────────────────────────────────────────


def test_an_oversized_turn_is_not_sent_to_google_and_is_a_rejected_request_not_a_limit():
    big = request([{"role": "user", "content": "x" * 250_000}])  # about 71,000 tokens: the size that was refused at once

    async def go():
        async with FakeLive(words("never") + done()) as live, Rig(live) as rig:
            response = await rig.client.post(f"{rig.hop.url}/v1/messages", json=big, headers=CLI_HEADERS)
            return response.status_code, response.json(), len(live.connections)

    status, body, connections = run(go())
    assert (status, body["error"]["type"]) == (400, "invalid_request_error") and connections == 0  # nothing was opened
    assert read(status, body).kind == REJECTED


def test_a_turn_under_the_limit_is_sent_as_before():
    async def go():
        async with FakeLive(words("It is 22:30.") + done()) as live, Rig(live) as rig:
            status, text, _ = await rig.post(request([{"role": "user", "content": "x" * 100_000}]))  # about 29,000 tokens: it was answered
            return status, text

    status, text = run(go())
    assert status == 200 and "It is 22:30." in text


def test_the_limit_is_60000_for_the_free_tiers_65000_a_minute_and_is_configurable():
    assert gemini_live.LIVE_INPUT_TOKEN_LIMITS == {"gemini-3.8-live": 60_000}
    hub = gemini_live.LiveHub("https://example.invalid/v1beta/openai", "gemini-3.8-live", max_input_tokens=10)
    assert hub._max_input == 10
    assert gemini_live.LiveHub("https://example.invalid/v1beta/openai", "gemini-3.8-live")._max_input == 60_000
    assert gemini_live.LiveHub("https://example.invalid/v1beta/openai", "another-live")._max_input is None


@pytest.mark.parametrize("close", [Close(1011, SHORT), Close(1008, SHORT), Close(1013, "Quota exceeded for this model")])
def test_google_closing_a_new_session_with_its_quota_text_is_a_rejected_request_never_credits(close):
    async def go():
        async with FakeLive(close) as live, Rig(live) as rig:
            response = await rig.client.post(f"{rig.hop.url}/v1/messages", json=request(), headers=CLI_HEADERS)
            return response.status_code, response.json()

    status, body = run(go())
    assert (status, body["error"]["type"]) == (400, "invalid_request_error")
    failure = read(status, body)
    assert failure.kind == REJECTED and "quota" not in body["error"]["message"].lower()


def test_a_limit_in_the_middle_of_a_turn_is_a_rate_limit_not_credits():
    first, second, _ = turn_requests()

    async def go():
        script = calls(("c1", "get_time", {"zone": "Europe/Rome"}), prompt=300), Close(1011, SHORT)
        async with FakeLive(*script) as live, Rig(live) as rig:
            await rig.post(first)
            response = await rig.client.post(f"{rig.hop.url}/v1/messages", json=second, headers=CLI_HEADERS)
            return response.status_code, response.json()

    status, body = run(go())
    assert status == 429 and body["error"]["type"] == "rate_limit_error"
    assert read(status, body).kind == RATE_LIMIT


def test_the_test_button_still_says_rate_limited_for_a_quota_close(data, monkeypatch):
    async def go():
        async with FakeLive(Close(1008, "Quota exceeded")) as live:
            monkeypatch.setattr(panel, "_configured", lambda provider_id, environ: (panel.PROVIDERS["google"], live.url, "gemini-3.8-live", "k" * 20))
            return await panel.test_provider("google")

    assert run(go()) == {"ok": False, "code": "rate_limited"}


# ── Live: the router goes on and the breaker is not opened ───────────────────────────────────────


def live_entry():
    return {"format": "gemini-live", "base_url": "https://generativelanguage.googleapis.com/v1beta/openai", "model": "gemini-3.8-live"}


def test_a_live_turn_too_big_moves_to_the_next_engine_and_the_breaker_is_not_opened(client, fake_cli, tmp_path, monkeypatch):
    team = chain(tmp_path, monkeypatch, live_entry(), extra_gateways=("gw2",), chains={"default": ["gw", "gw2"]})
    team.gateways["gw"].plan([{"replay": "gateway_live_too_big.jsonl"}, {"exit": 1}])
    team.gateways["gw2"].plan([{"text": "Done on gw2."}])
    events = posted(client, team)
    assert "Done on gw2." in said(events) and team.gateways["gw"].runs() == 1
    row = team.state.row("gw")
    assert (row.state, row.consecutive_failures, row.last_failure_kind, row.limited_until) == ("ready", 0, None, None)


# ── A changed engine starts clean ────────────────────────────────────────────────────────────────


def lock(state, engine_id):
    ticket = state.begin(engine_id)
    ticket.failure(Failure(CREDITS))


def shown(state, engine_id):
    snap = state._registry.get(engine_id).snapshot()
    return snap.state, snap.consecutive_failures, snap.last_failure_kind


@pytest.fixture
def panel_client(client, data, monkeypatch):  # noqa: F811
    state = EngineState(None)
    app.state.engine_state = state
    panel.save_key("google", "AIza" + "x" * 30)
    panel.save_key("groq", "gsk_" + "y" * 24)
    return client, state


def put(client, provider, **body):
    response = client.put(f"/engines/panel/{provider}", json=body, headers=AUTH)
    assert response.status_code == 200, response.text
    return response


def test_changing_a_cards_model_resets_that_engines_record_and_only_that_one(panel_client):
    client, state = panel_client
    put(client, "google", enabled=True, model="gemini-3.1-flash-lite")
    put(client, "groq", enabled=True, model="llama-3.1-8b-instant")
    lock(state, "google-member"), lock(state, "groq-member")
    assert shown(state, "google-member")[0] == "open" and shown(state, "groq-member")[0] == "open"
    assert shown(state, "google-member")[1:] == (1, "credits")
    put(client, "google", model="gemini-3.8-flash")
    assert shown(state, "google-member") == ("ready", 0, None)
    assert shown(state, "groq-member")[0] == "open"  # an engine whose settings did not change keeps its record


def test_an_apply_that_changes_nothing_keeps_the_record(panel_client):
    client, state = panel_client
    put(client, "google", enabled=True, model="gemini-3.1-flash-lite")
    lock(state, "google-member")
    put(client, "google", enabled=True, model="gemini-3.1-flash-lite")
    assert shown(state, "google-member")[0] == "open"


def test_a_switch_off_and_on_alone_keeps_the_record_but_a_format_change_resets_it(panel_client):
    client, state = panel_client
    put(client, "google", enabled=True, model="gemini-3.8-flash")
    lock(state, "google-member")
    put(client, "google", enabled=False)
    assert shown(state, "google-member")[0] == "open"
    put(client, "google", enabled=True, model="gemini-3.8-live")  # the format becomes gemini-live
    assert shown(state, "google-member") == ("ready", 0, None)


def test_a_reset_makes_a_ticket_still_out_harmless(panel_client):
    client, state = panel_client
    ticket = state.begin("google-member")
    state.reset("google-member")
    assert ticket.failure(Failure(CREDITS)) is False
    assert shown(state, "google-member") == ("ready", 0, None)
