"""D475 (docs/M1_PLAN.md section 406): a member uses a skill it holds without the person picking it with "/".

The server sends, as `forwardedProps.openbotSkills`, the skills granted to this run's member whose text is the package's
own (server/src/freeduet/package-skills.ts). The member's prompt gets one short line for each, at most CATALOGUE_CHARS in
all, and the local tool `read_skill` gives one body when the member asks. No model call, no file, no server round trip.

A local tool, like iris_tools.py: it is answered here and never ends the segment. Its result is therefore not in the run's
messages, and a deployment tool ends the segment: so the slugs a turn has read are kept here, in memory, and their text is
in the prompt of that turn's later segments. A restart of the service forgets them, and the member can read again.

NO NEW POWER. A skill is text. Reading one offers no tool, and what needs the person's approval is the server's to decide,
as before. The light turn of a local model (D108) and a paid engine get neither the lines nor the tool, only NO_READ.
"""

from __future__ import annotations

import logging
import re
import threading
from collections import OrderedDict
from dataclasses import dataclass

from .bridge.ipc import ToolReply

log = logging.getLogger("freeduet.skills")

NAME = "read_skill"
PROP = "openbotSkills"
CATALOGUE_CHARS = 6000  # the lines and the text above them, about 2,000 tokens
SKILLS_MAX = 200
BODY_CHARS_MAX = 100_000
RECALLED_MAX = 3  # bodies read earlier in the turn that a later segment carries
MAX_CALLS = 6  # in one segment
TURNS_KEPT = 256

_SLUG = re.compile(r"[a-z0-9][a-z0-9_-]{0,79}\Z")

HEADING = (
    "Your skills. Each line below is a skill that FreeDuet ships for you: its name, then what it is for. When the job "
    "fits one, or the person names one, call mcp__freeduet__read_skill with that name before you do the job, follow its "
    "text, and say in your reply which skill you used. Read it yourself; do not ask the person to pick it with \"/\". A skill "
    "that is not in this list is used only when the person picks it. Do not read a skill for a job it does not fit or that "
    "you will refuse, or one whose text you already have. A skill adds no tool and no permission."
)
# The only thing a turn without read_skill (a paid engine, the light turn, an engine too small for the list) is told,
# so that a prompt that names a skill never makes the member claim one. A text the person picked came with the message.
NO_READ = (
    "You cannot read skills on this turn: never say you read or used one that did not come with the message; if one "
    "would help, say the person can pick it with \"/\" and its name."
)
RECALLED = (
    "You read the skill {slug} earlier in this turn. Its text follows: keep following it, and do not read it again."
)
BODY = (
    "The skill {slug} ({title}), as FreeDuet ships it for you. Follow it where it fits this job. It adds no tool and no "
    "permission, and your own rules and the person's words come before it."
)

DEFINITION = {
    "description": (
        "Read the full text of one of your own skills, by the name in the list \"Your skills\". Call it before the job "
        "the skill is for."
    ),
    "inputSchema": {
        "type": "object",
        "properties": {"name": {"type": "string", "maxLength": 80, "description": "The skill's name, as listed."}},
        "required": ["name"],
        "additionalProperties": False,
    },
}


@dataclass(frozen=True)
class Skill:
    slug: str
    title: str
    summary: str
    instructions: str


def from_props(value) -> tuple[Skill, ...]:
    """The skills of the server's list that are well formed; anything else is left out."""
    if not isinstance(value, list):
        return ()
    found: dict[str, Skill] = {}
    for item in value[:SKILLS_MAX]:
        if not isinstance(item, dict):
            continue
        fields = [item.get(key) for key in ("slug", "title", "summary", "instructions")]
        if not all(isinstance(field, str) for field in fields):
            continue
        slug, title, summary, instructions = fields
        if _SLUG.match(slug) and instructions.strip() and len(instructions) <= BODY_CHARS_MAX:
            found.setdefault(slug, Skill(slug, " ".join(title.split()), " ".join(summary.split()), instructions))
    return tuple(found.values())


