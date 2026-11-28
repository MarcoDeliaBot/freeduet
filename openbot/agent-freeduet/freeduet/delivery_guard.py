"""The delivery guard: a builder's turn ends with a file offered, or says what is missing and why (D207).

THE PROBLEM. On the maintainer's installation (27-28 November 2026) three hand-offs from Iris to Kai for HTML games
ended with no file. Iris's report of one: "Evidence: only the text of his answer, CUT IN THE MIDDLE OF THE SCRIPT. No
file delivered, no confirmed path, no test list." Two things made that possible, and nothing in code noticed either:

- Kai wrote the game into his reply as text instead of into a file with his tools. A reply is not a delivery: the
  person cannot download text, and the model's output limit cuts a long reply where it stands (the CLI's result
  then reads as an ordinary end of turn: stream_json.py now reads `stop_reason`, and `Finished.cut` carries it).
- The answer that went back to Iris is the reply's text, and the relay carried only its first 12,000 characters
  (server/src/agents/handoff-runner.ts, RELAY_ANSWER_LIMIT). A script is longer than that, so the part Iris read
  stopped inside it, and whatever the member wrote last (a report) was the part cut off.

THE RULE. For a builder (Kai, Ada, Lumi, Cam), when a segment ends the turn and the final reply

- was cut by the output limit (`Finished.cut`), or ends inside a code block that was never closed, or
- holds a code block of CODE_CHARS or more characters,

and no `offer_file` or `computer_write_file` call was made in this turn (this segment or since the person's message,
or since the hand-off that asked), the turn did not deliver. The segment then:

1. asks the member once more, in the same segment, on the same engine and bridge, with `reminder`: write the file
   with your tools, in parts if it is long, offer it with offer_file, never paste it again; or say what is missing.
   This is the one retry the cannot guard and the hand-off claim guard share (segment.py);
2. if the turn still ends with no file, appends `fixed_report` to the reply: the six report lines, in the
   words of this module, saying that nothing was delivered, which of the two things happened, and the next step.
   No model writes it, so it cannot be skipped or softened. A reply that ends inside an open code block gets its
   closing fence first, so the report is not shown (or relayed) as part of the script.

A turn that offered a file, a short reply, a code block shorter than CODE_CHARS and a turn of any other member are
never touched. A tool call stays under the approval gate exactly as before: the second turn offers the same tools.
IT NEVER BREAKS A TURN: a failure is logged and the first answer stands. `FREEDUET_DELIVERY_GUARD=off` switches it off.

LIMITS. The model's output limit is the CLI's own and is not changed here (a member's `--max-turns` and tokens are not
set by this service). The `cut` flag is read from the Claude CLI's stream only; an engine that does not report it is
caught by the open code block alone. The fixed report is English.
"""

from __future__ import annotations

import os
import re

from .origin import latest_user_message
from .stream_json import MCP_PREFIX

# The members that make files for the person: Kai (game and app), Ada (web), Lumi (graphics), Cam (video).
BUILDERS = frozenset({"gamedev", "webdev", "designer", "video"})
# A tool call that makes or hands over a file: the turn did not end with only words.
FILE_TOOLS = frozenset({"offer_file", "computer_write_file"})
# A code block of this many characters or more, in a reply, is a file pasted as text. The same size the relay leaves out
# (handoff-runner.ts, MAX_CODE_IN_RELAY).
CODE_CHARS = 3000

CUT, PASTED = "cut", "pasted"

_FENCE = re.compile(r"^[ \t]*```", re.MULTILINE)
_BLOCK = re.compile(r"^[ \t]*```[^\n`]*\n(.*?)(?:^[ \t]*```|\Z)", re.MULTILINE | re.DOTALL)


def enabled(environment: dict[str, str] | None = None) -> bool:
    value = (environment if environment is not None else os.environ).get("FREEDUET_DELIVERY_GUARD", "")
    return value.strip().lower() not in {"off", "0", "false", "no"}


def ends_in_open_block(text: str) -> bool:
    """A code fence was opened and never closed: an odd number of fence lines."""
    return len(_FENCE.findall(text or "")) % 2 == 1


def longest_code(text: str) -> int:
    """The characters in the longest code block of `text`; an unclosed block runs to the end."""
    return max((len(match.group(1)) for match in _BLOCK.finditer(text or "")), default=0)


def _names(messages: list[dict]) -> set[str]:
    found: set[str] = set()
    for message in messages:
        if message.get("role") != "assistant":
            continue
        for call in message.get("toolCalls") or []:
            function = call.get("function") if isinstance(call, dict) else None
            name = function.get("name") if isinstance(function, dict) else None
            if isinstance(name, str):
                found.add(name.removeprefix(MCP_PREFIX))
    return found


def made_a_file(messages: list[dict], story_messages: list[dict]) -> bool:
    """A file was written or offered in this turn: since the person's (or the hand-off's) message, or in this segment."""
    latest = latest_user_message(messages)
    start = next((i for i, message in enumerate(messages) if message is latest), -1) + 1
    return bool(FILE_TOOLS & _names([*messages[start:], *story_messages]))


def applies(member_id: str | None, reply: str, cut: bool, messages: list[dict], story_messages: list[dict]) -> str | None:
    """CUT, PASTED or None: whether a turn that ends with `reply` did not deliver (the module's rule)."""
    if member_id not in BUILDERS or not (reply or "").strip() or made_a_file(messages, story_messages):
        return None
    if cut or ends_in_open_block(reply):
        return CUT
    return PASTED if longest_code(reply) >= CODE_CHARS else None


def reminder(kind: str) -> str:
    """The last line of the second turn."""
    what = (
        "Your last reply was cut off where the output limit stopped it, so it is not a file and the person has "
        "nothing to open."
        if kind == CUT
        else "Your last reply holds a long block of code and no file. A reply is not a delivery: the person cannot "
        "download text."
    )
    return (
        f"{what} Do not paste the code again. Write it to a file with your tools now, in several short writes or "
        "several files if it is long, check it, and hand each finished file over with offer_file. If you cannot, say "
        "in one short paragraph what is missing and why. Do not repeat what is already written above."
    )


def fixed_report(kind: str, last_text: str, reply: str) -> tuple[str, str]:
    """The report to append when the turn still delivered nothing, and the separator to put before it. The fence is
    closed first when the last message ended inside a code block."""
    what = (
        "the reply was cut by the output limit before the file was finished"
        if kind == CUT
        else f"the code is only text in the reply ({longest_code(reply)} characters), not a file"
    )
    report = "\n".join(
        [
            "- Outcome: failed",
            "- Done: nothing is delivered: no file was written or offered in this turn",
            f"- Evidence: {what}; no offer_file or computer_write_file call was made",
            "- Not done and why: the file; it was written as text in the reply instead of with the tools",
            "- Already: nothing",
            "- Next step: ask again and I write the file in parts with my tools and offer it, or tell me what to build smaller",
        ]
    )
    return report, "\n```\n\n" if ends_in_open_block(last_text) else "\n\n"
