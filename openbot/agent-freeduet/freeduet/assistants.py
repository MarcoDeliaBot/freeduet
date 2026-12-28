"""A minimal OpenAI-compatible chat-completions client for free engines (Ollama, LM Studio, vLLM).

Text in, text out. No tools, no streaming, no retries: one POST to ``/chat/completions`` with a
timeout. Free engines have no powers (docs/ARCHITECTURE.md §3.5), so this client never sends tool
definitions and ignores anything but the answer's text.
"""

from __future__ import annotations

import json
import re
from typing import Any, Iterable, Mapping

import httpx

from . import masking
from .engine_prices import UsageMeter, bound_of, cache_counts, limit_field

DEFAULT_TIMEOUT_S = 8.0
#: D287: the output a paid light assistant call may use when its caller named no limit (a cost always has an upper bound).
PAID_DEFAULT_MAX_TOKENS = 4096

# Small local reasoning models put their thinking inline. The server's callers look for the first
# brace of a JSON answer, and a brace inside the thinking would be read instead.
_THINKING = re.compile(r"<think>.*?</think>", re.DOTALL | re.IGNORECASE)


class AssistantError(RuntimeError):
    """A free engine did not give a usable answer: unreachable, an error status, or no text."""


def chat_completions_url(base_url: str) -> str:
    """Same rule as the server's ``chatCompletionsUrl``: add ``/v1`` only when no version is given."""
    base = base_url.strip().rstrip("/")
    if re.search(r"/v\d+$", base):
        return f"{base}/chat/completions"
    return f"{base}/v1/chat/completions"


def build_messages(system: str, messages: Iterable[tuple[str, str]]) -> list[dict[str, str]]:
    """OpenAI chat messages from a system text and ``(role, text)`` pairs."""
    built = [{"role": "system", "content": system}] if system.strip() else []
    built.extend({"role": role, "content": text} for role, text in messages)
    return built


def _answer_text(body: Any) -> str:
    if not isinstance(body, Mapping):
        raise AssistantError("the engine's answer was not a JSON object")
    choices = body.get("choices")
    if not isinstance(choices, list) or not choices or not isinstance(choices[0], Mapping):
        raise AssistantError("the engine's answer had no choices")
    message = choices[0].get("message")
    content = message.get("content") if isinstance(message, Mapping) else None
    if isinstance(content, list):
        # Some servers return content parts; only text parts are read.
        content = "".join(
            part.get("text", "")
            for part in content
            if isinstance(part, Mapping) and part.get("type") == "text"
            and isinstance(part.get("text"), str)
        )
    if not isinstance(content, str):
        raise AssistantError("the engine's answer had no text")
    text = _THINKING.sub("", content).strip()
    if not text:
        raise AssistantError("the engine's answer was empty")
    return text


