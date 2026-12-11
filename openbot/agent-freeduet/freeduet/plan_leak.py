"""A model's own planning about tools and instructions, written as the visible reply (D331).

THE PROBLEM. On 9 December 2026 a gateway engine (a free-router model) opened a reply to the person with about 3,000 characters of
its own reasoning ("I'll start by calling suggest_replies ... Wait, I need to look at the channel info ... the instruction says ..."),
and the real greeting stood at the very end. The person read all of it. D116 already holds back a message that IS a tool call written
as text; this is the sibling case: a message that is the model thinking aloud about its tools and its instructions.

THE RULE (conservative on purpose: a real answer is never hidden). A message is leaked planning only when ALL of these hold:

1. it is grounded in this turn: it names a tool from THIS turn's tool list (as a whole identifier), or it repeats a run of eight words
   from this turn's own system instructions;
2. it has a planning marker, a first-person intention to call or output a tool ("I'll call", "let me call", "I need to output the tool
   call", "devo chiamare") or the words "tool call" / "function call";
3. it has a strong reasoning marker: a reference to its instructions ("the instruction says", "according to the system prompt", "le
   istruzioni dicono"), a quotation of this turn's system text, or at least two self-corrections opening sentences ("Wait,", "Hmm,",
   "Actually,", "Okay so").

A reply that explains in good faith ("Let me explain how the export works") has no marker of kind 2 and 3 together with a tool name, and
an answer that says "I'll call the search tool once you approve" has no reasoning marker: both are shown unchanged. The router uses this
only for an engine that runs on an address (a gateway or a local model), only when the turn offered tools, and only for a message that
came before any real tool call of the attempt. Nothing is parsed, run or forwarded.
"""

from __future__ import annotations

import re
from collections.abc import Iterable

#: The failure kind the router records, like ``tools_as_text.TOOLS_AS_TEXT``: a model choice, not an engine's health.
PLAN_LEAK = "plan_leak"

#: A work bound: a longer message is read at its start and its end.
MAX_READ = 30_000
#: The words of a run that must match this turn's system instructions word for word.
QUOTE_WORDS = 8
MIN_NAME = 6

_INTENT = re.compile(
    r"\b(?:i['’]ll|i will|let me|i need to|i should|i must|i['’]m going to|i am going to|going to|devo|dovrei|ora chiamo|chiamo)\s+"
    r"(?:(?:first|now|just|then|also|once|start by|begin by|prima|adesso)\s+)*"
    r"(?:call(?:ing)?|invok(?:e|ing)|output(?:ting)?|emit|issue|make the|chiamare|usare lo strumento|scrivere la chiamata)\b",
    re.IGNORECASE,
)
_TOOL_WORDS = re.compile(r"\b(?:tool|function)[- ]calls?\b|\bchiamata (?:allo|a uno) strumento\b", re.IGNORECASE)
_INSTRUCTION = re.compile(
    r"\b(?:the|my|these|your|le|queste)\s+(?:system\s+)?(?:instructions?|system prompt|prompt|istruzioni)\s+"
    r"(?:says?|state[sd]?|tells?|require[sd]?|requested|specif\w+|dic(?:e|ono)|richied\w+)\b"
    r"|\baccording to (?:the|my) (?:system )?(?:instructions?|prompt)\b|\bsecondo le istruzioni\b",
    re.IGNORECASE,
)
_SELF_CORRECTION = re.compile(r"(?:^|[.!?:\n])\s*(?:wait|hmm+|actually|okay,? so|ok,? so|aspetta|ah no)\b[,.…!\s]", re.IGNORECASE)
_WORD = re.compile(r"[\w'’]+", re.UNICODE)


def tool_names(tools: Iterable[object]) -> frozenset[str]:
    """The identifiers a model could name for this turn's tools: each tool's name and its last ``__`` part, long enough not to be a
    common word."""
    names: set[str] = set()
    for tool in tools:
        name = tool.get("name") if isinstance(tool, dict) else tool
        if not isinstance(name, str):
            continue
        for part in {name, name.rsplit("__", 1)[-1]}:
            if len(part) >= MIN_NAME and ("_" in part or len(part) >= 9):
                names.add(part)
    return frozenset(names)


def _words(text: str) -> list[str]:
    return [w.lower() for w in _WORD.findall(text)]


def instruction_runs(texts: Iterable[str]) -> frozenset[tuple[str, ...]]:
    """Every run of ``QUOTE_WORDS`` words of this turn's system instructions, to tell a quotation from a coincidence."""
    runs: set[tuple[str, ...]] = set()
    for text in texts:
        words = _words(text)
        for i in range(0, max(len(words) - QUOTE_WORDS + 1, 0)):
            runs.add(tuple(words[i:i + QUOTE_WORDS]))
    return frozenset(runs)


def system_texts(messages: Iterable[object], context: Iterable[object] = ()) -> list[str]:
    """The text of the run's system or developer messages, which a model might quote."""
    out: list[str] = []
    for message in messages:
        if isinstance(message, dict) and message.get("role") in ("system", "developer"):
            content = message.get("content")
            if isinstance(content, str):
                out.append(content)
            elif isinstance(content, list):
                out.append(" ".join(p.get("text", "") for p in content if isinstance(p, dict) and isinstance(p.get("text"), str)))
    return out


def _names_a_tool(text: str, names: frozenset[str]) -> bool:
    return any(re.search(rf"(?<![\w]){re.escape(name)}(?![\w])", text) for name in names)


def _quotes(text: str, runs: frozenset[tuple[str, ...]]) -> bool:
    if not runs:
        return False
    words = _words(text)
    return any(tuple(words[i:i + QUOTE_WORDS]) in runs for i in range(0, max(len(words) - QUOTE_WORDS + 1, 0)))


def _read(text: str) -> str:
    return text if len(text) <= MAX_READ else text[: MAX_READ // 2] + "\n" + text[-MAX_READ // 2:]


def may_be_planning(text: str, names: frozenset[str]) -> bool:
    """A weak, early signal (used only to decide whether to keep holding a message back): a tool name of this turn, or a planning or
    reasoning marker. The router asks it of the first part of a message; the verdict is :func:`is_leaked_planning`."""
    read = _read(text)
    return _names_a_tool(read, names) or any(p.search(read) for p in (_INTENT, _TOOL_WORDS, _INSTRUCTION, _SELF_CORRECTION))


def is_leaked_planning(text: object, names: frozenset[str], runs: frozenset[tuple[str, ...]] = frozenset()) -> bool:
    """Whether a whole assistant message is the model's own planning about tools and instructions (rule in the module doc)."""
    if not isinstance(text, str) or not text.strip() or not (names or runs):
        return False
    read = _read(text)
    quotes = _quotes(read, runs)
    if not (_names_a_tool(read, names) or quotes):
        return False
    planning = _INTENT.search(read) is not None or _TOOL_WORDS.search(read) is not None
    # Reasoning is strong: a reference to the instructions, a quotation of this turn's system text, or a self-correction said twice. One
    # "Actually," or "Wait," in a short real answer is not enough.
    reasoning = quotes or _INSTRUCTION.search(read) is not None or len(_SELF_CORRECTION.findall(read)) >= 2
    return planning and reasoning
