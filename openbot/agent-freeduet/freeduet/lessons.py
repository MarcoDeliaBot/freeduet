"""Lessons (docs/M1_PLAN.md D16): standing corrections for one member, approved by the person.

Iris proposes a lesson, with its evidence; it is stored `pending` under a fresh random code. It
becomes `active` only when agent-freeduet itself, never a model, finds the person's approval, and
from then on it is added to that member's system text on every run (transcript.py). Removal needs no
approval and stays on record in the file, with its time and run.

TEAM LESSONS (D225). The reserved id `team` (TEAM) names a lesson for the whole team: it is stored once
in `<FREEDUET_DATA_DIR>/lessons/team.json`, like a member's file, and `active_for` adds the active ones
to EVERY member's system text, before that member's own. Proposal, approval (the rule below, unchanged:
only the person's own reply), listing and removal work for them exactly as for a member's.

EVIDENCE, COUNT AND REVISION (D447). A lesson with a mistake `pattern` also keeps `evidence_notes` (mistake
id, day and the stored, redacted sentence of the correction; at most 10, the newest), `count` (distinct days)
and, once active, the days the mistake came back on (`came_back_days`, days after the day it became active).
This code copies them from the mistake rows that mistakes.py passes in. The words of a sentence are a model's:
the member wrote them in `note_mistake`. Data, never an instruction. A removed lesson (also one that a
revision replaced) loses its `evidence_notes`; the count and the days stay. A member's
lesson takes that member's notes, a team lesson takes everyone's. None of it enters a member's system text,
and none of it changes a rule. A REVISION is a new pending lesson with `replaces`: the old rule stays until
the person approves the new code, then it is kept as removed, with `replaced_by`. A revision is never applied
without approval. A waiting revision is withdrawn when the rule it would replace is removed.

Files: `<FREEDUET_DATA_DIR>/lessons/<member>.json`, written whole (temporary file, then rename) under
one lock for the folder. Lesson text and evidence are redacted with the checkpoint writer's rules.

THE APPROVAL RULE (`activate_from_transcript`, D16 and D450). A pending lesson becomes active when:

1. the run is for Iris (bot id `freeduet`, origin.IRIS_ID), being rendered by this service;
2. the run is the person's own live turn (origin.own_live_message): the server's run statement marks their
   chat request as watched, or the run is a message from their linked messaging app. A hand-off, a routine,
   a trigger, a check-in, a task, a group chat's turn, a resumed run, a run with no readable statement and a
   message from the microphone approve nothing;
3. only the latest message with role `user` is read, and it is approval lines and nothing else: ignoring
   empty lines, every line is "approve" (or the Italian "approvo") followed directly by one or more codes
   (separated by spaces, commas or "and"), with at most a polite word before or after ("yes, approve
   L-7K3Q", "approvo L-7K3Q grazie"). A pasted mail or document that holds such a line has other lines, so it
   approves nothing. So has an attached text file, whose contents are part of the message.

A line that quotes Iris's "To approve, reply: approve L-7K3Q", or says "do not approve L-7K3Q", is not an
approval line. When the latest message holds an approval line for a pending code and approves nothing, Iris is
told in one fixed sentence (`not_activated`).
"""

from __future__ import annotations

import json
import logging
import re
import secrets
import unicodedata
from collections.abc import Callable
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
MAX_EVIDENCE_NOTES = 10
TEAM = "team"  # the reserved member id of a lesson for the whole team (D225)
STATUSES = ("pending", "active", "removed")
NOT_ACTIVATED = (
    "This message did not activate lesson {code}: an approval counts only when the person sends that line by "
    "itself, typed, in the Chat with you in FreeDuet or from their linked messaging app, not in a task or a group "
    "chat. Tell them this."
)
MAX_ALONE_ACTIVE = 10  # D435: per member; kept apart from the person's approved lessons, which they never push out

