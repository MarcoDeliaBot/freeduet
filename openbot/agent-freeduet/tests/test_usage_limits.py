"""D375. The plan's five-hour and weekly use, read from `rate_limit_event`: reduced to an allowlist, kept per engine, served, named in the timing line."""

import json

from freeduet import usage_counter
from helpers import MANAGED_TOKEN
from freeduet.stream_json import StreamParser, reduce_rate_limit

AUTH = {"x-openbot-agent-token": MANAGED_TOKEN}
MARKER = "PRIVATE-" + "marker-" + "9"


def line(info):
    return json.dumps({"type": "rate_limit_event", "rate_limit_info": info})


def test_unified_windows_are_reduced_and_unknown_fields_dropped():
    parser = StreamParser()
    parser.feed(line({
        "status": "allowed", "rateLimitType": "five_hour", "resetsAt": 1794722400, "isUsingOverage": False, "utilization": 0.09,
        "extra": MARKER, "unifiedWindows": {
            "five_hour": {"utilization": 0.09, "resetsAt": 1794722400, "note": MARKER},
            "seven_day": {"utilization": 0.15, "resetsAt": 1795000000},
            "bad name!": {"utilization": 0.5}, "odd": {"utilization": 7, "resetsAt": "soon"},
        },
    }))
    assert parser.rate_limit == {
        "status": "allowed", "type": "five_hour", "resets_at": 1794722400.0, "utilization": 0.09, "using_overage": False,
        "windows": [
            {"name": "five_hour", "utilization": 0.09, "resets_at": 1794722400.0},
            {"name": "seven_day", "utilization": 0.15, "resets_at": 1795000000.0},
        ],
    }
    assert MARKER not in json.dumps(parser.rate_limit)


def test_long_strings_and_out_of_range_numbers_are_dropped():
    assert reduce_rate_limit({"status": "x" * 200, "utilization": 15, "resetsAt": True}) is None
    assert reduce_rate_limit({"status": "allowed_warning", "utilization": -0.1}) == {"status": "allowed_warning"}


def test_a_rejected_event_still_sets_the_refusal():
    parser = StreamParser()
    parser.feed(line({"status": "rejected", "resetsAt": 4102444800, "rateLimitType": "five_hour", "isUsingOverage": False}))
    assert parser.limit_refused and parser.limit_resets_at == 4102444800.0
    assert parser.rate_limit["status"] == "rejected"


def test_the_timing_names_fields_never_values():
    parser = StreamParser()
    parser.feed(line({"status": "allowed", "resetsAt": 1794722400, "secret": MARKER, "unifiedWindows": {"five_hour": {"utilization": 0.4}}}))
    names = parser.timing(0.0)["limit_fields"]
    assert {"status", "resetsAt", "secret", "unifiedWindows.five_hour.utilization"} <= set(names)
    assert MARKER not in json.dumps(parser.timing(0.0)) .replace('"secret"', "")
    assert "0.4" not in json.dumps(names) and "1794722400" not in json.dumps(names)


def test_the_latest_reading_per_engine_is_served(client):
    usage_counter._limits.clear()
    usage_counter.note_limit("claude-code", {"status": "allowed", "windows": [{"name": "five_hour", "utilization": 0.1}]}, at=1000.0)
    usage_counter.note_limit("claude-code", {"status": "allowed", "windows": [{"name": "five_hour", "utilization": 0.2}]}, at=2000.0)
    usage_counter.note_limit("other", None)
    try:
        body = client.get("/engines/usage", headers=AUTH).json()
        assert body["limits"] == [{"engine": "claude-code", "status": "allowed", "windows": [{"name": "five_hour", "utilization": 0.2}], "seen_at": 2000.0}]
    finally:
        usage_counter._limits.clear()
