"""Iris's team list, built from the team file at run time and given to her as a run note (D186).

The list of who does what used to be written by hand in Iris's system prompt (agents.yaml, member `freeduet`). It went
stale whenever a member was added, it took about 1,300 characters of a prompt with a hard cap on the light turn of a local
model (D160), and Leo's and Iris's copies had to be kept in step by tests. Now the file's own members are the list: each
member's name, title and role description, in the file's order, read the way `members.load_prompts` reads it (again when
the file changes, so a new member reaches Iris on her next turn, with no restart and no edit to her prompt).

A run note, not a change to her prompt, because a run note reaches every turn, the light turn of a local model included
(segment.py writes the notes after the light filter and transcript.py never drops them), and because a note is built here and
is never read from a run: nothing the person, a page or a caller sends can write into it. It is only for Iris, and it holds
no tool, grants nothing and changes no approval: the hand-off grants and the approval gate are the server's, as before.

An unreadable or missing team file gives no list (no note), never an error: the run goes on, and the hand-off tools still name who
may be asked.
"""

from __future__ import annotations

from pathlib import Path

import yaml

from . import members

IRIS = "freeduet"
HEADER = 'Your team, from the team file ("you" in a line is the person):'

_cache: dict[Path, tuple[float, tuple[str, ...]]] = {}


def lines(path: Path | None = None) -> tuple[str, ...]:
    """One line per member except Iris, `- Name (Title): what the member does`, in the file's order; re-read when the file changes."""
    path = path or members.agents_file()
    try:
        mtime = path.stat().st_mtime
    except OSError:
        return ()
    cached = _cache.get(path)
    if cached and cached[0] == mtime:
        return cached[1]
    try:
        data = yaml.safe_load(path.read_text(encoding="utf-8")) or {}
    except (OSError, yaml.YAMLError):
        return ()
    rows = data.get("agents") if isinstance(data, dict) else None
    found: list[str] = []
    for row in rows if isinstance(rows, list) else []:
        if not isinstance(row, dict) or row.get("id") == IRIS:
            continue
        name, title, work = (str(row.get(key) or "").strip() for key in ("name", "title", "role_description"))
        if name and work:
            found.append(f"- {name} ({title}): {work}" if title else f"- {name}: {work}")
    _cache[path] = (mtime, tuple(found))
    return _cache[path][1]


def notes_for(member, path: Path | None = None) -> list[str]:
    """The note for this run: the team list, only for Iris, else nothing."""
    if getattr(member, "id", None) != IRIS:
        return []
    found = lines(path)
    return [HEADER + "\n" + "\n".join(found)] if found else []
