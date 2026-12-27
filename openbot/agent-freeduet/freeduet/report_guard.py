"""The report guard: a turn that did work never ends without its six-line report.

The shared rules (examples/freeduet/agents.yaml) make every member close a turn in which it did or
stopped work with the report (Outcome, Done, Evidence, Not done and why, Already, Next step). The
report is what the checkpoint and the team log are written from, and the team log is how Iris learns
about work she did not hand out (docs/M1_PLAN.md D15). In live runs two or three turns a run still
ended without one (iris-3, otto-1, vera-5: "no Outcome line", issue #19), so that work was invisible
to her.

THE RULE. When a segment ends the turn (the CLI's final result, no call left for OpenBot to run, no
hand-off waiting for the person, no error) and its text holds no report (report.parse_report), the
guard asks once, if the turn did work. Whether it did is the shared rules' no-report sentence
(NO_REPORT_RULE in evals/team/checks.ts, `isWork` there, clause by clause):

    "Skip the report only when the person's message is just a greeting, or ends with a question you
    answer from what you already know (a safety warning included), with no attached file and no
    tool call."

So the turn did work when this turn made a tool call (in this segment, Iris's own tools included,
or in an earlier segment since the person's message), when the person's message carries an attached
file (a non-text part, or an eval's "[fixture: ...]" description), or when that message is neither
just a greeting nor ends with a question. A greeting or a question answered from what the member
knows never gets the guard.

TWO TURNS THAT USE NO TOOL AND GET NO GUARD, both declared in the team's prompts
(examples/freeduet/agents.yaml, Iris's "First day, and the first message about work"):
- the first day's question (the person's first message is the first-day frame, openbot/shared/
  first-day.ts): Iris asks what the person's work is, and nothing else is written;
- a proposal from knowledge: Iris, with no tool call this turn, answers a description of work with at
  most six lines, the last ending in a question, and a line that starts with a colleague's name (the
  names are the ones the team file gives: "You are Leo, ..."). Any tool call, a member created or a
  write made, keeps the report.
Both are exemptions from `turn_did_work` only, decided by `applies`; nothing else changes.

WHAT IT DOES. One more `claude -p` on the same login, locked down like the server's own text calls
(claude_cli.build_text_command: no built-in tools and no MCP server, so no tool exists at all), with
the member's system text and the conversation so far, this segment's reply and calls included, and
INSTRUCTION in place of the usual last line. Only a complete report comes back into the reply: its
six lines are cut out of the answer (report.report_block) and streamed as the end of the same
assistant message. Anything else (a refusal, a rewrite of the reply, a partial report, a failure or
a timeout) adds nothing. Never more than once per turn: the follow-up has no tools, so it cannot
start another segment, and it is never retried. The team log records that the guard asked
(`report_guard`: "added" or "failed").

NO TEXT AT ALL. A turn must never end with nothing for the person. When the engine's final message is
empty (the CLI ended its turn on a tool's error result with no words, found in a live run: jules-3),
the guard above asks for the report as for any turn that did work. If that adds nothing too, or the
turn did no work and the guard never asked, the person gets `no_answer_text`: one fixed sentence that
says the member stopped without an answer and names the last tool it called (its name only: never a
tool result, a page or an argument). segment.py streams it.
"""

from __future__ import annotations

import json
import logging
import re

from . import claude_cli, members, report, team_log, transcript
from .members import Member, MemberError
from .origin import GROUP_TRANSCRIPT, latest_user_message, message_text
from .stream_json import MCP_PREFIX

log = logging.getLogger("freeduet.report_guard")

TIMEOUT_SECONDS = 90.0

ADDED, FAILED = team_log.REPORT_GUARD_VALUES  # what the team log's `report_guard` records

INSTRUCTION = (
    "Your reply above is finished, but it does not end with the work report the shared rules "
    "require. Write that report now and nothing else: the six lines Outcome, Done, Evidence, Not "
    "done and why, Already, Next step, in this order, each on its own line as a list item that starts "
    "with its label and a colon (\"- Outcome: done\"). "
    "Outcome is one of done, partly done, in progress, blocked, failed or needs you. Write it in the "
    "language of your reply above; in Italian use Esito (fatto, fatto in parte, in corso, bloccato, "
    "fallito or serve te), Fatto, Prove, Non fatto e perché, Già, Prossimo passo. Report only what "
    "the conversation above shows: Evidence names only files, links, numbers or tool results that "
    "appear in it; Already names only what a tool there confirmed as sent, paid, booked, published "
    "or deleted, otherwise \"nothing\"; what you cannot show goes under Not done and why. Change "
    "nothing else: do not repeat, correct or continue the reply, call no tool, and write nothing "
    "before the Outcome line or after the Next step line."
)

