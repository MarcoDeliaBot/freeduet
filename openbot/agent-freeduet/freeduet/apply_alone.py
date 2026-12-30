"""Apply alone (docs/M1_PLAN.md D435, switch 9 of "The person decides"): a lesson goes into effect without the
person's approval, by this module's rule and never because a model asks.

THE RULE, at the moment a lesson is proposed (`mark`):
- the person switched "apply alone" on already (mistakes.mode, written only by the server's person-only route);
- the lesson is NEW, created by this call, for one member, never for the whole team;
- it names a mistake pattern that the server named in THIS run (`review_mistakes`, mistakes.named_in), and it is
  the first lesson stored for that pattern (lessons.propose marks a later one `never_alone`), and not a
  revision of another lesson (D447);
and, checked again when it is activated (`_allowed`):
- that member's own notes of this pattern count PATTERN_DAYS or more days by mistakes.timely_days (grouped by the
  review they were first listed in, on that many note days and review days);
- the person never removed the same text for that member, and it has no hidden characters;
- fewer than CAP_PER_DAY lessons were applied this way today (UTC), and the member has fewer than
  lessons.MAX_ALONE_ACTIVE of them active.

STEPS, so that no lesson is in effect before the server's audit line. `mark` only flags the pending row. The
server asks for the flagged rows (`candidates`), writes its line, calls `apply`, then reads what really happened
(`state`, `candidates()["unreported"]`) before it says anything more. Without a server nothing is applied and the
lesson stays pending, and the person can still approve it.

WHERE IT APPLIES. Only while the mode is "apply", read at each turn, and only in a run the server marks as watched
(origin.is_watched, segment._lessons_for). Leaving "apply" pauses these lessons; turning it on again uses them.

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
    """The member's counted days when every part of the rule that can change later holds, else None."""
    pattern, text = row.get("pattern"), row.get("lesson")
    if member == lessons.TEAM or row.get("status") != "pending" or not isinstance(pattern, str):
        return None
    if row.get("never_alone") or row.get("replaces"):  # a later lesson of a pattern, or a revision (D447)
        return None
    if not isinstance(text, str) or lessons.has_hidden(text):
        return None
    if any(other.get("status") == "removed" and other.get("lesson") == text for other in everything.get(member, [])):
        return None
    alone = [r for r in everything.get(member, []) if r.get("status") == "active" and r.get("applied_alone_at")]
    if len(alone) >= lessons.MAX_ALONE_ACTIVE:
        return None
    days = mistakes.timely_days(pattern, member, root)
    return days if days >= mistakes.PATTERN_DAYS else None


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


def mark(code: str, *, run: str, now: str, root=None) -> bool:
    """Flag the lesson this run has just created, if the rule allows it now. True when flagged."""
    folder = lessons._folder(root)
    with locked(folder / lessons.LOCK_NAME):
        if mistakes.mode(root) != "apply":
            return False
        everything = lessons._all(folder)
        for member, rows in everything.items():
            for row in rows:
                if row.get("code") != code:
                    continue
                if _allowed(member, row, everything, root) is None or not mistakes.named_in(row["pattern"], run, root):
                    return False
                # Only rows that could still be applied take a place; a flag left on any other row counts for nothing.
                waiting = sum(
                    bool(r.get("apply_alone")) and r is not row and _allowed(m, r, everything, root) is not None
                    for m, rs in everything.items() for r in rs
                )
                if applied_today(everything, now) + waiting >= CAP_PER_DAY:
                    return False
                row["apply_alone"] = {"at": now}
                lessons._save(lessons._file(folder, member), member, rows)
                return True
    return False


def _rows(root) -> list[tuple[str, dict]]:
    return [(member, row) for member, rows in lessons._all(lessons._folder(root)).items() for row in rows]


def flagged(code: str, root=None) -> bool:
    return any(row.get("code") == code and row.get("apply_alone") for _, row in _rows(root))


def _view(member: str, row: dict, days: int | None = None) -> dict:
    return {
        "code": row.get("code"), "member": member, "lesson": row.get("lesson"), "status": row.get("status"),
        "thread": (row.get("proposed_in") or {}).get("thread"),
        "days": days if days is not None else row.get("applied_alone_days"),
        "applied_at": row.get("applied_alone_at"), "recorded": bool(row.get("reported_at")),
    }


def candidates(*, now: str, root=None) -> dict:
    """What the server may apply now ("candidates"), and what took effect and it has not finished with
    ("unreported"): its audit line not written yet (`recorded` false), or the person not told of a lesson still in
    effect. So a lost answer loses neither, and a notice that fails never repeats the line."""
    folder = lessons._folder(root)
    with locked(folder / lessons.LOCK_NAME):
        everything = lessons._all(folder)
        return {
            "candidates": [_view(member, row, days) for member, row, days in _eligible(everything, now, root)],
            "unreported": [
                _view(member, row) for member, rows in everything.items() for row in rows
                if row.get("applied_alone_at")
                and (not row.get("reported_at") or (row.get("status") == "active" and not row.get("told_at")))
            ],
        }


def state(code: str, *, root=None) -> dict | None:
    """One lesson as it is now; `alone` says whether it was applied without approval. None when unknown."""
    folder = lessons._folder(root)
    with locked(folder / lessons.LOCK_NAME):
        for member, row in _rows(root):
            if row.get("code") == code:
                return {**_view(member, row), "alone": bool(row.get("applied_alone_at"))}
    return None


def mark_reported(code: str, *, now: str, root=None) -> bool:
    """The audit line of this lesson is written."""
    return _stamp(code, "reported_at", now, root)


def mark_told(code: str, *, now: str, root=None) -> bool:
    """The person was told, or this server keeps no conversation to tell them in."""
    return _stamp(code, "told_at", now, root)


def _stamp(code: str, key: str, now: str, root) -> bool:
    folder = lessons._folder(root)
    with locked(folder / lessons.LOCK_NAME):
        for member, rows in lessons._all(folder).items():
            for row in rows:
                if row.get("code") == code and row.get("applied_alone_at"):
                    row[key] = now
                    lessons._save(lessons._file(folder, member), member, rows)
                    return True
    return False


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
    folder = lessons._folder(root)
    with locked(folder / lessons.LOCK_NAME):
        result = mistakes.set_mode(value, now=now, root=root)
        if result != "apply":
            for member, rows in lessons._all(folder).items():
                if any([row.pop("apply_alone", None) for row in rows]):
                    lessons._save(lessons._file(folder, member), member, rows)
    return result
