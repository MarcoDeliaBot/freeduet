"""A tool call that a model wrote as TEXT (D116).

Some small models behind a gateway (the free router of OpenRouter picks one at random among those that claim tool
support) do not use the tool interface: they end the turn with an assistant message whose text is the call, for
example ``<tool_call id="call-1" name="gmail_search_messages">{"query": "in:inbox"}</tool_call>``. Delivered as the
answer, that text is useless to the person, and nothing was done. This module only RECOGNISES such text; it never runs,
parses into a call, or forwards anything. The router (engine_router.py) treats an engine whose turn ends this way as
having failed the turn for this one reason, and moves on.

It is conservative on purpose. A message is a text-written tool call only when it is ENTIRELY such a block, or when it
ENDS with one that starts on a line of its own and runs to the end of the message. Ordinary prose that mentions the
words (``a <tool_call> tag is ...``, a sentence about function calls, a JSON example in the middle of an explanation)
is not one. The shapes:

* ``<tool_call ...>`` and ``<function_call ...>`` (also ``<tool_calls>``, ``<function_calls>``), with or without the
  closing tag, when the tag has a ``name=`` attribute or its body starts with ``{`` or ``[``;
* ``<|tool_call|>`` and ``<|tool_call_start|>`` (the special tokens of a few small models), likewise;
* (D344) the same tags when they start on the SAME line after sentence-ending punctuation (``. ``, ``.``, ``: ``,
  ``! ``, ``? ``) and run to the end of the message, and a tag cut off in the middle of its opening (no ``>``);
* (D344) a tag with an ``id=`` or ``name=`` attribute whose body is only a tool identifier (``mcp__server__tool``, or one
  word in snake_case), optionally followed by JSON;
* a fenced block opened with ```tool_call (or ```tool_calls, ```function_call) that runs to the end;
* (only when the turn offered tools) the whole message being one JSON object, or a list of them, with a ``name`` and ``arguments`` (or ``parameters``,
  or ``input``).

D344 (12 December 2026): a read of the maintainer's own runs found four endings that D116 missed, and the router then
passed the raw text to the person. (1) A message of more than ``MAX_READ`` characters that is one block from its first
character: only the end was read, so the tag was never seen; the start of the message is now also tried. (2) and (3) The
tag followed a sentence on the same line, and the last one was cut off before its ``>``. (4) The tag followed prose on the
same line and its body was only the tool's name, with an ``id=`` attribute and no ``name=``. A same-line tag is stricter
than one on a line of its own: the text after it must be empty, JSON-like or a bare identifier, so a sentence that merely
mentions a tag is still not a call.

D349 (13 December 2026): a free model wrote one sentence, then a COMPLETE call block, then a whole work report that
claimed results. The block never ran, and the report after it was invented, but D116 and D344 only see a call that ends
the message, so the raw text reached the person. A COMPLETE block is now recognised anywhere in the message: a
``<tool_call ...>`` or ``<function_call ...>`` tag (also the plural) with a ``name=`` attribute that is a tool-like
identifier (``mcp__server__tool``, or snake_case with an underscore), a body that parses as a JSON object or list, and
its closing tag; or the ``<|tool_call|>`` tokens around a JSON call with a ``name`` and ``arguments`` (``parameters``,
``input``), closed by ``<|tool_call_end|>`` or ``<|/tool_call|>``. Before the search, fenced code blocks (also one never
closed) and inline code in backticks are blanked, so a message that SHOWS an example call is not a call. A tag without
``name=``, a name that is one plain word, a body that is not valid JSON, or a block that is not closed is not matched in
the middle (the older rules above still apply to the end of the message). The router treats it as D116: the engine's
turn failed, the text is held back, the next engine runs.
"""

from __future__ import annotations

import json
import re

#: The failure kind the router records (not one of the breaker's kinds: a model choice is not an engine's health).
TOOLS_AS_TEXT = "tools_as_text"
NOTE = TOOLS_AS_TEXT

#: A work bound: a longer message is read at its end only, where a block that "ends the message" would start.
MAX_READ = 20_000

_OPEN = r"(?:<(?:tool_calls?|function_calls?)\b(?P<attrs>[^>]*)(?:>|\Z)|<\|tool_calls?(?:_start|_begin)?\|>)"
_TAG = re.compile(
    r"(?:^|\n|(?P<same>(?<=[.!?:\u2026])))[ \t]*" + _OPEN + r"(?P<body>.*)\Z",
    re.DOTALL | re.IGNORECASE,
)
#: D344: a message that is one block from its first character, longer than MAX_READ (the end alone does not show the tag).
_TAG_HEAD = re.compile(r"\A[ \t]*" + _OPEN, re.IGNORECASE)
_IDENTIFIER = re.compile(r"[A-Za-z][A-Za-z0-9]*(?:_+[A-Za-z0-9]+)+")  # mcp__server__tool, or snake_case with an underscore
_ID_OR_NAME_ATTRIBUTE = re.compile(r"\b(?:name|id)\s*=\s*[\"']?[A-Za-z_0-9]", re.IGNORECASE)
_FENCE = re.compile(r"(?:^|\n)[ \t]*```[ \t]*(?:tool_calls?|function_calls?)[ \t]*\n(?P<body>.*)\Z", re.DOTALL | re.IGNORECASE)
_NAME_ATTRIBUTE = re.compile(r"\bname\s*=\s*[\"']?[A-Za-z_]", re.IGNORECASE)
_CLOSERS = re.compile(r"</(?:tool_calls?|function_calls?)>|<\|tool_calls?(?:_end)?\|>|```", re.IGNORECASE)
#: D349: a complete tag in the MIDDLE of a message: a tool-like name attribute, a JSON body and the closing tag.
_MID_TAG = re.compile(
    r"<(?P<tag>tool_calls?|function_calls?)\b(?P<attrs>[^>]*)>(?P<body>.*?)</(?P=tag)\s*>",
    re.DOTALL | re.IGNORECASE,
)
_MID_NAME = re.compile(r"\bname\s*=\s*[\"']?(?P<name>[A-Za-z][A-Za-z0-9_]*)[\"']?(?=[\s/>\"']|$)", re.IGNORECASE)
_MID_TOKENS = re.compile(
    r"<\|tool_calls?(?:_start|_begin)?\|>(?P<body>.*?)(?:<\|tool_calls?_(?:end|stop)\|>|<\|/tool_calls?\|>)",
    re.DOTALL | re.IGNORECASE,
)
_CODE_FENCE = re.compile(r"```.*?(?:```|\Z)", re.DOTALL)
_INLINE_CODE = re.compile(r"`[^`\n]*`")
#: A work bound for the middle search.
MAX_MID = 200_000
_ARGUMENT_KEYS = ("arguments", "parameters", "input")


