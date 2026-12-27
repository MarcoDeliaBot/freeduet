"""Lessons (docs/M1_PLAN.md D16): standing corrections for one member, approved by the person.

Iris proposes a lesson, with its evidence; it is stored `pending` under a fresh random code. It
becomes `active` only when agent-freeduet itself, never a model, finds the person's approval, and
from then on it is added to that member's system text on every run (transcript.py). Removal needs no
approval and stays on record in the file, with its time and run.

TEAM LESSONS (D225). The reserved id `team` (TEAM) names a lesson for the whole team: it is stored once
in `<FREEDUET_DATA_DIR>/lessons/team.json`, like a member's file, and `active_for` adds the active ones
to EVERY member's system text, before that member's own. Proposal, approval (the rule below, unchanged:
only the person's own reply), listing and removal work for them exactly as for a member's.

Files: `<FREEDUET_DATA_DIR>/lessons/<member>.json`, written whole (temporary file, then rename) under
one lock for the folder. Lesson text and evidence are redacted with the checkpoint writer's rules.

THE APPROVAL RULE (`activate_from_transcript`). A pending lesson becomes active when, in a run:

1. the run is for Iris (bot id `freeduet`, origin.IRIS_ID), being rendered by this service;
2. the run is not a Bot-to-Bot hop: its signed run statement claims no hand-off and no depth, no
   message id starts with `handoff-`, and no user message carries the wording OpenBot writes into
   hand-overs, relayed answers and notices (origin.ENVELOPE_MARKERS). Any one of these and nothing
   in the run approves anything;
3. a message with role `user` (never assistant, tool, system or developer) that is not such an
   envelope and is not the person's answer to a Bot's question (it starts "In response to your
   question:", which begins with the Bot's own words), has a line that starts with "approve" (or the Italian "approvo")
   followed directly by the code, for example "approve L-7K3Q" (several codes may follow, separated
   by spaces, commas or "and"). Only the text the person wrote counts: attachments are not read, and
   a group channel's quoted transcript is cut off first.

The line must start with the word, which is stricter than "contains": a person who quotes Iris's
"To approve, reply: approve L-7K3Q" back to ask about it approves nothing, and neither does "do not
approve L-7K3Q". This service cannot tell a person's own message from a Bot's relayed one except by
the marks OpenBot puts on the latter, so rule 2 refuses on any of them.
"""

from __future__ import annotations

import json
import logging
import re
import secrets
import unicodedata
from pathlib import Path

from . import checkpoints, origin
from .locking import locked

log = logging.getLogger("freeduet.lessons")

FOLDER = "lessons"
LOCK_NAME = ".lock"
CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"  # no 0/O, 1/I/L: read aloud and retyped
CODE_LENGTH = 4
MAX_LESSON = 300
MAX_EVIDENCE = 1000
MAX_PENDING = 20
MAX_ACTIVE_IN_PROMPT = 20
MAX_REMOVED_KEPT = 100
TEAM = "team"  # the reserved member id of a lesson for the whole team (D225)
STATUSES = ("pending", "active", "removed")
MAX_ALONE_ACTIVE = 10  # D435: per member; kept apart from the person's approved lessons, which they never push out

_CODE = r"L-[A-Z0-9]{4}"
_APPROVE = re.compile(
    rf"^[ \t]*[*_\"'`“]*(?:approve|approvo)[ \t]+({_CODE}(?:(?:[ \t]*[,;&][ \t]*|[ \t]+(?:and|e)[ \t]+|[ \t]+){_CODE})*)(?![A-Za-z0-9-])",
    re.IGNORECASE | re.MULTILINE,
)
_CODE_RE = re.compile(_CODE, re.IGNORECASE)


class LessonError(ValueError):
    """A request about lessons that cannot be done. The message is safe to show."""


class AloneLesson(str):
    """A lesson FreeDuet applied without the person's approval (D435): transcript.py shows it under its own heading."""


# Characters a screen shows as nothing, or that reorder what it shows, while a model still reads them.
_HIDDEN_CATEGORIES = ("Cc", "Cf", "Co", "Cs", "Cn", "Zl", "Zp")
_HIDDEN = frozenset([0x034F, 0x115F, 0x1160, 0x17B4, 0x17B5, 0x2800, 0x3164, 0xFFA0,
                     *range(0x180B, 0x1810), *range(0xFE00, 0xFE10), *range(0xE0100, 0xE01F0)])


def has_hidden(text: str) -> bool:
    return any(unicodedata.category(char) in _HIDDEN_CATEGORIES or ord(char) in _HIDDEN for char in text)


