"""D403: a cap on how far into the person's Claude plan FreeDuet may go (docs/M1_PLAN.md, section "A cap on the plan's weekly use").

WHAT CAN BE MEASURED. Claude Code prints, on each turn, a `rate_limit_event` whose `unifiedWindows.seven_day.utilization` is a share
of the plan's weekly limit from 0 to 1 and whose `resetsAt` is when that week ends (D375, confirmed against the plan's own usage page
on 16 December 2026). `stream_json.reduce_rate_limit` keeps it and `usage_counter.note_limit` holds the latest reading per login in
memory. This module only READS that reading. It calls no endpoint, reads no login or config folder and holds no credential.

WHAT THE CAP MEANS. The plan reports ONE figure for the whole login: the person's own work and FreeDuet's together. FreeDuet cannot see
the person's own work and cannot split the figure. So the cap is "FreeDuet stops using this login once the plan's weekly use reaches
N%": the rest of the week is left for the person's own work. It is a share of the PLAN, not of FreeDuet's own tokens.

THE HOLD. While the latest weekly reading is at or above the cap and its reset time has not passed, the login is held for FreeDuet:
the router skips it exactly as it skips an engine held by a limit the person set (``engine_notices.Held``), so the member moves to the
next engine of its own chain, and the chain's rules decide what that is (a paid engine only if the person switched it on with their own
words and caps). This module adds no engine and no path to one. After the reset time the reading is stale, the hold ends by itself, and
the next turn reads a new figure.

DEFAULT OFF. No setting file, or a login with no value in it, means no hold, ever. The setting is one small file in the data directory;
the Engines route of the server writes it, for the administrator at the computer only, with an audit row.

THE LAST WEEKLY READING. The stream's latest report can lack the weekly window (a turn that reports only the five-hour window), so the
weekly figure is kept apart: :func:`note` keeps the last one that had a share and a reset time (two numbers, nothing else), in memory and in
``plan-cap-week.json`` next to the setting (written in one step), and :func:`hold_of` uses it until its reset passes. After a restart the file
is read, so the cap holds without waiting for a turn; a file whose reset is past holds nothing, and a week's end more than eight days
ahead, or a value that is not a finite number, is not believed. The file is written on every turn that reports the week, whether or not a
cap is set; it holds the share and the week's end only.

WHAT IS NOT KNOWN. A reading with no reset time is not used (nothing is built on a guess), and a login that has never reported a weekly
figure is never held. The cap covers a member's turn through the router; small calls that start the CLI directly (light assistants, the
server's calls, the report guard) are not held.
"""

from __future__ import annotations

import json
import math
import os
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

from . import checkpoints

SETTING_FILE = "plan-cap.json"
WEEK_FILE = "plan-cap-week.json"
#: The logins that report the plan's use in their own stream. Only these can carry a cap.
CAPPABLE = ("claude-code",)
WEEK = "seven_day"
#: A weekly window ends at most seven days after it is read; a week's end further ahead than this is not believed (a damaged or
#: altered file must never hold a login for longer than a week).
MAX_AHEAD_SECONDS = 8 * 86400
LOWEST, HIGHEST = 1, 99  # a share of the plan, in whole percent


@dataclass(frozen=True)
class PlanHold:
    """Why FreeDuet does not start a turn on this login now: the cap (whole percent), the plan's weekly use read (0 to 1), and the
    week's end (when the hold ends by itself)."""

    percent: int
    used: float
    until: datetime

    @property
    def cap_text(self) -> str:
        return f"{self.percent}%"


def setting_path() -> Path:
    return checkpoints.default_root() / SETTING_FILE


