"""D442: MANAGED_AGENT_TOKEN is also held by other agent containers on this network, so it opens no route by itself.

The routes are read from the app, so a route added later is covered without editing this file.
"""

import json
import logging
import re

import pytest
from starlette.datastructures import URL
from starlette.requests import Request

import freeduet.app as app_module
from freeduet.app import app
from helpers import MANAGED_TOKEN, SERVER_AUTH, SERVER_KEY, parse_sse, run_body, standing

TOKEN_ONLY = {"x-openbot-agent-token": MANAGED_TOKEN}
ROUTES = sorted(
    (method.upper(), re.sub(r"\{[^}]+\}", "x", path))
    for path, operations in app.openapi()["paths"].items()
    for method in operations
    if path != "/health"
)
AGENT_ROUTES = [route for route in ROUTES if not route[1].startswith("/v1/")]


def _run():
    return run_body([standing(), {"id": "u1", "role": "user", "content": "Hi"}])


def test_the_list_read_from_the_app_holds_the_routes_that_matter():
    for route in (("POST", "/"), ("GET", "/engines"), ("PUT", "/engines/masking"), ("PUT", "/connections/x"),
                  ("PUT", "/engines/panel/x/key"), ("PUT", "/learning"), ("POST", "/v1/messages")):
        assert route in ROUTES


@pytest.mark.parametrize(("method", "path"), AGENT_ROUTES)
def test_the_shared_token_alone_opens_no_route(client, fake_cli, method, path):
    for headers in (TOKEN_ONLY, {**TOKEN_ONLY, "x-freeduet-learning-key": "wrong"}, {**TOKEN_ONLY, "x-freeduet-learning-key": ""},
                    {"x-freeduet-learning-key": SERVER_KEY}, {**TOKEN_ONLY, "x-api-key": SERVER_KEY}):
        response = client.request(method, path, headers=headers, json=_run())
        keyless_turn = (method, path) == ("POST", "/") and "x-openbot-agent-token" in headers and not headers.get("x-freeduet-learning-key")
        if keyless_turn:  # D444: said in the chat, and nothing runs.
            assert [event["type"] for event in parse_sse(response.text)[0]] == ["RUN_STARTED", "RUN_ERROR"], headers
        else:
            assert response.status_code == 401, (path, headers)
    assert not (fake_cli.dir / "count").exists()


@pytest.mark.parametrize("configured", [None, "", "   "], ids=["missing", "empty", "blank"])
@pytest.mark.parametrize(("method", "path"), AGENT_ROUTES)
def test_without_a_configured_key_nothing_is_let_in(client, fake_cli, monkeypatch, method, path, configured):
    if configured is None:
        monkeypatch.delenv("FREEDUET_LEARNING_KEY")
    else:
        monkeypatch.setenv("FREEDUET_LEARNING_KEY", configured)
    response = client.request(method, path, headers={**TOKEN_ONLY, "x-freeduet-learning-key": configured or ""})
    assert response.status_code == 401
    assert not (fake_cli.dir / "count").exists()


def test_a_turn_without_a_configured_key_tells_the_person_what_to_do(client, fake_cli, monkeypatch, caplog):
    monkeypatch.delenv("FREEDUET_LEARNING_KEY")
    with caplog.at_level(logging.WARNING, logger="freeduet"):
        response = client.post("/", json=_run(), headers=TOKEN_ONLY)
    events, _ = parse_sse(response.text)
    assert [event["type"] for event in events] == ["RUN_STARTED", "RUN_ERROR"]
    assert "scripts/start.sh" in events[-1]["message"] and "FREEDUET_LEARNING_KEY" in events[-1]["message"]
    assert "FREEDUET_LEARNING_KEY" in caplog.text
    assert not (fake_cli.dir / "count").exists()
    # Without the token there is no such answer.
    assert client.post("/", json=_run()).status_code == 401


def test_a_turn_without_the_key_header_reads_the_same_as_with_no_key_configured(client, fake_cli, monkeypatch, caplog):
    with caplog.at_level(logging.WARNING, logger="freeduet"):
        sent_without = client.post("/", json=_run(), headers=TOKEN_ONLY)
    events, _ = parse_sse(sent_without.text)
    assert [event["type"] for event in events] == ["RUN_STARTED", "RUN_ERROR"]
    assert events[-1]["code"] == "FREEDUET_NO_SERVER_KEY"
    assert SERVER_KEY not in sent_without.text + caplog.text
    # A body that is no turn, and a key that is wrong, stay a bare 401; so does anything without a good token.
    bare = {"error": "unauthorised"}
    for response in (client.post("/", json={}, headers=TOKEN_ONLY),
                     client.post("/", json=_run(), headers={**TOKEN_ONLY, "x-freeduet-learning-key": "wrong"}),
                     client.post("/", json=_run()),
                     client.post("/", json=_run(), headers={"x-openbot-agent-token": "wrong"})):
        assert response.status_code == 401 and response.json() == bare
    assert not (fake_cli.dir / "count").exists()
    # The same words whether or not a key is configured here, so the answer says nothing about which.
    monkeypatch.delenv("FREEDUET_LEARNING_KEY")
    assert parse_sse(client.post("/", json=_run(), headers=TOKEN_ONLY).text)[0][-1]["message"] == events[-1]["message"]