def approval_sentence(code: str) -> str:
    return f"To approve, reply: approve {code} (in Italian: approvo {code})"


def _folder(root: Path | None) -> Path:
    base = checkpoints._data_root(root if root is not None else checkpoints.default_root())
    folder = checkpoints.confined(base, FOLDER)
    folder.mkdir(mode=0o700, exist_ok=True)
    return folder


def _member(value) -> str:
    if not isinstance(value, str) or not checkpoints.IDENTIFIER.fullmatch(value):
        raise LessonError("member must be a member id, such as bookkeeper")
    return value


def _file(folder: Path, member: str) -> Path:
    return checkpoints.confined(folder, f"{_member(member)}.json")


def _load(path: Path) -> list[dict]:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return []
    except ValueError as error:
        raise LessonError(f"The lessons file for {path.stem} cannot be read.") from error
    rows = data.get("lessons") if isinstance(data, dict) else None
    return [row for row in rows if isinstance(row, dict)] if isinstance(rows, list) else []


def _save(path: Path, member: str, rows: list[dict]) -> None:
    removed = [row for row in rows if row.get("status") == "removed"]
    if len(removed) > MAX_REMOVED_KEPT:
        drop = {id(row) for row in removed[: len(removed) - MAX_REMOVED_KEPT]}
        rows = [row for row in rows if id(row) not in drop]
    content = json.dumps({"member": member, "lessons": rows}, ensure_ascii=False, indent=2) + "\n"
    checkpoints.atomic_write(path, content)


def _members(folder: Path) -> list[str]:
    return sorted(
        path.stem for path in folder.glob("*.json") if checkpoints.IDENTIFIER.fullmatch(path.stem)
    )


def _all(folder: Path) -> dict[str, list[dict]]:
    return {member: _load(_file(folder, member)) for member in _members(folder)}


def _text(value, name: str, limit: int) -> str:
    if not isinstance(value, str) or not value.strip():
        raise LessonError(f"{name} must be a non-empty text")
    flat = " ".join(value.split())
    if len(flat) > limit:
        raise LessonError(f"{name} must be at most {limit} characters")
    return checkpoints.redact(flat)


def _new_code(taken: set[str]) -> str:
    while True:
        code = "L-" + "".join(secrets.choice(CODE_ALPHABET) for _ in range(CODE_LENGTH))
        if code not in taken:
            return code


def _public(member: str, row: dict) -> dict:
    keys = ("code", "status", "lesson", "evidence", "proposed_at", "approved_at")
    alone = {"applied_without_approval": True} if row.get("applied_alone_at") else {}
    return {"member": member, **{key: row.get(key) for key in keys}, **alone}


def propose(member, lesson, evidence, *, thread: str, run: str, known=None, pattern=None, now: str, root=None) -> dict:
    """Store a pending lesson. Returns its public record, with `existing` true when the same text
    was already pending or active for that member (no second copy is made)."""
    member = _member(member)
    if known is not None and member != TEAM and member not in known:
        raise LessonError(f"There is no team member with the id {member}.")
    lesson = _text(lesson, "lesson", MAX_LESSON)
    if has_hidden(lesson):  # the person must see exactly what the member will read
        raise LessonError("lesson must not contain hidden or control characters; write it in plain text")
    evidence = _text(evidence, "evidence", MAX_EVIDENCE)
    folder = _folder(root)
    with locked(folder / LOCK_NAME):
        everything = _all(folder)
        rows = everything.get(member, [])
        for row in rows:
            if row.get("status") in ("pending", "active") and row.get("lesson") == lesson:
                return {**_public(member, row), "existing": True}
        if sum(row.get("status") == "pending" for row in rows) >= MAX_PENDING:
            raise LessonError(
                f"{MAX_PENDING} lessons for {member} already wait for the person; ask about those first."
            )
        taken = {row.get("code") for rows_ in everything.values() for row in rows_}
        # D435: a pattern belongs to its first lesson; a later one is stored without it, so it is never applied alone.
        if pattern and any(row.get("pattern") == pattern for rows_ in everything.values() for row in rows_):
            pattern = None
        row = {
            "code": _new_code(taken),
            "status": "pending",
            "lesson": lesson,
            "evidence": evidence,
            "proposed_at": now,
            "proposed_in": {"thread": thread, "run": run},
            "approved_at": None,
            "approved_in": None,
            **({"pattern": pattern} if pattern else {}),
        }
        _save(_file(folder, member), member, [*rows, row])
    return {**_public(member, row), "existing": False}


