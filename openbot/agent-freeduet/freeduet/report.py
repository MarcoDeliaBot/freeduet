"""A member's work report, read from its final text, as a checkpoint and a team-log outcome.

Every member closes a piece of work with six lines (the shared rules in agents.yaml): Outcome,
Done, Evidence, Not done and why, Already, Next step. They map to checkpoint fields as
docs/ARCHITECTURE.md §2.5 says:

| Report line | Checkpoint field |
|---|---|
| Outcome: done / partly done, in progress / blocked, failed, needs you | phase: complete / in-progress / blocked |
| Done | completed |
| Evidence | verification |
| Not done and why, with what was tried | blockers; an item that says what was tried also in decisions |
| Already sent, paid, booked, published or deleted | completed, as "Already: ...", with its approval id |
| Next step | next_steps |

"Done" needs evidence and no open next step or blocker; a report that says done without them is
kept in progress, with the reason in `decisions`. "In progress" is work handed to a colleague or
still running, with nothing for the person to do yet. A segment without a report (it ended on a tool
call OpenBot runs, or it answered a question) is in progress too, with the tool names in
`in_progress`; both reach the team log as "in progress". A segment that ended in RUN_ERROR is
blocked, with the error in `blockers`.

Labels are read the way evals/team/checks.ts reads them: optional bullet, heading or bold, the label
(short or as the prompt words it), then a colon or a dash. The last "Outcome" line starts the report.
Italian labels and outcomes (the shared rules give the exact set: Esito, Fatto, Prove, Non fatto e
perché, Già, Prossimo passo; fatto, fatto in parte, in corso, bloccato, fallito, serve te) read
the same.
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field

IN_PROGRESS = "in progress"
OUTCOMES = ("done", "partly done", IN_PROGRESS, "blocked", "failed", "needs you")
ERROR = "error"
PHASE_FOR = {
    "done": "complete",
    "partly done": "in-progress",
    IN_PROGRESS: "in-progress",
    "blocked": "blocked",
    "failed": "blocked",
    "needs you": "blocked",
}
FIELDS = ("outcome", "done", "evidence", "not_done", "already", "next_step")

MAX_ITEMS = 20
MAX_ITEM = 500
MAX_SUMMARY = 200

_LABEL = re.compile(
    r"^\s*(?:#{1,6}\s+)?(?:[-*•>]\s+|\d+[.)]\s+)?(?:\*\*|__|\*|_)?\s*"
    r"(outcome|done|evidence|not done(?: and why| ?/ ?why)?(?:(?:,? | ?/ ?)with what (?:you|i) tried)?|already(?: [a-z ,/]+?)?|next steps?"
    r"|esito|fatto|prove|non fatto(?: e perch[eé])?(?:,? con (?:quello|ciò|cio) che (?:hai|ho) provato)?"
    r"|gi[àa](?: [a-zàèéìòù ,/]+?)?|prossim[oi] pass[oi])"
    r"\s*(?:\*\*|__|\*|_)?\s*[:—–-]\s*(?:\*\*|__|\*|_)?\s*(.*)$",
    re.IGNORECASE,
)
_LIST_OR_INDENTED = re.compile(r"^(?:\s{2,}|\t|\s*[-*•]\s|\s*\d+[.)]\s)")
_BULLET = re.compile(r"^\s*(?:[-*•]\s+|\d+[.)]\s+)")
_NOTHING = re.compile(
    r"(?:nothing|none|n/?a|no|-+|—|–|nessun[oa]?|niente|nulla)(?: (?:yet|else|so far|to report))?",
    re.IGNORECASE,
)
_TRIED = re.compile(r"\b(?:tried|attempted|attempts?|retried)\b", re.IGNORECASE)
_UUID = re.compile(r"\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b", re.IGNORECASE)
_APPROVAL_REF = re.compile(
    r"\bapproval(?:\s+id)?\s*[:#]?\s*((?=[A-Za-z0-9_-]*\d)[A-Za-z0-9][A-Za-z0-9_-]{2,63})", re.IGNORECASE
)


# Italian outcomes, longest first, mapped to the canonical English ones.
_ITALIAN_OUTCOMES = (
    ("fatto in parte", "partly done"),
    ("parzialmente fatto", "partly done"),
    ("fatto", "done"),
    ("in corso", IN_PROGRESS),
    ("bloccat", "blocked"),
    ("fallit", "failed"),
    ("serve te", "needs you"),
)


# The next step a checkpoint gets when the report names none: by outcome, else by phase.
_NEXT_STEP = {
    "needs you": "Wait for the person's answer",
    IN_PROGRESS: "Wait for the work under way to finish",
    "in-progress": "Finish what is not done yet",
    "blocked": "Resolve the blocker, then try again",
}


def _field_of(label: str) -> str:
    lower = label.lower()
    if lower in ("outcome", "esito"):
        return "outcome"
    if lower in ("done", "fatto"):
        return "done"
    if lower in ("evidence", "prove"):
        return "evidence"
    if lower.startswith(("not done", "non fatto")):
        return "not_done"
    if lower.startswith(("already", "già", "gia")):
        return "already"
    return "next_step"


def canonical_outcome(raw: str) -> str | None:
    """The outcome a report's first line names, in English, or None when it names none."""
    raw = raw.lower().strip(" .*_")
    for name in sorted(OUTCOMES, key=len, reverse=True):
        if raw.startswith(name):
            return name
    for prefix, name in _ITALIAN_OUTCOMES:
        if raw.startswith(prefix):
            return name
    return None


