"""Apply alone (docs/M1_PLAN.md D435, switch 9 of "The person decides"): a lesson goes into effect without the
person's approval, by this module's rule and never because a model asks.

THE RULE (`_allowed`), checked when the lesson is proposed and again when it is activated:
- the person switched "apply alone" on (mistakes.mode, written only by the server's person-only route);
- the lesson is for one member, never for the whole team, and is pending;
- it names a mistake pattern that THIS service counts on PATTERN_DAYS or more different UTC days, and that
  member is one of those who noted it;
- it is the first lesson stored for that pattern (lessons.propose keeps the pattern on the first only), and
  the person never removed the same text for that member;
- fewer than CAP_PER_DAY lessons were applied this way today (UTC), and the member has fewer than
  lessons.MAX_ALONE_ACTIVE of them active.

TWO STEPS, so that no lesson is in effect before its audit line exists. `mark` (from propose_lesson, never a
hand-off run) only flags the pending row. The server asks for the flagged rows (`candidates`), writes its
audit line and then calls `apply`. Without a server nothing is applied and the lesson stays pending, and the
person can still approve it.

What a model can still influence: the words of the mistake notes, the grouping into a pattern, the lesson's
text and the member. It cannot set a day (the server's clock), the count, the cap or the mode. The text joins
the member's system text under transcript.ALONE_HEADING; nothing else reads it.
"""

from __future__ import annotations

import logging
from pathlib import Path

from . import lessons, mistakes
from .locking import locked

log = logging.getLogger("freeduet.apply_alone")

CAP_PER_DAY = 2


def _day(value) -> str:
    return str(value or "")[:10]


def applied_today(everything: dict[str, list[dict]], now: str) -> int:
    """Lessons applied this way today, switched off since or not: switching one off frees no place."""
    return sum(_day(row.get("applied_alone_at")) == _day(now) for rows in everything.values() for row in rows
               if row.get("applied_alone_at"))


def _allowed(member: str, row: dict, everything: dict[str, list[dict]], root) -> int | None:
    """The pattern's distinct days when every part of the rule except the daily cap holds, else None."""
    pattern = row.get("pattern")
    if member == lessons.TEAM or row.get("status") != "pending" or not isinstance(pattern, str):
        return None
    if any(other.get("status") == "removed" and other.get("lesson") == row.get("lesson") for other in everything.get(member, [])):
        return None
    alone = [r for r in everything.get(member, []) if r.get("status") == "active" and r.get("applied_alone_at")]
    if len(alone) >= lessons.MAX_ALONE_ACTIVE:
        return None
    days, noted = mistakes.evidence_for(pattern, root)
    return days if days >= mistakes.PATTERN_DAYS and member in noted else None


def _eligible(everything, now: str, root) -> list[tuple[str, dict, int]]:
    """The marked rows the rule allows now, oldest first, no more than today's cap leaves room for."""
    if mistakes.mode(root) != "apply":
        return []
    marked = [(member, row) for member, rows in everything.items() for row in rows if row.get("apply_alone")]
    marked.sort(key=lambda item: (str(item[1].get("proposed_at") or ""), str(item[1].get("code"))))
    room = CAP_PER_DAY - applied_today(everything, now)
    found, seen = [], set()
    for member, row in marked:
        days = _allowed(member, row, everything, root)
        if days is not None and row["pattern"] not in seen and len(found) < room:
            seen.add(row["pattern"])
            found.append((member, row, days))
    return found


def mark(code: str, *, now: str, root=None) -> bool:
    """Flag a pending lesson for the server, if the rule allows it now. True when flagged."""
    if mistakes.mode(root) != "apply":
        return False
    folder = lessons._folder(root)
    with locked(folder / lessons.LOCK_NAME):
        everything = lessons._all(folder)
        for member, rows in everything.items():
            for row in rows:
                if row.get("code") != code:
                    continue
                waiting = sum(bool(r.get("apply_alone")) for rs in everything.values() for r in rs if r is not row)
                if _allowed(member, row, everything, root) is None or applied_today(everything, now) + waiting >= CAP_PER_DAY:
                    return False
                row["apply_alone"] = {"at": now}
                lessons._save(lessons._file(folder, member), member, rows)
                return True
    return False


def _view(member: str, row: dict, days: int | None = None) -> dict:
    return {
        "code": row.get("code"), "member": member, "lesson": row.get("lesson"),
        "thread": (row.get("proposed_in") or {}).get("thread"),
        "days": days if days is not None else row.get("applied_alone_days"),
        "applied_at": row.get("applied_alone_at"),
    }


def candidates(*, now: str, root=None) -> list[dict]:
    """What the server may apply now, each to be recorded before it asks."""
    folder = lessons._folder(root)
    with locked(folder / lessons.LOCK_NAME):
        everything = lessons._all(folder)
        return [_view(member, row, days) for member, row, days in _eligible(everything, now, root)]


def apply(code: str, *, now: str, root=None) -> dict | None:
    """Put one flagged lesson in effect, checking the whole rule again. None when the rule does not allow it."""
    folder = lessons._folder(root)
    with locked(folder / lessons.LOCK_NAME):
        everything = lessons._all(folder)
        for member, row, days in _eligible(everything, now, root):
            if row.get("code") != code:
                continue
            row.pop("apply_alone", None)
            row.update(status="active", approved_at=now, applied_alone_at=now, applied_alone_days=days)
            lessons._save(lessons._file(folder, member), member, everything[member])
            log.info("lesson %s for %s applied without approval (%s days)", code, member, days)
            return _view(member, row)
    return None


def applied(root=None) -> list[dict]:
    """The lessons applied this way that are still in effect, newest first."""
    folder = lessons._folder(root)
    found = [
        _view(member, row) for member, rows in lessons._all(folder).items() for row in rows
        if row.get("status") == "active" and row.get("applied_alone_at")
    ]
    return sorted(found, key=lambda row: str(row["applied_at"]), reverse=True)


def switch_off(code: str, *, now: str, root=None) -> dict | None:
    """The person's one action. Only a lesson that was applied this way; None otherwise."""
    if not any(row["code"] == code for row in applied(root)):
        return None
    return lessons.remove(code, thread="settings", run="settings", now=now, root=root)


def overview(*, now: str, root=None) -> dict:
    folder: Path = lessons._folder(root)
    return {
        "mode": mistakes.mode(root),
        "capPerDay": CAP_PER_DAY,
        "appliedToday": applied_today(lessons._all(folder), now),
        "applied": applied(root),
    }


def change_mode(value: str, *, now: str, root=None) -> str:
    """The person's choice. Leaving "apply" drops every flag, so nothing flagged then is applied later."""
    result = mistakes.set_mode(value, now=now, root=root)
    if result != "apply":
        folder = lessons._folder(root)
        with locked(folder / lessons.LOCK_NAME):
            for member, rows in lessons._all(folder).items():
                if any(row.pop("apply_alone", None) for row in rows):
                    lessons._save(lessons._file(folder, member), member, rows)
    return result