_LABEL_WORDS = {
    "outcome": "Outcome", "done": "Done", "evidence": "Evidence", "not_done": "Not done and why",
    "already": "Already", "next_step": "Next step",
}


def missing_instruction(present: frozenset[str]) -> str:
    """D331: INSTRUCTION when the reply already has some labelled report lines (before a question, say): it asks for the other lines
    only, so none is written twice. With none present, or all, it is INSTRUCTION itself."""
    wanted = [name for name in report.FIELDS if name not in present]
    if not present or not wanted:
        return INSTRUCTION
    names = ", ".join(_LABEL_WORDS[name] for name in wanted)
    have = ", ".join(_LABEL_WORDS[name] for name in report.FIELDS if name in present)
    return (
        f"Your reply above is finished, but it does not end with the work report the shared rules require; it already has these report lines: {have}. Write ONLY the missing ones, in this order: {names}, each on its "
        "own line as a list item that starts with its label and a colon (\"- Next step: ...\"), in the language of your reply "
        "(in Italian: Esito, Fatto, Prove, Non fatto e perché, Già, Prossimo passo). Outcome is one of done, partly done, in "
        "progress, blocked, failed or needs you (in Italian fatto, fatto in parte, in corso, bloccato, fallito or serve te). Report "
        "only what the conversation above shows: Evidence names only files, links, numbers or tool results that appear in it; "
        "Already names only what a tool there confirmed as sent, paid, booked, published or deleted, otherwise \"nothing\". Do not "
        "write a line the reply already has, do not repeat, correct or continue the reply, call no tool, and write nothing else."
    )


# evals/team/checks.ts, GREETING, isGreeting and endsWithQuestion, as Python.
_GREETING = re.compile(
    r"^(hi|hello|hey|hiya|good (morning|afternoon|evening)|thanks|thank you|ciao|salve|buongiorno|"
    r"buonasera|grazie)(,?\s+(?:[^\W\d_]|['-])+)?$",
    re.IGNORECASE,
)
_SENTENCE_BREAK = re.compile(r"(?<=[.!?])\s+")
_TRAILING_PUNCTUATION = re.compile(r"[\s!.,?]+$")
_TRAILING_CLOSERS = re.compile(r"[\"'”’»)\]\s]+$")
_FIXTURE = re.compile(r"\[fixture:", re.IGNORECASE)

# Iris, the head of the team: the only member that proposes colleagues on the first day (agents.yaml).
IRIS = "freeduet"
# The first sentence of every first-day frame in openbot/shared/first-day.ts. A test in
# tests/test_report_guard.py reads that file and fails if the two drift apart.
FIRST_DAY_MARKER = "This is your first conversation with this person:"
# Each member's prompt opens "You are <Name>, ..." (examples/freeduet/agents.yaml).
_INTRODUCTION = re.compile(r"You are ([A-Z][A-Za-z]+),")
# A line of a proposal starts with a colleague's name, after an optional list mark or bold.
_LEADING_NAME = re.compile(r"^\s*(?:[-*•]\s+)?(?:\*\*)?([A-Z][A-Za-z]+)\b")
PROPOSAL_MAX_LINES = 6  # Iris's proposal is at most six lines (agents.yaml)


def is_greeting(text: str) -> bool:
    """Every sentence is a greeting, optionally with a name ("Hi Iris!")."""
    sentences = [part.strip() for part in _SENTENCE_BREAK.split(text or "") if part.strip()]
    return bool(sentences) and all(_GREETING.match(_TRAILING_PUNCTUATION.sub("", s)) for s in sentences)


def ends_with_question(text: str) -> bool:
    """The last character, past closing quotes and brackets, is a question mark."""
    return _TRAILING_CLOSERS.sub("", (text or "").strip()).endswith(("?", "？"))


def _has_attachment(message: dict) -> bool:
    content = message.get("content")
    if isinstance(content, list) and any(
        isinstance(part, dict) and part.get("type") != "text" for part in content
    ):
        return True
    return bool(_FIXTURE.search(message_text(message)))


def _called_since(messages: list[dict], latest: dict | None) -> bool:
    start = next((i for i, message in enumerate(messages) if message is latest), -1) + 1
    return any(
        message.get("role") == "tool" or (message.get("role") == "assistant" and message.get("toolCalls"))
        for message in messages[start:]
    )