def _clean(item: str) -> str:
    item = _BULLET.sub("", item).strip()
    item = re.sub(r"^(?:\*\*|__)|(?:\*\*|__)$", "", item).strip()
    return item[:MAX_ITEM].strip()


def _is_nothing(items: list[str]) -> bool:
    return len(items) == 1 and bool(_NOTHING.fullmatch(items[0].strip(" \"'“”‘’.*_")))


@dataclass(frozen=True)
class Report:
    outcome: str
    fields: dict[str, list[str]]

    def items(self, name: str) -> list[str]:
        """A field's items, with "nothing", "none" and the like read as no items."""
        values = self.fields.get(name, [])
        if name == "already" and values and values[0].strip(" \"'“”*_").lower().startswith(
            ("nothing", "niente", "nulla", "nessun")
        ):
            return []
        return [] if _is_nothing(values) else values


def _scan(text: str) -> tuple[list[str], int, int, dict[str, list[str]]] | None:
    """The last report in `text`: its lines, where it starts and ends (exclusive), its fields."""
    lines = (text or "").replace("\r\n", "\n").split("\n")
    matches = [_LABEL.match(line) for line in lines]
    starts = [i for i, match in enumerate(matches) if match and _field_of(match.group(1)) == "outcome"]
    if not starts:
        return None
    fields: dict[str, list[str]] = {}
    current = None
    end = starts[-1]
    for index in range(starts[-1], len(lines)):
        line, match = lines[index], matches[index]
        if match:
            name = _field_of(match.group(1))
            if name in fields:
                break  # a second report, or a stray label after this one
            value = _clean(match.group(2).rstrip("*_ "))
            fields[name] = [value] if value else []
            current = name
            end = index + 1
            continue
        if not line.strip():
            continue
        if current == "next_step" and not _LIST_OR_INDENTED.match(line):
            break  # text after the report
        if current is not None and len(fields[current]) < MAX_ITEMS:
            item = _clean(line)
            if item:
                fields[current].append(item)
        end = index + 1
    return lines, starts[-1], end, fields


def labelled_fields(text: str) -> frozenset[str]:
    """D331: the report fields that have a labelled line ("- Non fatto e perché: ...") ANYWHERE in `text`, not only in a block at its
    end: a reply that has written some of its report lines before a question still has written them."""
    found: set[str] = set()
    for line in (text or "").splitlines():
        match = _LABEL.match(line)
        if match and _clean(match.group(2).rstrip("*_ ")):
            found.add(_field_of(match.group(1)))
    return frozenset(found)