def patterns(root=None) -> set[str]:
    """The mistake patterns that already have a lesson, whatever became of it (D435). A file that cannot be read
    is skipped, so a review never loses the naming because of one."""
    folder = _folder(root)
    found = set()
    for member in _members(folder):
        try:
            rows = _load(_file(folder, member))
        except (LessonError, OSError):
            log.warning("lessons for %s not read", member, exc_info=True)
            continue
        found.update(row["pattern"] for row in rows if isinstance(row.get("pattern"), str))
    return found


def list_lessons(member=None, root=None, *, paused: bool = False) -> list[dict]:
    """Pending and active lessons, oldest first; one member's when `member` is given."""
    folder = _folder(root)
    members = [_member(member)] if member is not None else _members(folder)
    found = []
    for name in members:
        for row in _load(_file(folder, name)):
            if row.get("status") in ("pending", "active"):
                record = _public(name, row)
                if paused and record.get("applied_without_approval"):
                    record["paused"] = True  # D435: not used while the mode is not "apply"
                found.append(record)
    return found


def remove(code, *, thread: str, run: str, now: str, root=None) -> dict | None:
    """Mark a pending or active lesson removed. None when no such lesson is pending or active."""
    if not isinstance(code, str) or not _CODE_RE.fullmatch(code.strip()):
        raise LessonError("code must look like L-7K3Q")
    code = code.strip().upper()
    folder = _folder(root)
    with locked(folder / LOCK_NAME):
        for member, rows in _all(folder).items():
            for row in rows:
                if row.get("code") == code and row.get("status") in ("pending", "active"):
                    previous = row["status"]
                    row.pop("apply_alone", None)
                    row.update(status="removed", removed_at=now, removed_in={"thread": thread, "run": run})
                    _save(_file(folder, member), member, rows)
                    log.info("lesson %s for %s removed (was %s)", code, member, previous)
                    return {**_public(member, row), "was": previous}
    return None


def approval_codes(messages: list[dict]) -> dict[str, str]:
    """The codes the person approved in these messages (rule 3 above), each with the id of the
    message that approved it."""
    codes: dict[str, str] = {}
    for message in messages:
        if message.get("role") != "user" or origin.is_envelope(message):
            continue
        text = origin.message_text(message)
        if text.lstrip().startswith(origin.QUESTION_RESPONSE):
            continue
        text = text.split(origin.GROUP_TRANSCRIPT, 1)[0]
        for match in _APPROVE.finditer(text):
            for code in _CODE_RE.findall(match.group(1)):
                codes.setdefault(code.upper(), str(message.get("id") or ""))
    return codes


def activate_from_transcript(bot_id: str, messages: list[dict], assertion: str, *, thread: str, run: str,
                             now: str, root=None) -> list[str]:
    """Activate the pending lessons this run's transcript approves, by the rule above. Returns the
    codes it activated."""
    if bot_id != origin.IRIS_ID or origin.is_handoff_run(messages, assertion):
        return []
    approved = approval_codes(messages)
    if not approved:
        return []
    folder = _folder(root)
    activated = []
    with locked(folder / LOCK_NAME):
        for member, rows in _all(folder).items():
            changed = False
            for row in rows:
                code = row.get("code")
                if row.get("status") == "pending" and code in approved:
                    row.pop("apply_alone", None)
                    row.update(
                        status="active",
                        approved_at=now,
                        approved_in={"thread": thread, "run": run, "message": approved[code]},
                    )
                    activated.append(code)
                    changed = True
            if changed:
                _save(_file(folder, member), member, rows)
    for code in activated:
        log.info("lesson %s activated by the person's message", code)
    return activated


def _active_rows(member: str, folder: Path, alone: bool = False) -> list[str]:
    try:
        rows = _load(_file(folder, member))
    except LessonError:
        log.warning("lessons for %s not read", member, exc_info=True)
        return []
    active = [
        row for row in rows
        if row.get("status") == "active" and isinstance(row.get("lesson"), str) and bool(row.get("applied_alone_at")) == alone
    ]
    active.sort(key=lambda row: str(row.get("approved_at") or ""))
    kind, most = (AloneLesson, MAX_ALONE_ACTIVE) if alone else (str, MAX_ACTIVE_IN_PROMPT)
    return [kind(f"{row['lesson']} ({row.get('code')})") for row in active[-most:]]


def active_for(member: str, root=None) -> list[str]:
    """The lessons for the member's prompt: the team's active lessons (at most 20), then the member's
    own (at most 20), each newest last; then the ones applied without approval (AloneLesson, at most 10)."""
    folder = _folder(root)
    own = [] if member == TEAM else _active_rows(member, folder)
    alone = [] if member == TEAM else _active_rows(member, folder, alone=True)
    return [*_active_rows(TEAM, folder), *own, *alone]
