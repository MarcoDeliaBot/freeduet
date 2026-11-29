"""D241: the limit notice says the reset in the person's own time zone, and "UTC" after the time when none is known."""

from datetime import UTC, datetime

from freeduet import agui, engine_notices as n, person_time_zone
from freeduet.failure_classifier import USAGE_LIMIT

NOW = datetime(2026, 11, 29, 5, 0, tzinfo=UTC)
RESET = datetime(2026, 11, 29, 6, 0, tzinfo=UTC)


def said(zone):
    return n.switched("it", "Claude", USAGE_LIMIT, RESET, "Codex", n.NONE, NOW, zone)


def test_rome_shows_the_local_time():
    assert said("Europe/Rome") == "Claude ha raggiunto il limite fino alle 07:00, quindi risponde Codex al suo posto."


def test_no_zone_says_utc():
    assert said(None) == "Claude ha raggiunto il limite fino alle 06:00 UTC, quindi risponde Codex al suo posto."


def test_an_invalid_zone_falls_back_to_utc():
    for bad in ("Mars/Olympus", "../etc/passwd", "", 5):
        assert said(bad) == said(None)


def test_the_date_is_the_persons_date():
    late = datetime(2026, 11, 29, 23, 30, tzinfo=UTC)
    out = n.reason("it", "Claude", USAGE_LIMIT, late, NOW, "Europe/Rome")
    assert out == "Claude ha raggiunto il limite fino al 30 novembre alle 00:30"


def test_the_run_prop_and_the_variable(monkeypatch):
    monkeypatch.delenv(person_time_zone.ENV, raising=False)
    assert person_time_zone.from_props("Europe/Rome") == "Europe/Rome"
    assert person_time_zone.from_props("nope") is None
    monkeypatch.setenv(person_time_zone.ENV, "Europe/Rome")
    assert person_time_zone.from_props(None) == "Europe/Rome"
    assert person_time_zone.from_props("America/New_York") == "America/New_York"