class AssistantClient:
    """Calls one OpenAI-compatible engine per request. ``transport`` is injectable for tests."""

    def __init__(
        self,
        *,
        timeout_s: float = DEFAULT_TIMEOUT_S,
        transport: httpx.AsyncBaseTransport | None = None,
    ):
        self.timeout_s = timeout_s
        self._transport = transport

    async def complete(
        self,
        *,
        base_url: str,
        model: str,
        system: str,
        messages: Iterable[tuple[str, str]],
        api_key: str | None = None,
        max_tokens: int | None = None,
        meter: UsageMeter | None = None,
        mask: bool = False,
    ) -> str:
        """`mask` (D400): the engine is not on this computer, so keys and personal data in the text are replaced before it is sent and
        put back in the answer; a request that cannot be masked raises :class:`AssistantError` and nothing is sent.
        `meter` (D287): a PAID entry's call. The usage the provider returned is added to it; a request that may have been billed and
        returned no usage (a timeout after it was sent, a body that is not JSON) marks it incomplete, so its cost is unknown."""
        masker = masking.Masker() if mask else None
        try:
            built = build_messages(system, messages)
            if masker is not None:
                built = [{**item, "content": masker.mask_text(item["content"]) if isinstance(item.get("content"), str) else item.get("content")} for item in built]
        except Exception as error:  # noqa: BLE001 - whatever went wrong, nothing is sent
            raise AssistantError("not sent: the text could not be masked") from error
        payload: dict[str, Any] = {
            "model": model,
            "messages": built,
            "stream": False,
        }
        field = limit_field(base_url) if meter is not None else "max_tokens"
        if max_tokens is not None:
            payload[field] = max_tokens
        elif meter is not None:
            payload[field] = PAID_DEFAULT_MAX_TOKENS  # D287: a paid call always has an upper bound on what it can cost
        headers = {"content-type": "application/json"}
        if api_key:
            headers["authorization"] = f"Bearer {api_key}"
        bound = bound_of(json.dumps(payload, ensure_ascii=False), payload.get(field)) if meter is not None else None
        try:
            # trust_env=False: no proxy or certificate settings picked up from the environment, and
            # nothing read from the home directory. A free engine is a direct call to a known host.
            async with httpx.AsyncClient(
                timeout=self.timeout_s,
                transport=self._transport,
                trust_env=False,
                follow_redirects=False,
            ) as client:
                response = await client.post(
                    chat_completions_url(base_url), json=payload, headers=headers
                )
        except httpx.TimeoutException as error:
            if meter is not None and not isinstance(error, httpx.ConnectTimeout):
                meter.unknown(bound)  # the request was sent: the provider may have billed it, so it counts at the most it could cost
            raise AssistantError(f"no answer within {self.timeout_s:g} s") from error
        except httpx.HTTPError as error:
            if meter is not None and not isinstance(error, httpx.ConnectError):
                meter.unknown(bound)
            raise AssistantError(f"unreachable ({type(error).__name__})") from error
        if response.status_code != 200:
            raise AssistantError(f"answered {response.status_code}")
        try:
            body = response.json()
        except ValueError as error:
            if meter is not None:
                meter.unknown(bound)
            raise AssistantError("the engine's answer was not JSON") from error
        if meter is not None:
            _meter_openai(meter, body, bound, base_url)
        text = _answer_text(body)
        return masker.restore_text(text) if masker is not None else text

    async def served_elsewhere(self, *, base_url: str, model: str) -> bool:
        """D449: whether a model server on this computer says `model` is NOT its own. Ollama's `POST /api/show` names a
        `remote_host` or a `remote_model` for a cloud model, under whatever name it was copied. A server with no such
        call (404, 405, 501) is another program, and this says nothing against it. Any other answer, or none, counts as
        elsewhere: nothing is sent on a doubt. Only the model's name is sent, and no key."""
        root = re.sub(r"/v1/?$", "", base_url.rstrip("/"))
        try:
            async with httpx.AsyncClient(
                timeout=self.timeout_s, transport=self._transport, trust_env=False, follow_redirects=False
            ) as client:
                response = await client.post(f"{root}/api/show", json={"model": model})
            if response.status_code in (404, 405, 501):
                return False
            body = response.json() if response.status_code == 200 else None
        except (httpx.HTTPError, ValueError):
            return True
        return not isinstance(body, Mapping) or bool(body.get("remote_host") or body.get("remote_model"))

    async def complete_anthropic(
        self,
        *,
        base_url: str,
        model: str,
        system: str,
        messages: Iterable[tuple[str, str]],
        api_key: str | None = None,
        max_tokens: int | None = None,
        timeout_s: float | None = None,
    ) -> str:
        """D238: the same one-shot text call for an `anthropic-compatible` entry (a local model or a free router that speaks the
        Messages format). Text in, text out: no tools, no streaming, the key only as a bearer token to the address the file names."""
        payload: dict[str, Any] = {
            "model": model,
            "max_tokens": max_tokens or 1024,
            "messages": [{"role": role, "content": text} for role, text in messages],
            "stream": False,
        }
        if system.strip():
            payload["system"] = system
        headers = {"content-type": "application/json", "anthropic-version": "2023-06-01"}
        if api_key:
            headers["authorization"] = f"Bearer {api_key}"
        limit = self.timeout_s if timeout_s is None else timeout_s  # D449: the skill check waits longer
        try:
            async with httpx.AsyncClient(
                timeout=limit, transport=self._transport, trust_env=False, follow_redirects=False
            ) as client:
                response = await client.post(messages_url(base_url), json=payload, headers=headers)
        except httpx.TimeoutException as error:
            raise AssistantError(f"no answer within {limit:g} s") from error
        except httpx.HTTPError as error:
            raise AssistantError(f"unreachable ({type(error).__name__})") from error
        if response.status_code != 200:
            raise AssistantError(f"answered {response.status_code}")
        try:
            body = response.json()
        except ValueError as error:
            raise AssistantError("the engine's answer was not JSON") from error
        return _anthropic_text(body)


def _meter_openai(meter: UsageMeter, body: Any, bound: tuple[int, int] | None = None, base_url: str | None = None) -> None:
    """D287. The usage of one plain Chat Completions answer, as the provider returned it (the output count is the larger of
    `completion_tokens` and `total_tokens - prompt_tokens`, so thinking tokens listed only in the total are counted)."""
    usage = body.get("usage") if isinstance(body, Mapping) else None
    if not isinstance(usage, Mapping) or not isinstance(usage.get("prompt_tokens"), int) or not isinstance(usage.get("completion_tokens"), int):
        meter.unknown(bound)
        return
    prompt, output, total = usage["prompt_tokens"], usage["completion_tokens"], usage.get("total_tokens")
    if isinstance(total, int) and not isinstance(total, bool):
        output = max(output, total - prompt)
    cached, write = cache_counts(usage, base_url)
    known = isinstance(write, int) and not isinstance(write, bool)
    meter.add(prompt, output, cached, write if known else 0, split_known=known)


def messages_url(base_url: str) -> str:
    """The Anthropic-format Messages address of an `anthropic-compatible` entry (Ollama, OpenRouter): `/v1/messages`, with `/v1` added
    only when the address does not already end in a version."""
    base = base_url.strip().rstrip("/")
    return f"{base}/messages" if re.search(r"/v\d+$", base) else f"{base}/v1/messages"


def _anthropic_text(body: Any) -> str:
    if not isinstance(body, Mapping):
        raise AssistantError("the engine's answer was not a JSON object")
    content = body.get("content")
    if not isinstance(content, list):
        raise AssistantError("the engine's answer had no text")
    text = _THINKING.sub("", "".join(
        part.get("text", "") for part in content
        if isinstance(part, Mapping) and part.get("type") == "text" and isinstance(part.get("text"), str)
    )).strip()
    if not text:
        raise AssistantError("the engine's answer was empty")
    return text


async def complete(
    *,
    base_url: str,
    model: str,
    system: str,
    messages: Iterable[tuple[str, str]],
    api_key: str | None = None,
    max_tokens: int | None = None,
    timeout_s: float = DEFAULT_TIMEOUT_S,
    transport: httpx.AsyncBaseTransport | None = None,
) -> str:
    """One-shot convenience around :class:`AssistantClient`."""
    return await AssistantClient(timeout_s=timeout_s, transport=transport).complete(
        base_url=base_url,
        model=model,
        system=system,
        messages=messages,
        api_key=api_key,
        max_tokens=max_tokens,
    )
