"""D383 (phase 3a): the PUT that stores a plan token (docs/design/connect-your-ai.md, section 12). Tokens are made at run time."""

import uuid

import pytest
from fastapi.testclient import TestClient

from freeduet import connection_store
from freeduet.app import app
from helpers import MANAGED_TOKEN

HEADERS = {"x-openbot-agent-token": MANAGED_TOKEN}
PREFIX = "sk-ant-" + "oat01"


def _plan_token() -> str:
    return PREFIX + "-" + uuid.uuid4().hex + uuid.uuid4().hex


@pytest.fixture
def env(tmp_path, monkeypatch):
    data = tmp_path / "data"
    data.mkdir()
    monkeypatch.setenv("FREEDUET_DATA_DIR", str(data))
    monkeypatch.setenv("FREEDUET_CONNECTIONS_KEY", uuid.uuid4().hex + uuid.uuid4().hex)
    monkeypatch.setenv("MANAGED_AGENT_TOKEN", MANAGED_TOKEN)
    return data


@pytest.fixture
def client(env):
    return TestClient(app)


def test_the_put_writes_then_the_status_shows_connected_and_never_the_token(client):
    token = _plan_token()
    before = client.get("/connections/claude", headers=HEADERS).json()
    assert before["connected"] is False
    response = client.put("/connections/claude", headers=HEADERS, json={"token": token, "expiresAt": 1_900_000_000_000})
    assert response.status_code == 200
    assert response.headers["cache-control"] == "no-store"
    assert sorted(response.json()) == ["connected", "expiresAt", "lastCheckedAt", "provider"]
    assert response.json()["connected"] is True and response.json()["expiresAt"] == 1_900_000_000_000
    assert token not in response.text
    after = client.get("/connections/claude", headers=HEADERS)
    assert after.json()["connected"] is True and token not in after.text
    assert connection_store._open("claude")["token"] == token


@pytest.mark.parametrize(
    "body",
    [
        {"token": "sk-ant-" + "api03-" + "x" * 40},
        {"token": ""},
        {"token": 5},
        {},
        [],
        {"token": PREFIX + "x" * 5000},

        {"token": PREFIX + "-abc", "expiresAt": "soon"},
        {"token": PREFIX + "-abc", "expiresAt": -1},
        {"token": PREFIX + "-abc", "expiresAt": True},
    ],
)
def test_a_wrong_shape_is_refused_and_nothing_is_stored(client, body):
    response = client.put("/connections/claude", headers=HEADERS, json=body)
    assert response.status_code == 400
    assert response.json()["error"] in ("not_a_plan_token", "bad_body")
    assert client.get("/connections/claude", headers=HEADERS).json()["connected"] is False


def test_a_body_that_is_not_json_or_is_too_big_is_refused(client):
    assert client.put("/connections/claude", headers=HEADERS, content=b"not json").status_code == 400
    big = b'{"token": "' + PREFIX.encode() + b"x" * 20000 + b'"}'
    assert client.put("/connections/claude", headers=HEADERS, content=big).status_code == 413


def test_the_put_without_the_server_token_is_refused_and_writes_nothing(client):
    token = _plan_token()
    assert client.put("/connections/claude", json={"token": token}).status_code == 401
    assert client.put("/connections/claude", headers={"x-openbot-agent-token": "wrong"}, json={"token": token}).status_code == 401
    assert client.get("/connections/claude", headers=HEADERS).json()["connected"] is False


def test_an_unknown_provider_and_a_missing_key_are_one_word(client, monkeypatch):
    assert client.put("/connections/other", headers=HEADERS, json={"token": _plan_token()}).status_code == 404
    monkeypatch.delenv("FREEDUET_CONNECTIONS_KEY")
    response = client.put("/connections/claude", headers=HEADERS, json={"token": _plan_token()})
    assert response.status_code == 503 and response.json() == {"error": "not_set_up"}


def test_a_bare_prefix_is_refused(client):
    response = client.put("/connections/claude", headers=HEADERS, json={"token": PREFIX})
    assert response.status_code == 400 and response.json() == {"error": "not_a_plan_token"}
    assert client.get("/connections/claude", headers=HEADERS).json()["connected"] is False


def test_an_oversized_body_is_refused_with_413_before_and_without_a_length(client):
    big = b'{"token": "' + PREFIX.encode() + b"x" * 20000 + b'"}'
    declared = client.put("/connections/claude", headers=HEADERS, content=big)
    assert declared.status_code == 413 and declared.json() == {"error": "too_large"}

    def chunks():
        yield big[:10000]
        yield big[10000:]

    streamed = client.put("/connections/claude", headers=HEADERS, content=chunks())
    assert streamed.status_code == 413 and streamed.json() == {"error": "too_large"}
    assert client.get("/connections/claude", headers=HEADERS).json()["connected"] is False
