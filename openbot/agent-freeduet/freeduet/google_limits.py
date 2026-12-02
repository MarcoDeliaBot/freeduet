"""Google AI Studio's own limit answers, read as limits and never as credits (D280).

WHY. On 30 November 2026 (the maintainer's computer, his free-tier key) Google answered a quota stop with words that
`engine_errors` reads as "no credits": "You exceeded your current quota, please check your plan and billing details".
OpenAI says those words for an account with no balance, so the pattern is right for OpenAI and wrong for Google, where the
same sentence means a free-tier limit that comes back by itself. The breaker then recorded ``credits``, opened with a growing
wait, and Iris asked "passa / aspetta" on every message. This module rewrites the answer of the Google AI Studio host, and only
that host (the caller decides by `engines.is_google_ai_studio`), into an Anthropic ``rate_limit_error`` whose words say what kind
of limit it is and when it ends. Other hosts keep the old reading.

THE FIELDS RELIED ON (a real 429 of 30 November 2026, Gemini 3.8 Flash, free tier). ``error.message`` is the sentence "You exceeded
your current quota ... Quota exceeded for metric: generativelanguage.googleapis.com/generate_content_free_tier_requests, limit: 20,
model: gemini-3.8-flash ...". ``error.details[]`` holds two typed objects: a ``type.googleapis.com/google.rpc.QuotaFailure`` whose
``violations[]`` have ``quotaMetric``, ``quotaId`` ("GenerateRequestsPerDayPerProjectPerModel-FreeTier"), ``quotaDimensions`` (with
``model``) and ``quotaValue`` ("20"), and a ``type.googleapis.com/google.rpc.RetryInfo`` whose ``retryDelay`` is a protobuf duration
("10926s"). A ``quotaId`` with ``PerDay`` in it is a daily quota; any other is a per-minute (or similar) rate limit.

THE TWO WORDINGS. A daily quota becomes "... usage limit ... Try again in 3h 2m": the classifier reads it as ``usage_limit`` with a
reset time of now plus the delay. Anything else becomes "... rate limit ...": ``rate_limit``, a short wait. Neither wording holds
"quota exceeded", "payment" or "credit", so neither can be read as credits.
"""

from __future__ import annotations

import json
import math
import re
from typing import Any

#: The words Google (and OpenAI) use for a quota stop. Replaced in any text that is passed on, because `engine_errors` reads
#: them as "no credits".
_CREDIT_WORDS = re.compile(
    r"exceeded your current quota(?:,? please check your plan and billing details\.?)?|insufficient[_ ]quota|quota exceeded|billing details",
    re.IGNORECASE,
)
_PER_DAY = re.compile(r"per[_ -]?day|daily", re.IGNORECASE)
_DELAY = re.compile(r"(\d+(?:\.\d+)?)s")
#: The longest wait that is written in words; `engine_errors.MAX_WAIT_SECONDS` is 30 days and a longer one reads as no time.
_MAX_SECONDS = 30 * 86400
_NAME = re.compile(r"[A-Za-z0-9._-]{1,80}")


def plain(text: str, limit: int = 200) -> str:
    """Google's sentence with its quota words taken out, so that it cannot be read as "no credits"."""
    return " ".join(_CREDIT_WORDS.sub("reached a limit", text or "").split())[:limit]


def duration_words(seconds: float | None) -> str | None:
    """A wait in the form `engine_errors` reads ("3h 2m", "40s"), or None when there is none to say."""
    if seconds is None or not seconds > 0 or seconds > _MAX_SECONDS:
        return None
    total = math.ceil(seconds)
    days, rest = divmod(total, 86400)
    hours, rest = divmod(rest, 3600)
    minutes, secs = divmod(rest, 60)
    parts = [f"{value}{unit}" for value, unit in ((days, "d"), (hours, "h"), (minutes, "m"), (secs, "s")) if value]
    return " ".join(parts[:3]) or None


def _details(error: dict) -> list[dict]:
    raw = error.get("details")
    return [item for item in raw if isinstance(item, dict)] if isinstance(raw, list) else []


def retry_seconds(error: dict) -> float | None:
    """``RetryInfo.retryDelay`` ("10926s") in seconds, or None when Google gave none."""
    for item in _details(error):
        if str(item.get("@type", "")).endswith("RetryInfo") and isinstance(item.get("retryDelay"), str):
            found = _DELAY.fullmatch(item["retryDelay"].strip())
            if found:
                return float(found.group(1))
    return None


def _violation(error: dict) -> dict:
    for item in _details(error):
        if str(item.get("@type", "")).endswith("QuotaFailure"):
            violations = item.get("violations")
            if isinstance(violations, list) and violations and isinstance(violations[0], dict):
                return violations[0]
    return {}


def limit_message(error: dict) -> str:
    """The text of a Google quota/limit answer (the ``error`` object of its body) as words the classifier reads as a usage limit
    (a daily quota) or a rate limit (anything else), with the wait Google named when it named one."""
    violation = _violation(error)
    quota_id = str(violation.get("quotaId") or "")
    value = str(violation.get("quotaValue") or "")
    dimensions = violation.get("quotaDimensions")
    model = dimensions.get("model") if isinstance(dimensions, dict) else None
    model_text = f" for {model}" if isinstance(model, str) and _NAME.fullmatch(model) else ""
    wait = duration_words(retry_seconds(error))
    if _PER_DAY.search(quota_id):
        count = f" ({value} requests a day)" if value.isdigit() else ""
        head = f"Google AI Studio usage limit reached: the free tier's daily limit{model_text} is used up{count}."
        return f"{head} Try again in {wait}." if wait else head
    if quota_id or retry_seconds(error) is not None:
        head = f"Google AI Studio rate limit{model_text}: the per-minute limit of the free tier was reached."
        return f"{head} Try again in {wait}." if wait else f"{head} Wait a minute, then send it again."
    said = plain(str(error.get("message") or ""))
    return f"Google AI Studio rate limit{model_text}: {said}" if said else "Google AI Studio rate limit: wait a minute, then send it again."


def limit_from_body(raw: bytes) -> str:
    """The words for a Google 429 whose body is `raw` (a JSON object, or a list holding one). An unreadable body still gives a
    rate limit, never credits."""
    try:
        data = json.loads(raw)
    except ValueError:
        return limit_message({})
    if isinstance(data, list) and data:
        data = data[0]
    error: Any = data.get("error") if isinstance(data, dict) else None
    return limit_message(error if isinstance(error, dict) else {})


def is_quota_text(text: str) -> bool:
    """Whether Google's sentence says a quota stop (the words `engine_errors` would read as credits)."""
    return bool(_CREDIT_WORDS.search(text or ""))


def rate_limit_text(reason: str, where: str = "") -> str:
    """A Google sentence with no structured details (a Live close's reason, a chunk of the stream) as a rate-limit sentence the
    classifier cannot read as credits. `where` names the route, for the person: ``"Gemini Live"``."""
    said = plain(reason)
    head = f"Google AI Studio rate limit{f' ({where})' if where else ''}"
    return f"{head}: {said}" if said else f"{head}: wait a minute, then send it again."