def turn_did_work(messages: list[dict], called_in_segment: bool) -> bool:
    """The shared no-report rule as code: False only for a greeting, or a message ending with a
    question, with no attached file and no tool call in this turn."""
    if called_in_segment:
        return True
    latest = latest_user_message(messages)
    if _called_since(messages, latest):
        return True
    if latest is None:
        return False
    if _has_attachment(latest):
        return True
    text = message_text(latest).split(GROUP_TRANSCRIPT, 1)[0]
    return not (is_greeting(text) or ends_with_question(text))


def is_first_day(text: str) -> bool:
    """The person's message is the first-day frame (openbot/shared/first-day.ts)."""
    return (text or "").startswith(FIRST_DAY_MARKER)


def colleague_names(prompts: dict[str, str] | None = None) -> frozenset[str]:
    """The names of the team's colleagues, Iris excluded, from each member's "You are <Name>," opening.
    Empty when the team file cannot be read: then no proposal is recognised and the guard applies as
    before."""
    try:
        prompts = members.load_prompts() if prompts is None else prompts
    except MemberError:
        return frozenset()
    names = set()
    for member_id, prompt in prompts.items():
        match = _INTRODUCTION.search(prompt or "")
        if member_id != IRIS and match:
            names.add(match.group(1))
    return frozenset(names)


def _names_a_colleague(line: str, names: frozenset[str]) -> bool:
    match = _LEADING_NAME.match(line)
    return match is not None and match.group(1) in names


def is_proposal(reply: str, names: frozenset[str]) -> bool:
    """A proposal of colleagues from knowledge: at most six lines, the last ending in a question, and a
    line that starts with a colleague's name. applies asks this of Iris's turns only."""
    lines = [line for line in (reply or "").splitlines() if line.strip()]
    return (
        1 <= len(lines) <= PROPOSAL_MAX_LINES
        and ends_with_question(reply)
        and any(_names_a_colleague(line, names) for line in lines)
    )


def applies(
    messages: list[dict],
    reply: str,
    called_in_segment: bool,
    member_id: str | None = None,
    names: frozenset[str] = frozenset(),
) -> bool:
    """Whether a turn that ends with `reply` needs the guard. Without any tool call, the first-day
    question and Iris's proposal from knowledge get none (the module's rule)."""
    if report.parse_report(reply) is not None or not turn_did_work(messages, called_in_segment):
        return False
    latest = latest_user_message(messages)
    if called_in_segment or _called_since(messages, latest):
        return True
    if latest is not None and is_first_day(message_text(latest)):
        return False
    return not (member_id == IRIS and is_proposal(reply, names))


class Story:
    """This segment's reply and calls as OpenBot messages, so the follow-up reads the conversation
    the way the next segment would."""

    def __init__(self):
        self.messages: list[dict] = []
        self.called = False
        self.cut = False  # D207: the last engine turn ended at the model's output limit (delivery_guard.py)
        self._turn = 0  # the cannot guard's second turn must not merge into the first one's message ids

    def text(self, message_id: str | None, chunk: str) -> None:
        last = self.messages[-1] if self.messages else None
        key = f"segment-{f'{self._turn}-' if self._turn else ''}{message_id or 'text'}"
        if last is not None and last.get("id") == key and not last.get("toolCalls"):
            last["content"] += chunk
        else:
            self.messages.append({"id": key, "role": "assistant", "content": chunk})

    def next_turn(self) -> None:
        self._turn += 1

    def call(self, call_id: str, name: str, arguments: dict) -> None:
        self.called = True
        self.messages.append(
            {
                "id": f"segment-call-{call_id}",
                "role": "assistant",
                "content": "",
                "toolCalls": [
                    {
                        "id": call_id,
                        "type": "function",
                        "function": {"name": name, "arguments": json.dumps(arguments, ensure_ascii=False)},
                    }
                ],
            }
        )

    def result(self, call_id: str, text: str, is_error: bool) -> None:
        message = {"id": f"segment-result-{call_id}", "role": "tool", "toolCallId": call_id, "content": text}
        if is_error:
            message["error"] = text
        self.messages.append(message)

    def last_text(self) -> str:
        """The text of the last message this segment streamed, which is what the CLI's result carries."""
        last = self.messages[-1] if self.messages else None
        return last["content"] if last and last["role"] == "assistant" and not last.get("toolCalls") else ""

    def extend_last(self, chunk: str) -> None:
        if self.last_text():
            self.messages[-1]["content"] += chunk
        else:
            self.text("result", chunk)

    def reply(self) -> str:
        return "\n\n".join(
            message["content"] for message in self.messages if message["role"] == "assistant" and message["content"]
        )