def lines_for(text: str, wanted: frozenset[str] | set[str]) -> str | None:
    """D331: the labelled lines of `text` for the fields in `wanted`, each with the list items under it, once each and in report order,
    or None unless every wanted field is there (a partial answer is not used)."""
    lines = (text or "").splitlines()
    taken: dict[str, list[str]] = {}
    current: str | None = None
    for line in lines:
        match = _LABEL.match(line)
        if match:
            name = _field_of(match.group(1))
            current = name if name in wanted and name not in taken else None
            if current is not None:
                taken[current] = [line.rstrip()]
            continue
        if current is not None and line.strip() and _LIST_OR_INDENTED.match(line) and len(taken[current]) < MAX_ITEMS:
            taken[current].append(line.rstrip())
        elif not line.strip():
            continue
        else:
            current = None
    if set(taken) != set(wanted) or "outcome" in taken and canonical_outcome(_clean(_LABEL.match(taken["outcome"][0]).group(2))) is None:
        return None
    return "\n".join(line for name in FIELDS if name in taken for line in taken[name])


def parse_report(text: str) -> Report | None:
    """The report at the end of `text`, or None when there is none or its outcome is not one of
    done, partly done, in progress, blocked, failed, needs you."""
    scanned = _scan(text)
    if scanned is None:
        return None
    fields = scanned[3]
    outcome = canonical_outcome(" ".join(fields.get("outcome", [])))
    if outcome is None:
        return None
    return Report(outcome=outcome, fields=fields)


def report_block(text: str) -> str | None:
    """The last complete report in `text`, as written: from its Outcome line to its Next step and
    nothing around it. None unless all six lines are there and the outcome is a known one."""
    scanned = _scan(text)
    if scanned is None:
        return None
    lines, start, end, fields = scanned
    if set(fields) != set(FIELDS) or canonical_outcome(" ".join(fields.get("outcome", []))) is None:
        return None
    return "\n".join(line.rstrip() for line in lines[start:end]).strip()


def approval_ids(items: list[str]) -> list[str]:
    """Approval ids named in the Already line: UUIDs, or what follows the word "approval"."""
    found: list[str] = []
    for item in items:
        for match in [*_UUID.finditer(item), *_APPROVAL_REF.finditer(item)]:
            value = match.group(1) if match.re is _APPROVAL_REF else match.group(0)
            if value not in found and not any(value in other for other in found):
                found.append(value)
    return found[:MAX_ITEMS]


@dataclass(frozen=True)
class SegmentFacts:
    """What one segment did, as the runtime saw it."""

    text: str
    objective: str
    handed_tools: list[str] = field(default_factory=list)  # calls left for OpenBot to run
    constraints: list[str] = field(default_factory=list)
    error: str | None = None


@dataclass(frozen=True)
class Assessment:
    """A checkpoint (phase and state) and the team log's outcome, summary and approvals."""

    phase: str
    state: dict
    outcome: str
    summary: str
    approvals: list[str] | str | None  # ids, "nothing", or None when there is no Already line


def _unique(values: list[str]) -> list[str]:
    seen: list[str] = []
    for value in values:
        if value and value not in seen:
            seen.append(value)
    return seen


def _one_line(text: str, limit: int = MAX_SUMMARY) -> str:
    flat = " ".join((text or "").split())
    return flat if len(flat) <= limit else flat[: limit - 1].rstrip() + "…"


def _state(facts: SegmentFacts, **lists) -> dict:
    state = {
        "objective": facts.objective.strip() or "Continue the conversation in this thread",
        "constraints": [item for item in facts.constraints if item and item.strip()],
        "completed": [],
        "decisions": [],
        "in_progress": [],
        "changed_files": [],
        "verification": [],
        "blockers": [],
        "next_steps": [],
    }
    for name, values in lists.items():
        state[name] = [value for value in values if value and value.strip()]
    return state