def _is_call(value: object) -> bool:
    return (
        isinstance(value, dict)
        and isinstance(value.get("name"), str)
        and bool(value["name"].strip())
        and any(key in value for key in _ARGUMENT_KEYS)
    )


def _json_call(text: str) -> bool:
    stripped = text.strip()
    if stripped.startswith("```"):  # the whole message in a fence of its own, whatever its label
        match = re.fullmatch(r"```[A-Za-z_]*[ \t]*\n(.*?)\n?```", stripped, re.DOTALL)
        if match is None:
            return False
        stripped = match.group(1).strip()
    if not stripped or stripped[0] not in "{[":
        return False
    try:
        value = json.loads(stripped)
    except ValueError:
        return False
    if isinstance(value, list):
        return bool(value) and all(_is_call(item) for item in value)
    return _is_call(value)


def _block_body_is_call(body: str, attrs: str | None, same_line: bool = False) -> bool:
    """A tag or fence counts only with a name attribute, or a body that is JSON-like, and nothing of prose after the block."""
    closer = _CLOSERS.search(body)
    if closer is not None and body[closer.end():].strip():
        return False  # prose after the block: the message does not END with it
    inner = _CLOSERS.sub("", body).strip()
    named = attrs is not None and _NAME_ATTRIBUTE.search(attrs) is not None
    identified = attrs is not None and _ID_OR_NAME_ATTRIBUTE.search(attrs) is not None
    bare_name = identified and (m := _IDENTIFIER.match(inner)) is not None and (
        not inner[m.end():].strip() or inner[m.end():].lstrip()[:1] in ("{", "[")
    )
    if same_line:  # after prose on the same line: the rest must look like a call, not like more prose
        return (named or identified) and (not inner or inner[0] in "{[" or bare_name)
    if named:
        return True
    return (bool(inner) and inner[0] in "{[") or bare_name


def _json_value(body: str) -> object:
    stripped = body.strip()
    if not stripped or stripped[0] not in "{[":
        return None
    try:
        return json.loads(stripped)
    except ValueError:
        return None


def _complete_block_anywhere(text: str) -> bool:
    """D349: a complete, closed tool-call block with a tool-like name and a JSON body, outside code, anywhere in the text."""
    bare = _INLINE_CODE.sub(" ", _CODE_FENCE.sub(" ", text[:MAX_MID]))
    for match in _MID_TAG.finditer(bare):
        name = _MID_NAME.search(match.group("attrs"))
        if name is None or _IDENTIFIER.fullmatch(name.group("name")) is None:
            continue
        if isinstance(_json_value(match.group("body")), (dict, list)):
            return True
    for match in _MID_TOKENS.finditer(bare):
        value = _json_value(match.group("body"))
        if isinstance(value, list):
            value = value[0] if value else None
        if _is_call(value) and _IDENTIFIER.fullmatch(value["name"].strip()) is not None:
            return True
    return False


def looks_like_tool_call_text(text: object, tools_offered: bool = True) -> bool:
    """Whether an assistant message is, or ends with, a tool call written as text. False for anything else, and for a non-string.

    A whole message that is only JSON (bare, or in a fence of its own) counts only when the turn offered tools
    (``tools_offered``): a member asked to give JSON as its answer, with no tool to call, must not be switched. A tag or a
    ```tool_call fence names a call in itself, so it counts whatever was offered."""
    if not isinstance(text, str) or not text.strip():
        return False
    read = text if len(text) <= MAX_READ else text[-MAX_READ:]
    if tools_offered and _json_call(read):
        return True
    match = _FENCE.search(read)
    if match is not None and _block_body_is_call(match.group("body"), None):
        return True
    match = _TAG.search(read)
    if match is not None and _block_body_is_call(match.group("body"), match.group("attrs"), match.group("same") is not None):
        return True
    if len(text) > MAX_READ:  # D344: one block from the first character, too long for the end-read to show its tag
        head = _TAG_HEAD.match(text)
        if head is not None and _block_body_is_call(text[head.end():], head.groupdict().get("attrs")):
            return True
    return _complete_block_anywhere(text)


def prose_before(text: str) -> str:
    """The text before the block that makes the message a tool call, for a router that keeps it; the whole text is not
    returned when it is all block, so '' then."""
    for pattern in (_FENCE, _TAG):
        match = pattern.search(text)
        if match is not None:
            return text[: match.start()].rstrip()
    return ""