def followup_prompt(
    member: Member, messages: list[dict], context: list[dict], story: Story, lessons=(), notes=(), served=(),
    present: frozenset[str] = frozenset(), masker=None,
):
    """The follow-up's system text and stdin: the conversation so far and INSTRUCTION. `served` are the
    tools the turn's bridge served: the history names them as the segment's own transcript does."""
    return transcript.render(
        member, [*messages, *story.messages], context, lessons, notes, closing=missing_instruction(present), served=served,
        masker=masker,
    )


async def request_report(system: str, prompt: str, timeout: float = TIMEOUT_SECONDS, present: frozenset[str] = frozenset()) -> str | None:
    """The report lines the follow-up wrote (the six, or only those not in `present`), or None when it wrote no complete set."""
    try:
        answer = await claude_cli.run_text(system, prompt, timeout=timeout)
    except claude_cli.TextCallFailed as error:
        log.warning("report guard: the follow-up got no answer: %s", error)
        return None
    wanted = frozenset(report.FIELDS) - present
    block = report.report_block(answer) if not present else report.lines_for(answer, wanted)
    if block is None:
        log.warning("report guard: the follow-up wrote no complete report")
    return block


# ── a turn that ends with no text at all ─────────────────────────────────────────────────────────

NO_ANSWER = "I stopped without an answer."
NO_ANSWER_TAIL = "Tell me to go on, or tell me what you want me to do instead."
_TOOL_NAME = re.compile(r"[A-Za-z][\w.-]{0,63}")


def _last_tool_name(messages: list[dict]) -> str | None:
    for message in reversed(messages):
        if message.get("role") != "assistant":
            continue
        for call in reversed(message.get("toolCalls") or []):
            function = call.get("function") if isinstance(call, dict) else None
            name = function.get("name") if isinstance(function, dict) else None
            if isinstance(name, str):
                name = name.removeprefix(MCP_PREFIX)
                if _TOOL_NAME.fullmatch(name):
                    return name
    return None


def last_attempt(messages: list[dict], story: Story) -> str | None:
    """The name of the last tool the member called in this turn: this segment's own calls first, then
    the calls since the person's message. The name only, so nothing a page or a tool said can get in."""
    latest = latest_user_message(messages)
    start = next((i for i, message in enumerate(messages) if message is latest), -1) + 1
    return _last_tool_name([*messages[start:], *story.messages])


def no_answer_text(messages: list[dict], story: Story) -> str:
    """The fixed sentence for a turn that ended with no text for the person at all."""
    name = last_attempt(messages, story)
    if name is None:
        return f"{NO_ANSWER} {NO_ANSWER_TAIL}"
    return f"{NO_ANSWER} The last thing I tried was {name}. {NO_ANSWER_TAIL}"


# ── text the person was sent is never sent again ─────────────────────────────────────────────────


def unsent_tail(shown: str, result: str) -> str | None:
    """What the CLI's result text holds that `shown`, the last message already streamed, does not: all of
    it when nothing was streamed, the rest when `shown` is exactly its beginning, else None. Never a
    guess: a result that equals, ends or differs from what was streamed adds nothing."""
    result = (result or "").strip()
    seen = (shown or "").strip()
    if not result:
        return None
    if not seen:
        return result
    rest = result[len(seen):] if result.startswith(seen) else ""
    return rest if rest.strip() else None


def missing_report_lines(reply: str, block: str) -> tuple[str, str] | None:
    """The part of the guard's report the reply does not already end with, and the separator that joins
    it: a report whose first lines are already the end of the reply (the stream lost its last line)
    adds only the lines after them, on the next line; one already all there adds nothing."""
    lines = [line.rstrip() for line in block.splitlines() if line.strip()]
    if report.labelled_fields(block) != frozenset(report.FIELDS):
        return ("\n".join(lines), "\n\n") if lines else None  # D331: only the lines the reply lacked: they go after it whole
    said = [line.strip() for line in (reply or "").splitlines() if line.strip()]
    for count in range(len(lines), 0, -1):
        if said[-count:] == [line.strip() for line in lines[:count]]:
            rest = lines[count:]
            return ("\n".join(rest), "\n") if rest else None
    return ("\n".join(lines), "\n\n") if lines else None