def _from_report(facts: SegmentFacts, report: Report) -> Assessment:
    done, evidence = report.items("done"), report.items("evidence")
    not_done, already, next_steps = report.items("not_done"), report.items("already"), report.items("next_step")
    decisions = [f"Failed attempt: {item}" for item in not_done if _TRIED.search(item)]
    blockers = list(not_done)
    phase = PHASE_FOR[report.outcome]
    if phase == "complete" and (not evidence or blockers or next_steps):
        phase = "in-progress"
        reason = "no evidence" if not evidence else "an open next step or blocker"
        decisions.append(f"Reported done, kept in progress: {reason}")
        if not next_steps:
            next_steps = ["Confirm the result with evidence"]
    if phase == "blocked" and not blockers:
        blockers = [f"Reported {report.outcome} without saying why"]
    if phase != "complete" and not next_steps:
        next_steps = [_NEXT_STEP.get(report.outcome) or _NEXT_STEP[phase]]
    state = _state(
        facts,
        completed=[*done, *(f"Already: {item}" for item in already)],
        decisions=decisions,
        verification=evidence,
        blockers=blockers,
        next_steps=next_steps,
    )
    if report.outcome in ("blocked", "failed", "needs you") and not_done:
        summary = not_done[0]
    else:
        summary = next((items[0] for items in (done, not_done, next_steps) if items), facts.objective)
    if "already" not in report.fields:
        approvals = None
    else:
        approvals = approval_ids(already) if already else "nothing"
    return Assessment(phase, state, report.outcome, _one_line(summary), approvals)


def assess(facts: SegmentFacts) -> Assessment:
    """The checkpoint and the team-log outcome for one segment. The state always passes
    checkpoints.validate_state for its phase."""
    tools = _unique(facts.handed_tools)
    if facts.error is not None:
        error = facts.error.strip() or "The turn ended with an error."
        state = _state(
            facts,
            in_progress=tools,
            blockers=[f"Error: {_one_line(error, MAX_ITEM)}"],
            next_steps=["Run the turn again once the error is resolved"],
        )
        return Assessment("blocked", state, ERROR, _one_line(error), None)
    report = None if tools else parse_report(facts.text)
    if report is not None:
        return _from_report(facts, report)
    if tools:
        next_steps = [f"Continue once {', '.join(tools)} has a result"]
        summary = f"Waiting on {', '.join(tools)}"
    else:
        next_steps = ["Wait for the person's next message"]
        first = next((line for line in (facts.text or "").splitlines() if line.strip()), "")
        summary = first or facts.objective
    state = _state(facts, in_progress=tools, next_steps=next_steps)
    return Assessment("in-progress", state, IN_PROGRESS, _one_line(summary), None)


# ── D313: the report's labels in the language of the reply ───────────────────────────────────────
#
# A small model often writes an Italian reply and then closes it with "Outcome: done" (the instruction says to use the reply's language,
# and it does not). The readers above take both sets of labels, so nothing breaks; but the person reads a half-English report. The
# service therefore writes the labels and the outcome word of a report in the language of the reply before the person sees them, with
# the same two sets this module already reads. Only English and Italian are known: a reply in any other language is left as it is.
# The words after the labels are never touched.

_LABELS = {
    "it": {
        "outcome": "Esito", "done": "Fatto", "evidence": "Prove", "not_done": "Non fatto e perché", "already": "Già",
        "next_step": "Prossimo passo",
    },
    "en": {
        "outcome": "Outcome", "done": "Done", "evidence": "Evidence", "not_done": "Not done and why", "already": "Already",
        "next_step": "Next step",
    },
}
_OUTCOME_WORDS = {
    "it": {"done": "fatto", "partly done": "fatto in parte", IN_PROGRESS: "in corso", "blocked": "bloccato", "failed": "fallito", "needs you": "serve te"},
    "en": {name: name for name in OUTCOMES},
}
_STEMS = ("bloccat", "fallit")  # Italian outcomes that end in a vowel that varies (bloccato, bloccata)

