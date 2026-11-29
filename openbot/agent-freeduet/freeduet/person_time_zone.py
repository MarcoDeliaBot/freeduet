"""The person's time zone, for the times the engine notices name (docs/M1_PLAN.md D241).

"Claude ha raggiunto il limite fino alle 06:00 UTC" read as 06:00 to a person in Rome, where the reset is 07:00. The
notices (engine_notices.py) now say the time in the person's own IANA zone when one is known, and "UTC" written after the
time when none is. OpenBot keeps no time zone per person, so the zone comes from `forwardedProps.openbotPersonTimeZone`
when the server or the app sends one (an older server sends none, and nothing changes), else from the deployment's
`FREEDUET_PERSON_TIME_ZONE`. It is never guessed from the person's language. A value that is not a zone name this machine
knows is ignored, as if unset.
"""

from __future__ import annotations

import os
import re
from zoneinfo import ZoneInfo

PROP = "openbotPersonTimeZone"
ENV = "FREEDUET_PERSON_TIME_ZONE"

_NAME = re.compile(r"\A[A-Za-z][A-Za-z0-9_+-]*(?:/[A-Za-z0-9_+-]+){0,2}\Z")


def load(name) -> ZoneInfo | None:
    """The zone for an IANA name, or None when absent, not a name, or unknown here."""
    if not isinstance(name, str) or len(name) > 64 or not _NAME.match(name) or name.upper() == "UTC":
        return None
    try:
        return ZoneInfo(name)
    except (ValueError, OSError, KeyError):
        return None


def from_props(value) -> str | None:
    """The zone name for the run: the prop when it is a known zone, else the deployment's variable when it is one, else None."""
    for candidate in (value, os.environ.get(ENV)):
        if load(candidate) is not None:
            return candidate
    return None