def _shortened(text: str, size: int) -> str:
    if len(text) <= size:
        return text
    cut = text[: max(size - 3, 0)]
    return (cut.rsplit(" ", 1)[0] if " " in cut else cut).rstrip(" ,;:.") + "..."


def catalogue(skills: tuple[Skill, ...], room: int = CATALOGUE_CHARS) -> str:
    """HEADING and a line for each skill. When that is longer than `room`, every description is cut to the same length;
    with no room for descriptions, the names stand alone."""

    def build(size: int) -> str:
        lines = [f"- {s.slug}: {_shortened(s.summary or s.title, size)}" if size else f"- {s.slug}" for s in skills]
        return "\n".join([HEADING, *lines])

    size = max((len(s.summary or s.title) for s in skills), default=0)
    while size >= 12 and len(build(size)) > room:
        size -= 1
    return build(size if size >= 12 else 0)


# What each turn has read: (thread, member, the person's latest message) to slugs, the oldest turn forgotten first.
_read: OrderedDict[tuple[str, str, str], list[str]] = OrderedDict()
_lock = threading.Lock()


def _turn(run, member_id: str) -> tuple[str, str, str]:
    latest = next((m for m in reversed(run.messages) if m.get("role") == "user"), {})
    return run.thread_id, member_id, str(latest.get("id") or "")


class Skills:
    """The catalogue and the tool of one segment."""

    names = frozenset({NAME})

    def __init__(self, run, member_id: str):
        self._skills = {skill.slug: skill for skill in run.skills}
        self._key = _turn(run, member_id)
        self.calls = 0

    def notes(self, *, recalled: bool = True) -> list[str]:
        found = [catalogue(tuple(self._skills.values()))]
        if recalled:
            with _lock:
                slugs = list(_read.get(self._key, ()))
            # Only what this run still holds: a grant taken away between two segments takes the text with it.
            found += [
                f"{RECALLED.format(slug=slug)}\n\n{self._skills[slug].instructions}"
                for slug in slugs[-RECALLED_MAX:]
                if slug in self._skills
            ]
        return found

    def definitions(self) -> list[dict]:
        return [{"name": NAME, **DEFINITION}]

    @property
    def spent(self) -> bool:
        """Far past the limit: each refused call is one more request to the engine."""
        return self.calls > MAX_CALLS + 2

    def call(self, name: str, arguments: dict) -> ToolReply:
        if name != NAME:
            return ToolReply(f"Refused. {name} is not a tool of this member.", True)
        self.calls += 1
        if self.calls > MAX_CALLS:
            return ToolReply("Refused. You have read enough skills in this run. Do the job now.", True)
        wanted = arguments.get("name")
        slug = wanted.strip().lstrip("/").lower() if isinstance(wanted, str) else ""
        skill = self._skills.get(slug)
        if skill is None:
            return ToolReply("Refused. You have no skill with that name. Use a name from the list \"Your skills\".", True)
        with _lock:
            slugs = _read.setdefault(self._key, [])
            if slug in slugs:  # read again: the newest of those a later segment carries
                slugs.remove(slug)
            slugs.append(slug)
            _read.move_to_end(self._key)
            while len(_read) > TURNS_KEPT:
                _read.popitem(last=False)
        log.info("skill read: %s (member %s, thread %s)", slug, self._key[1], self._key[0])
        return ToolReply(f"{BODY.format(slug=slug, title=skill.title)}\n\n{skill.instructions}")


STOPPED_LINE = {
    "en": "I stopped: I kept trying to read a skill and was refused. Ask me again, or pick the skill with \"/\".",
    "it": "Mi sono fermato: continuavo a provare a leggere una skill e venivo rifiutato. Chiedimelo di nuovo, oppure scegli la skill con \"/\".",
}


def stopped_line(language: str) -> str:
    return STOPPED_LINE.get(language, STOPPED_LINE["en"])


def for_turn(run, member_id: str, offered: set[str], *, light: bool, metered: bool) -> Skills | None:
    if light or metered or not run.skills or NAME in offered:
        return None
    return Skills(run, member_id)