_STOPWORDS = {
    "it": frozenset(
        "il lo la le gli un una uno di che è e per con non sono del della nel nella questo questa come più ho hai ha al alla dei delle "
        "anche ma se si da in su tra fra ecco ti tuo tua mi sei siamo cosa quando dove perché poi ancora molto".split()
    ),
    "en": frozenset(
        "the and of to is are in that for with this it as on was be not have you your from by an at or will can has here there what when "
        "which about more also then".split()
    ),
}
_WORD = re.compile(r"[^\W\d_]+", re.UNICODE)
_LANGUAGE_WINDOW = 4000  # characters read, from the end of what came before the report
_MIN_STOPWORDS = 3


def language_of(text: str) -> str | None:
    """"it" or "en" when `text` is clearly one of the two (by its common small words), else None: too short, mixed or another language."""
    words = [word.lower() for word in _WORD.findall((text or "")[-_LANGUAGE_WINDOW:])]
    counts = {code: sum(1 for word in words if word in stop) for code, stop in _STOPWORDS.items()}
    best, other = ("it", "en") if counts["it"] >= counts["en"] else ("en", "it")
    if counts[best] < _MIN_STOPWORDS or counts[best] < 2 * counts[other]:
        return None
    return best


def _outcome_span(value: str) -> int:
    """How many characters at the start of `value` are an outcome word (English or Italian), 0 when none."""
    lower = value.lower()
    for name in sorted(OUTCOMES, key=len, reverse=True):
        if lower.startswith(name):
            return len(name)
    for prefix, _ in _ITALIAN_OUTCOMES:
        if lower.startswith(prefix):
            end = len(prefix)
            while prefix in _STEMS and end < len(value) and value[end].isalpha():
                end += 1
            return end
    return 0


_NOTHING_WORDS = {True: ("nothing", "none"), False: ("niente", "nulla", "nessuno", "nessuna")}  # keyed by "the target is Italian": the words to change


def _localized_line(line: str, match: re.Match, code: str) -> str:
    field_name = _field_of(match.group(1))
    out = line[: match.start(1)] + _LABELS[code][field_name] + line[match.end(1) : match.start(2)]
    value = match.group(2)
    if field_name == "outcome":
        outcome = canonical_outcome(value)
        span = _outcome_span(value)
        if outcome is not None and span:
            value = _OUTCOME_WORDS[code][outcome] + value[span:]
    elif value.strip(" .*_").lower() in _NOTHING_WORDS[code == "it"]:
        value = value.replace(value.strip(" .*_"), "niente" if code == "it" else "nothing", 1)  # "Already: nothing" in the reply's language
    return out + value + line[match.end(2) :]


_LABEL_WORDS = {
    "it": ("esito", "fatto", "prove", "non fatto", "già", "gia", "prossimo passo", "prossimi passi"),
    "en": ("outcome", "done", "evidence", "not done", "already", "next step", "next steps"),
}
_LINE_START = re.compile(r"^\s*(?:#{1,6}\s+)?(?:[-*•>]\s+|\d+[.)]\s+)?(?:\*\*|__|\*|_)?\s*")
_BARE_MARKS = re.compile(r"[\s#>*•_\-\d.)]+")
_HOLD_LIMIT = 120  # a line that starts like a label is held back until its end, but never longer than this many characters


def _may_be_label(partial: str, words: tuple[str, ...]) -> bool:
    """Whether the start of a line could still turn out to be a label among `words` (so it is held back until the line is whole)."""
    if len(partial) > _HOLD_LIMIT:
        return False
    word = _LINE_START.sub("", partial, count=1).lower()
    if not word or _BARE_MARKS.fullmatch(word):
        return True  # nothing yet, or only the start of a list mark, a heading or a bold
    return any(label.startswith(word) or word.startswith(label) for label in words)