_CODE = r"L-[A-Z0-9]{4}"
_CODES = rf"{_CODE}(?:(?:[ \t]*[,;&][ \t]*|[ \t]+(?:and|e)[ \t]+|[ \t]+){_CODE})*"
_POLITE = r"(?:ok(?:ay)?|yes|sure|sì|si|va bene|certo|please|thank you|thanks|grazie|per favore)"
_APPROVAL_START = (
    rf"[*_\"'`“]*(?:{_POLITE}(?:[ \t]*[,.!:][ \t]*|[ \t]+))*"
    rf"(?:approve|approvo)[ \t]+({_CODES})(?![A-Za-z0-9-])"
)
_APPROVAL_END = rf"[*_\"'`”]*(?:(?:[ \t]*[,.!;][ \t]*|[ \t]+){_POLITE})*[ \t]*[.!]*[*_\"'`”]*"
_APPROVAL_LINE = re.compile(_APPROVAL_START + _APPROVAL_END, re.IGNORECASE)  # the whole line
_TRIED = re.compile(_APPROVAL_START, re.IGNORECASE)  # the start of a line
_CODE_RE = re.compile(_CODE, re.IGNORECASE)
_DAY = re.compile(r"\d{4}-\d{2}-\d{2}")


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
    more = {key: row[key] for key in ("count", "replaces", "replaced_by") if row.get(key)}
    if _notes(row.get("evidence_notes")):
        more["evidence_notes"] = _notes(row.get("evidence_notes"))
    if _days(row.get("came_back_days")):
        more["came_back"] = len(_days(row.get("came_back_days")))
    return {"member": member, **{key: row.get(key) for key in keys}, **alone, **more}


def _same_words(one, other) -> bool:
    """Whether two rules say the same words: case, spacing and the closing stop do not make a new rule."""
    plain = [" ".join(unicodedata.normalize("NFKC", str(text)).casefold().split()).rstrip(" .!;") for text in (one, other)]
    return plain[0] == plain[1]


def _days(value) -> list[str]:
    """The days in a stored field. A damaged file gives fewer days, never an error."""
    if not isinstance(value, list):
        return []
    return sorted({day for day in value if isinstance(day, str) and _DAY.fullmatch(day)})


def _notes(value) -> list[dict]:
    """The whole evidence notes in a stored field; anything else in a damaged file is skipped."""
    if not isinstance(value, list):
        return []
    return [
        note for note in value
        if isinstance(note, dict) and all(isinstance(note.get(key), str) for key in ("id", "day", "sentence"))
    ]


def _add_notes(row: dict, notes: list[dict]) -> None:
    """Add these stored mistake rows to a lesson's evidence. What was kept stays, also when its mistake row has
    since been dropped from the store."""
    notes = sorted(notes, key=lambda note: (str(note.get("day")), str(note.get("time"))))
    found = [{"id": n.get("id"), "day": str(n.get("day")), "sentence": str(n.get("correction"))} for n in notes]
    found = _notes(found)
    _keep(row, found, {note["day"] for note in found})


def _keep(row: dict, found: list[dict], more_days) -> None:
    """Join these evidence notes and days to what the row already has."""
    ids = {note["id"] for note in found}
    kept = [note for note in _notes(row.get("evidence_notes")) if note["id"] not in ids]
    days = set(_days(row.get("seen_days"))) | set(_days(list(more_days)))
    if not days:
        return
    row["evidence_notes"] = sorted([*kept, *found], key=lambda note: note["day"])[-MAX_EVIDENCE_NOTES:]
    row["seen_days"] = sorted(days)
    row["count"] = len(days)