@pytest.mark.parametrize("configured", [True, False], ids=["key configured", "no key"])
def test_a_refused_body_is_read_safely(client, fake_cli, monkeypatch, configured):
    if not configured:
        monkeypatch.delenv("FREEDUET_LEARNING_KEY")
    headers = {**TOKEN_ONLY, "content-type": "application/json"}
    assert client.post("/", content=b"[" * 200_000, headers=headers).status_code == 401
    # A long turn, above what the server inlines of attachments in one run (32 MiB, as base64), is still told what to do.
    long = _run()
    long["messages"] = [{"id": "m1", "role": "user", "content": "a" * (45 * 1024 * 1024)}]
    assert parse_sse(client.post("/", json=long, headers=TOKEN_ONLY).text)[0][-1]["code"] == "FREEDUET_NO_SERVER_KEY"
    # Above the limit, by what the request declares or by what arrives, it is a bare 401.
    monkeypatch.setattr(app_module, "REFUSED_BODY_MAX", 1024, raising=False)
    body = json.dumps({**_run(), "messages": [{"id": "m1", "role": "user", "content": "a" * 2048}]}).encode()
    assert client.post("/", content=body, headers=headers).status_code == 401
    assert client.post("/", content=iter([body[:512], body[512:]]), headers=headers).status_code == 401
    assert client.post("/", json=_run(), headers={**TOKEN_ONLY, "content-length": "999999"}).status_code == 401
    assert not (fake_cli.dir / "count").exists()


def test_with_both_the_turn_still_runs(client, fake_cli):
    fake_cli.plan([{"text": "Hello."}])
    response = client.post("/", json=_run(), headers=SERVER_AUTH)
    assert response.status_code == 200 and "RUN_FINISHED" in response.text


def test_the_local_key_no_longer_opens_the_text_route(client, monkeypatch):
    """.env repeats FREEDUET_LOCAL_KEY as ANTHROPIC_API_KEY, which compose hands to agent-harness and agent-langgraph."""
    monkeypatch.setenv("FREEDUET_LOCAL_KEY", "local-key-the-containers-hold")
    for key in ("local-key-the-containers-hold", MANAGED_TOKEN, ""):
        assert client.post("/v1/messages", json={}, headers={"x-api-key": key}).status_code == 401
    assert client.post("/v1/messages", json={}, headers={"x-api-key": SERVER_KEY}).status_code != 401
    monkeypatch.delenv("FREEDUET_LEARNING_KEY")
    response = client.post("/v1/messages", json={}, headers={"x-api-key": SERVER_KEY})
    assert response.status_code == 401 and "FREEDUET_LEARNING_KEY" in response.json()["error"]["message"]


def test_no_refusal_quotes_a_secret(client, caplog):
    with caplog.at_level(logging.DEBUG):
        said = client.get("/engines", headers={**TOKEN_ONLY, "x-freeduet-learning-key": "offered-value"}).text
    for secret in (SERVER_KEY, MANAGED_TOKEN, "offered-value"):
        assert secret not in said and secret not in caplog.text


FORGED_HOSTS = ["elsewhere/health?", "elsewhere/v1/?", "elsewhere/health#", "agent-freeduet:4230/health?x="]


@pytest.mark.parametrize("host", FORGED_HOSTS)
def test_a_forged_host_header_opens_nothing(client, fake_cli, host):
    for method, path in (("GET", "/engines"), ("PUT", "/engines/masking"), ("POST", "/")):
        # A wrong key, not none: a turn with none is answered in the chat (D444), which is not what this case is about.
        response = client.request(method, path, headers={**TOKEN_ONLY, "x-freeduet-learning-key": "wrong", "host": host}, json=_run())
        assert response.status_code == 401, (host, path)
    assert not (fake_cli.dir / "count").exists()


def test_the_path_compared_is_the_one_routed_not_the_one_in_request_url(client, fake_cli, monkeypatch):
    """A Starlette that lets the Host header into `request.url.path` must not change what the middleware compares."""
    monkeypatch.setattr(Request, "url", property(lambda self: URL("http://elsewhere/health")))
    assert client.get("/engines", headers=TOKEN_ONLY).status_code == 401
    assert client.get("/engines").status_code == 401