def caps() -> dict[str, int]:
    """The caps the person set, per login. Nothing readable, or a value that is not a whole percent from 1 to 99, means no cap."""
    try:
        data = json.loads(setting_path().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    if not isinstance(data, dict):
        return {}
    return {
        key: value for key, value in data.items()
        if key in CAPPABLE and isinstance(value, int) and not isinstance(value, bool) and LOWEST <= value <= HIGHEST
    }


_week: dict[str, tuple[float, float]] = {}  # key -> (share used 0..1, the week's end as epoch seconds): the last weekly reading


def week_path() -> Path:
    return checkpoints.default_root() / WEEK_FILE


def _saved_week(key: str) -> tuple[float, float] | None:
    try:
        entry = json.loads(week_path().read_text(encoding="utf-8")).get(key)
        used, resets = entry["used"], entry["resets_at"]
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None
    return (float(used), float(resets)) if _plausible(used, resets) else None


def _plausible(used: object, resets: object) -> bool:
    """A share from 0 to 1 and a finite week's end after 1970 (how far ahead it may be is checked against the moment of use)."""
    if not all(isinstance(v, (int, float)) and not isinstance(v, bool) for v in (used, resets)):
        return False
    if not (math.isfinite(used) and math.isfinite(resets)):
        return False
    return 0 <= used <= 1 and resets > 0


def _believed(resets: float, moment: datetime) -> bool:
    """The week has not ended and ends at most eight days after ``moment``."""
    return moment.timestamp() < resets <= moment.timestamp() + MAX_AHEAD_SECONDS


def note(key: str, reading: dict | None) -> None:
    """Keep the weekly share and week's end of this reading if it has them (a reading without them leaves the last one as it was), in
    memory and in the small file. Never raises."""
    try:
        found = weekly(reading)
        if found is None or key not in CAPPABLE:
            return
        used, resets, _ = found
        if not _plausible(used, resets):
            return
        _week[key] = (float(used), float(resets))
        path = week_path()
        path.parent.mkdir(parents=True, exist_ok=True)
        try:
            current = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            current = {}
        if not isinstance(current, dict):
            current = {}
        current[key] = {"used": used, "resets_at": resets}
        temporary = path.with_name(path.name + ".tmp")
        temporary.write_text(json.dumps(current), encoding="utf-8")
        os.replace(temporary, path)
    except Exception:  # noqa: BLE001 - a reading that cannot be kept must never fail a turn
        pass


def last_week(key: str) -> tuple[float, float] | None:
    """(share used, week's end) of the last weekly reading: memory first, else the file (a restart)."""
    return _week.get(key) or _saved_week(key)


def cap_of(key: str) -> int | None:
    return caps().get(key)


def set_cap(key: str, percent: int | None) -> None:
    """Write one login's cap (None takes it away). Raises ValueError for a login that cannot carry one or a value out of range."""
    if key not in CAPPABLE:
        raise ValueError("this engine does not report the plan's use")
    if percent is not None and (isinstance(percent, bool) or not isinstance(percent, int) or not LOWEST <= percent <= HIGHEST):
        raise ValueError("the cap is a whole percent from 1 to 99")
    current = caps()
    if percent is None:
        current.pop(key, None)
    else:
        current[key] = percent
    path = setting_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(json.dumps(current), encoding="utf-8")
    os.replace(temporary, path)


def weekly(reading: dict | None) -> tuple[float, float, float | None] | None:
    """(share used 0..1, week's end as epoch seconds, when it was read) from one reading, or None when it holds no weekly share
    with a reset time."""
    if not isinstance(reading, dict):
        return None
    seen = reading.get("seen_at")
    for window in reading.get("windows") or []:
        if window.get("name") == WEEK and "utilization" in window and "resets_at" in window:
            return window["utilization"], window["resets_at"], seen
    if reading.get("type") == WEEK and "utilization" in reading and "resets_at" in reading:
        return reading["utilization"], reading["resets_at"], seen
    return None


def hold_of(key: str, now: datetime | None = None) -> PlanHold | None:
    """The hold on this login, or None: no cap set, no weekly reading, a reading from a week that has ended, or use below the cap."""
    try:
        percent = cap_of(key)
        if percent is None:
            return None
        found = last_week(key)
        if found is None:
            return None
        used, resets = found
        moment = (now or datetime.now(UTC)).astimezone(UTC)
        if not _believed(resets, moment):
            return None
        until = datetime.fromtimestamp(resets, UTC)
        if used * 100 < percent:
            return None
        return PlanHold(percent, used, until)
    except Exception:  # noqa: BLE001 - a broken reading must never stop a turn, and never hold one
        return None


def view(key: str = "claude-code", now: datetime | None = None, in_force: bool = True) -> dict:
    """What Settings shows: the cap (None: off), the weekly use as last read (None: no reading this week), when the week ends, and
    whether the login is held for FreeDuet now, and whether the cap is in force at all (``in_force``: false when the router could not be
    built, so members run on Claude Code alone, as before). Counts and times only."""
    moment = (now or datetime.now(UTC)).astimezone(UTC)
    out: dict = {"engine": key, "percent": cap_of(key), "used": None, "resets_at": None, "seen_at": None, "held": False, "in_force": bool(in_force)}
    found = last_week(key)
    if found is not None and _believed(found[1], moment):
        try:
            out["used"], out["resets_at"] = found[0], datetime.fromtimestamp(found[1], UTC).isoformat()
        except (OverflowError, OSError, ValueError):
            pass
    out["held"] = in_force and hold_of(key, moment) is not None
    return out