_FENCE = re.compile(r"^ {0,3}(`{3,}|~{3,})(.*)$")


class LiveLocalizer:
    """D313. Writes a report's labels and outcome word in the language of the reply, over text that arrives in pieces.

    `feed` returns what may be shown now; `flush` the rest, at the end of a message. A line goes through unchanged unless it is a
    label line of a report whose Outcome line was seen in this reply, and the reply before it is clearly Italian or English (`language_of`)
    and the other one from the label's. Only a line that starts like a label is held back, and only until its end."""

    def __init__(self, before: str = ""):
        self._shown = before  # the reply so far, as shown: it tells the language
        self._pending = ""  # the start of a line that may be a label
        self._mid_line = False  # a line is under way that was already shown in part
        self._language: str | None = None  # the language of the report under way, from its Outcome line
        self._fence: str | None = None  # D316: the opening fence of the code block under way; nothing inside one is ever relabelled
        self._head = ""  # the first characters of a line already shown in part, so its fence (if it is one) is still noted at its end

    def _note_fence(self, line: str) -> None:
        """D316. Opening and closing fences (``` and ~~~, a closing one at least as long as the opening one and with nothing after it)."""
        match = _FENCE.match(line)
        if match is None:
            return
        fence, rest = match.groups()
        if self._fence is None:
            if fence[0] == "`" and "`" in rest:
                return  # an inline span such as ```x```, not a fence
            self._fence = fence
        elif fence[0] == self._fence[0] and len(fence) >= len(self._fence) and not rest.strip():
            self._fence = None

    def feed(self, chunk: str) -> str:
        data = self._pending + chunk
        self._pending = ""
        out: list[str] = []

        def show(piece: str) -> None:
            out.append(piece)
            self._shown += piece  # a later line of this same piece is read against it

        while data:
            if self._mid_line:
                cut = data.find("\n")
                if cut < 0:
                    show(data)
                    self._head = (self._head + data)[:80]
                    break
                show(data[: cut + 1])
                self._note_fence((self._head + data[:cut])[:80] if self._head else data[:cut])
                data, self._mid_line, self._head = data[cut + 1 :], False, ""
                continue
            cut = data.find("\n")
            if cut >= 0:
                show(self._line(data[:cut]) + "\n")
                data = data[cut + 1 :]
                continue
            if self._holds(data):
                self._pending = data
            else:
                show(data)
                self._mid_line, self._head = True, data[:80]
            break
        return "".join(out)

    def _holds(self, partial: str) -> bool:
        """Only a line that could be a label of the OTHER language than the reply's is held: in any doubt about the language nothing is."""
        if self._fence is not None or not _may_be_label(partial, _LABEL_WORDS["it"] + _LABEL_WORDS["en"]):
            return False  # inside a code block nothing is held
        target = self._language or language_of(self._shown)
        return target is not None and _may_be_label(partial, _LABEL_WORDS["en" if target == "it" else "it"])

    def flush(self) -> str:
        data, self._pending, self._mid_line, self._head = self._pending, "", False, ""
        if data:
            data = self._line(data)
            self._shown += data
        self._language = None  # the report, if there was one, ends with its message
        self._fence = None  # an unclosed block ends with its message
        return data

    def _line(self, line: str) -> str:
        if self._fence is not None or _FENCE.match(line):
            self._note_fence(line)  # a fence line, or a line inside a code block: shown exactly as it came (D316)
            return line
        match = _LABEL.match(line)
        if match is None:
            return line
        field_name = _field_of(match.group(1))
        if field_name == "outcome":
            if canonical_outcome(match.group(2)) is None:
                return line
            self._language = language_of(self._shown)
        if self._language is None:
            return line
        return _localized_line(line, match, self._language)


def localize(text: str, before: str = "") -> str:
    """`text` with its report, if it has one, written in the language of what comes before it (and of `before`, the reply so far)."""
    live = LiveLocalizer(before)
    return live.feed(text) + live.flush()