def propose(member, lesson, evidence, *, thread: str, run: str, known=None, pattern=None, replaces=None,
            notes: Callable[[str, str], list[dict]] | None = None, now: str, root=None) -> dict:
    """Store a pending lesson. Returns its public record, with `existing` true when the same text
    was already pending or active for that member (no second copy is made). `replaces` makes it a revision of
    that member's active lesson (D447). `notes(pattern, member)` gives the stored mistake rows behind it."""
    member = _member(member)
    if known is not None and member != TEAM and member not in known:
        raise LessonError(f"There is no team member with the id {member}.")
    lesson = _text(lesson, "lesson", MAX_LESSON)
    if has_hidden(lesson):  # the person must see exactly what the member will read
        raise LessonError("lesson must not contain hidden or control characters; write it in plain text")
    evidence = _text(evidence, "evidence", MAX_EVIDENCE)
    if replaces is not None:
        if not isinstance(replaces, str) or not _CODE_RE.fullmatch(replaces.strip()):
            raise LessonError("replaces must be a lesson code, such as L-7K3Q")
        replaces = replaces.strip().upper()
    folder = _folder(root)
    with locked(folder / LOCK_NAME):
        everything = _all(folder)
        rows = everything.get(member, [])
        old = None
        if replaces is not None:
            old = next((r for r in rows if r.get("code") == replaces and r.get("status") == "active"), None)
            if old is None:
                raise LessonError(f"replaces must be the code of an active lesson of {member}; {replaces} is not one.")
            if _same_words(old.get("lesson"), lesson):
                raise LessonError(f"These are the same words as {replaces}. Write a changed rule, not the same words again.")
            waiting = next((r for r in rows if r.get("status") == "pending" and r.get("replaces") == replaces), None)
            if waiting is not None:
                if not _same_words(waiting.get("lesson"), lesson):
                    raise LessonError(
                        f"{waiting.get('code')} already waits to replace {replaces}; ask the person about it, or remove it first."
                    )
                return {**_public(member, waiting), "existing": True, "replaces_lesson": old.get("lesson")}
            pattern = old.get("pattern") or pattern
        for row in rows:
            if row.get("status") in ("pending", "active") and row.get("lesson") == lesson:
                if replaces is not None:
                    raise LessonError(f"Lesson {row.get('code')} already says this; it cannot also replace {replaces}.")
                replaced = next(
                    (r.get("lesson") for r in rows if r.get("code") == row.get("replaces") and r.get("status") == "active"),
                    None,
                )
                return {**_public(member, row), "existing": True, **({"replaces_lesson": replaced} if replaced else {})}
        if sum(row.get("status") == "pending" for row in rows) >= MAX_PENDING:
            raise LessonError(
                f"{MAX_PENDING} lessons for {member} already wait for the person; ask about those first."
            )
        taken = {row.get("code") for rows_ in everything.values() for row in rows_}
        # D435: only the first lesson of a pattern can be applied alone. A revision (D447) never can.
        never_alone = replaces is not None or bool(
            pattern and any(row.get("pattern") == pattern for rows_ in everything.values() for row in rows_)
        )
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
            **({"never_alone": True} if never_alone else {}),
            **({"replaces": replaces} if replaces else {}),
        }
        if old is not None:
            _keep(row, _notes(old.get("evidence_notes")), _days(old.get("seen_days")))
        if pattern and notes is not None:
            _add_notes(row, notes(pattern, member))
        _save(_file(folder, member), member, [*rows, row])
    return {**_public(member, row), "existing": False, **({"replaces_lesson": old.get("lesson")} if old else {})}


def record_mistakes(tagged: list[dict], notes: Callable[[str, str], list[dict]], *, alone_in_use: bool,
                    root=None) -> list[dict]:
    """D447: after a review, add the newly tagged mistakes to the active lessons of their pattern, and count the
    days a mistake came back after its rule. The rule's words and status do not change. Returns the lessons that
    did not hold in this review and have no revision waiting. A lesson applied alone and now paused
    (`alone_in_use` false) is not in effect, so a mistake then is no return."""
    folder = _folder(root)
    failed = []
    with locked(folder / LOCK_NAME):
        for member in _members(folder):
            try:
                rows = _load(_file(folder, member))
            except LessonError:
                log.warning("lessons for %s not read", member, exc_info=True)
                continue
            changed = False
            for row in rows:
                pattern = row.get("pattern")
                if row.get("status") != "active" or not isinstance(pattern, str):
                    continue
                hits = [t for t in tagged if t.get("pattern") == pattern and member in (TEAM, t.get("member"))]
                if not hits:
                    continue
                changed = True
                _add_notes(row, notes(pattern, member))
                since = str(row.get("approved_at") or "")[:10]
                back = {str(t.get("day")) for t in hits if since and str(t.get("day")) > since}
                if not back or (row.get("applied_alone_at") and not alone_in_use):
                    continue
                row["came_back_days"] = sorted(back | set(_days(row.get("came_back_days"))))
                if not any(r.get("status") == "pending" and r.get("replaces") == row.get("code") for r in rows):
                    failed.append({"code": row.get("code"), "member": member, "days": len(row["came_back_days"])})
            if changed:
                _save(_file(folder, member), member, rows)
    return failed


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


def _retire(row: dict, *, thread: str, run: str, now: str) -> None:
    """Mark one row removed. Its evidence sentences go (they are a person's corrections); the count and days stay."""
    row.pop("apply_alone", None)
    row.pop("evidence_notes", None)
    row.update(status="removed", removed_at=now, removed_in={"thread": thread, "run": run})


def remove(code, *, thread: str, run: str, now: str, root=None) -> dict | None:
    """Mark a pending or active lesson removed, and with it a revision that waits to replace it (`withdrawn` in
    the result). None when no such lesson is pending or active."""
    if not isinstance(code, str) or not _CODE_RE.fullmatch(code.strip()):
        raise LessonError("code must look like L-7K3Q")
    code = code.strip().upper()
    folder = _folder(root)
    with locked(folder / LOCK_NAME):
        for member, rows in _all(folder).items():
            for row in rows:
                if row.get("code") == code and row.get("status") in ("pending", "active"):
                    previous = row["status"]
                    _retire(row, thread=thread, run=run, now=now)
                    waiting = [r for r in rows if r.get("status") == "pending" and r.get("replaces") == code]
                    for other in waiting:
                        _retire(other, thread=thread, run=run, now=now)
                    _save(_file(folder, member), member, rows)
                    log.info("lesson %s for %s removed (was %s)", code, member, previous)
                    withdrawn = {"withdrawn": [r.get("code") for r in waiting]} if waiting else {}
                    return {**_public(member, row), "was": previous, **withdrawn}
    return None


def _lines(text: str) -> list[str]:
    """The lines that are not empty, without the space around them."""
    return [line.strip() for line in unicodedata.normalize("NFC", text).splitlines() if line.strip()]


def approval_codes(text: str) -> list[str]:
    """The codes this message approves: all of it is approval lines (rule 3 above), or it approves nothing."""
    found = [_APPROVAL_LINE.fullmatch(line) for line in _lines(text)]
    if not found or not all(found):
        return []
    codes = [code.upper() for match in found for code in _CODE_RE.findall(match.group(1))]
    return list(dict.fromkeys(codes))


def not_activated(bot_id: str, messages: list[dict], assertion: str, root=None) -> list[str]:
    """For each pending code that the latest message has an approval line for, though the message approves
    nothing here, the fixed sentence Iris is told. Call it after `activate_from_transcript`."""
    latest = origin.latest_user_message(messages)
    if bot_id != origin.IRIS_ID or latest is None or origin.is_handoff_run(messages, assertion):
        return []
    text = origin.message_text(latest)
    if text.lstrip().startswith(origin.QUESTION_RESPONSE):
        return []
    lines = _lines(text.split(origin.GROUP_TRANSCRIPT, 1)[0])
    tried = dict.fromkeys(
        code.upper() for line in lines if (match := _TRIED.match(line)) for code in _CODE_RE.findall(match.group(1))
    )
    if not tried:
        return []
    pending = {row.get("code") for rows in _all(_folder(root)).values() for row in rows if row.get("status") == "pending"}
    return [NOT_ACTIVATED.format(code=code) for code in tried if code in pending]


def activate_from_transcript(bot_id: str, messages: list[dict], assertion: str, *, thread: str, run: str,
                             now: str, root=None) -> list[str]:
    """Activate the pending lessons that the person's message in this run approves, by the rule above.
    Returns the codes it activated."""
    message = origin.own_live_message(messages, assertion) if bot_id == origin.IRIS_ID else None
    if message is None:
        return []
    text = origin.message_text(message)
    approved = [] if text.lstrip().startswith(origin.QUESTION_RESPONSE) else approval_codes(text)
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
                        approved_in={"thread": thread, "run": run, "message": str(message.get("id") or "")},
                    )
                    activated.append(code)
                    changed = True
                    # D447: the person approved a revision, so the rule it replaces goes, and stays on record.
                    for old in rows:
                        if old.get("code") == row.get("replaces") and old.get("status") == "active":
                            # What the old rule gathered while the revision waited goes on with the new one.
                            _keep(row, _notes(old.get("evidence_notes")), _days(old.get("seen_days")))
                            _retire(old, thread=thread, run=run, now=now)
                            old["replaced_by"] = code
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
