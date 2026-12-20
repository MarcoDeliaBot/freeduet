"""The Engines page's provider cards: a free engine in three clicks (D109, docs/design/engines-three-clicks.md).

One card per provider. The person switches it on, pastes a key and saves it, and presses Test. This module is the
service's side of that: it owns the engines file the page writes, the key files, and the two small requests a card
makes (the model list and the test). The server calls it with the deployment token, and decides WHO may (D106); this
module never sees a person.

THE FILE. The page writes ``<FREEDUET_DATA_DIR>/engines.yaml``, the one engines file this service owns. A file the person
wrote themselves at ``FREEDUET_ENGINES_FILE`` always wins and is never touched: the cards then show it and change
nothing (`file_is_yours`). Every change is validated by the loader (``engines.parse_engines``) BEFORE it is written, so a
change that the loader would refuse (an OpenRouter entry that says free with a paid model, D107, included) is refused with
nothing written; the file is replaced in one step. A change applies from the member's next message: the caller rebuilds
the router (app.py).

THE KEYS. A key is written to ``<FREEDUET_DATA_DIR>/keys/<provider>``, a file with mode 600 in a folder with mode 700, and
the engines file holds only ``credential_secret_ref: file:<that path>`` (the same reference the loader already reads, with
the same refusal of a hidden folder and of the Claude sign-in's folder). No function here returns a key, puts one in an
exception or logs one; a card shows ``key_saved`` and nothing else. Removing a key deletes the file and switches the
provider off. A Claude plan token is refused as a key, as everywhere else (``compatible_engine.read_key``).

WHAT RUNS FOR WHOM. A provider that speaks only the OpenAI format (Groq, Google, Mistral, Cloudflare, Cerebras, llama.cpp,
LM Studio) can be switched on for the light assistants only (``assistants.chain``). Members run on `claude-code` and on
`anthropic-compatible` entries only, so only Ollama and OpenRouter's free models get a member entry too. A paid engine
(Anthropic API) cannot be switched on from the page until spending caps exist, and Cerebras is shown but not offered as free:
its free tier is a trial that needs a card (terms read on 20 November 2026).
"""

from __future__ import annotations

import asyncio
import copy
import ipaddress
import json
import os
import re
import stat
import tempfile
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Mapping
from urllib.parse import urlsplit

import httpx
import yaml

from .claude_choice import EFFORTS, MODELS, ClaudeChoice
from .engine_prices import UsageMeter
from .members import load_prompts
from .engines import (
    COMPATIBLE_KIND,
    EXAMPLE_ENGINES_FILE,
    OPENROUTER_FREE_ROUTER,
    EnginesFileError,
    _GEMINI_FREE_MODEL,
    GEMINI_LIVE_MODELS,
    kilo_model_is_free,
    ZAI_FREE_MODELS,
    MAX_CONTEXT_TOKENS,
    MIN_CONTEXT_TOKENS,
    engines_file_path,
    in_hidden_folder,
    is_local_host,
    order_break,
    ordered_chain,
    parse_engines,
)

DATA_ENV = "FREEDUET_DATA_DIR"
DEFAULT_DATA_DIR = "/data"
PANEL_FILE_NAME = "engines.yaml"
KEYS_DIR_NAME = "keys"
#: How long a card's request may take. Under the 10 s a Bun connection may sit silent (CLAUDE.md), because the person's
#: browser waits for it through the server.
REQUEST_TIMEOUT_S = 8.0
#: D276. The Test reads the answer as a stream and stops at its first chunk or its first error, so a provider that is overloaded answers
#: in about a second (seen live: Gemini's 503 in 1.2 s, while the same request without `stream` sometimes hung 40-60 s). This is the
#: longest the first byte may take. The server's own answer limit (`CHECK_TIMEOUT_MS`) is shorter and decides what the person waits.
FIRST_BYTE_S = 30.0
MAX_MODELS = 300
_MODEL = re.compile(r"[@A-Za-z0-9][A-Za-z0-9._:/@\-]{0,119}")
_FREE_SUFFIX = re.compile(r"(?=[^/]*/)[A-Za-z0-9][A-Za-z0-9._/\-]{0,199}:free")
#: The first line of a file the Engines page wrote. The page recognises its own file by this line and by nothing else: a file
#: without it is the person's, whatever its name or place, and is never written (B1 of the review of PR #414).
MARKER = "# FreeDuet Engines page file (D109): written by the page, replaced on each change. Backups: engines.yaml.bak-*"
_HEADER = (
    MARKER + "\n"
    "# Change it on the Engines page. A file of your own is never touched by the page. Keys are not in this file: each is in\n"
    "# its own file under the data folder.\n"
)
MAX_BACKUPS = 5

LOCAL, FREE, TRIAL, PAID = "local", "free", "trial", "paid"
#: D113: a router the person runs on their own computer that passes requests on to free providers (FreeLLMAPI). Its ADDRESS is the
#: person's own machine (judged by the local-card rules), but what it is sent leaves the computer, so it is handled as a cloud
#: engine everywhere else: the data warning, "Use for" with no member chosen by default, the `default` chain never gets it.
ROUTER = "router"


@dataclass(frozen=True)
class Provider:
    """One card. ``member_base`` is the Anthropic-format address a member entry uses (None: the provider has no member
    entry). ``blocked`` is why the card cannot be switched on at all (None: it can)."""

    id: str
    tag: str
    base_url: str
    needs_key: bool
    member_base: str | None = None
    blocked: str | None = None
    address_fixed: bool = False
    address_to_fill: bool = False  # the address holds a part only the person knows (Cloudflare's account)
    free_model_only: bool = False  # OpenRouter: the guard of D107
    member_format: str | None = None  # D273: "openai" when the member entry's endpoint speaks Chat Completions (the hop translates)
    own_address: bool = False  # D113: the address is the person's own machine, whatever the tag (the local-card host rules apply)

    @property
    def cloud(self) -> bool:
        return self.tag != LOCAL

    @property
    def paid(self) -> bool:
        """D287: the person's own API credits: saved with `apply_paid` (a key, a monthly cap and a model), never with `apply_change`."""
        return self.tag == PAID

    @property
    def assist_id(self) -> str:
        return f"{self.id}-assist"

    @property
    def member_id(self) -> str:
        return f"{self.id}-member"


PROVIDERS: Mapping[str, Provider] = {
    p.id: p
    for p in (
        Provider("ollama", LOCAL, "http://host.docker.internal:11434/v1", False, member_base="http://host.docker.internal:11434"),
        # D308: a local server in the OpenAI format (llama-server, openset-llm, LM Studio) is also a member route, keyless, at the card's
        # own address (its /v1 kept: the hop posts to `{base}/chat/completions`).
        Provider("llamacpp", LOCAL, "http://host.docker.internal:8080/v1", False, member_base="http://host.docker.internal:8080/v1", member_format="openai"),
        Provider("lmstudio", LOCAL, "http://host.docker.internal:1234/v1", False),
        # D113. No default address: FreeLLMAPI's own default port is 3001, which is FreeDuet's, so a local card refuses it and
        # the person chooses another port. `member_base=""` only says "a member entry exists": its address is the card's own,
        # without the trailing /v1.
        Provider("freellmapi", ROUTER, "", True, member_base="", own_address=True),
        Provider("groq", FREE, "https://api.groq.com/openai/v1", True, address_fixed=True),
        Provider("cerebras", TRIAL, "https://api.cerebras.ai/v1", True, blocked="trial_needs_card", address_fixed=True),
        # D273: a member runs on Google AI Studio through FreeDuet's own translation (the member entry says `format: openai`).
        Provider(
            "google", FREE, "https://generativelanguage.googleapis.com/v1beta/openai", True,
            member_base="https://generativelanguage.googleapis.com/v1beta/openai", member_format="openai", address_fixed=True,
        ),
        # D273 phase 2. Kilo Gateway (free models only: `kilo-auto/free` or an id ending in `:free`), AnonRouter (paid, shown and blocked: the
        # page never writes the person's `metered:` words, and paid gateways are closed, ENGINES_PLAN E3) and Z.ai (the general API's free flash models).
        Provider(
            "kilo", FREE, "https://ai-gateway.kilo.ai/api/v1", True,
            member_base="https://ai-gateway.kilo.ai/api/v1", member_format="openai", address_fixed=True,
        ),
        Provider("anonrouter", PAID, "https://api.anonrouter.ai/v1", True, blocked="paid", address_fixed=True),
        Provider(
            "zai", FREE, "https://api.z.ai/api/paas/v4", True,
            member_base="https://api.z.ai/api/paas/v4", member_format="openai", address_fixed=True,
        ),
        Provider("mistral", FREE, "https://api.mistral.ai/v1", True, address_fixed=True),
        Provider(
            "openrouter", FREE, "https://openrouter.ai/api/v1", True,
            member_base="https://openrouter.ai/api", address_fixed=True, free_model_only=True,
        ),
        Provider(
            "cloudflare", FREE, "https://api.cloudflare.com/client/v4/accounts/<ACCOUNT_ID>/ai/v1", True,
            address_to_fill=True,
        ),
        # D287. The person's own API credits (the maintainer's decision of 2 December 2026, "Sì crediti API"). A paid card opens only for a
        # provider whose price page FreeDuet could read and whose models have a row in `paid_prices.json`: Z.ai (paid models) and Google
        # AI Studio's paid key, and (review of PR #784) OpenAI and xAI, whose rows were read from the providers' own pages on 4 December 2026
        # (D303, the highest length tier). The Anthropic API was blocked then and opened by D299. A paid card is saved with `apply_paid` (key, monthly cap,
        # model), never with `apply_change`; its member entry speaks the OpenAI format through the hop (like the free Google and Z.ai cards).
        # D299. The Anthropic API opens through Anthropic's own OpenAI-compatibility layer (`/v1/chat/completions`), the same hop as the other
        # paid cards; its limits (no prompt caching, `strict` ignored, forced tools and sampling fields answered 400 on the current models) are in
        # docs/PROVIDERS.md and `openai_bridge.for_anthropic_layer`. Kimi (Moonshot) was built blocked (`no_price`) and opened by D303: `kimi-k3` has a row read from
        # Moonshot's own page on 4 December 2026; `kimi-k3.1-pro` and `kimi-k3.1-pro-highspeed` got rows on 6 December 2026 (D306).
        Provider(
            "anthropic-api", PAID, "https://api.anthropic.com/v1", True,
            member_base="https://api.anthropic.com/v1", member_format="openai", address_fixed=True,
        ),
        Provider(
            "kimi-api", PAID, "https://api.moonshot.ai/v1", True,
            member_base="https://api.moonshot.ai/v1", member_format="openai", address_fixed=True,
        ),
        # D398. Mistral 5 Nano and Mistral 5 Flash (public preview, open weights) on the person's own Mistral credits, through the OpenAI
        # format like the other paid cards. A different card from the free `mistral` one (helpers only): own key, own cap, own prices.
        Provider(
            "mistral-api", PAID, "https://api.mistral.ai/v1", True,
            member_base="https://api.mistral.ai/v1", member_format="openai", address_fixed=True,
        ),
        Provider(
            "xai", PAID, "https://api.x.ai/v1", True, member_base="https://api.x.ai/v1", member_format="openai", address_fixed=True,
        ),
        Provider(
            "openai-api", PAID, "https://api.openai.com/v1", True,
            member_base="https://api.openai.com/v1", member_format="openai", address_fixed=True,
        ),
        Provider(
            "zai-paid", PAID, "https://api.z.ai/api/paas/v4", True,
            member_base="https://api.z.ai/api/paas/v4", member_format="openai", address_fixed=True,
        ),
        Provider(
            "google-paid", PAID, "https://generativelanguage.googleapis.com/v1beta/openai", True,
            member_base="https://generativelanguage.googleapis.com/v1beta/openai", member_format="openai", address_fixed=True,
        ),
    )
}


class PanelRefused(Exception):
    """A change or a request the card may not make. ``code`` is one word from a closed list the server turns into a
    sentence; it never carries an address, a model or a key."""

    def __init__(self, code: str, status: int = 400, kind: str | None = None):
        super().__init__(code)
        self.code = code
        self.status = status
        #: D115: for `order_needs_confirmation` only, one of a closed pair of words (`free_before_login`,
        #: `paid_before_free_or_login`); None everywhere else.
        self.kind = kind


_lock = asyncio.Lock()


# ── Where things live ────────────────────────────────────────────────────────────────────────────


def data_dir(environ: Mapping[str, str] | None = None) -> Path:
    env = os.environ if environ is None else environ
    return Path((env.get(DATA_ENV) or "").strip() or DEFAULT_DATA_DIR)


def panel_file(environ: Mapping[str, str] | None = None) -> Path:
    return data_dir(environ) / PANEL_FILE_NAME


def key_file(provider: Provider, environ: Mapping[str, str] | None = None) -> Path:
    return data_dir(environ) / KEYS_DIR_NAME / provider.id


def _key_path_safe(provider: Provider, environ: Mapping[str, str] | None = None) -> bool:
    """`keys/` is a real directory and the key's file is a real file, not a link to somewhere else. A path that does not exist
    yet is safe. Looks at the links themselves (lstat), never through them."""
    path = key_file(provider, environ)
    for part in (path.parent, path):
        try:
            mode = os.lstat(part).st_mode
        except FileNotFoundError:
            continue
        except OSError:
            return False
        if stat.S_ISLNK(mode) or not (stat.S_ISDIR(mode) if part == path.parent else stat.S_ISREG(mode)):
            return False
    return True


def _ensure_keys_dir(path: Path) -> None:
    """Create `keys/` with mode 700 from the start (no moment with a wider mode), refusing a link or a file in its place."""
    if os.path.lexists(path):
        if stat.S_ISLNK(os.lstat(path).st_mode) or not path.is_dir():
            raise PanelRefused("file_not_written", 500)
    else:
        previous = os.umask(0o077)
        try:
            os.makedirs(path, mode=0o700, exist_ok=True)
        finally:
            os.umask(previous)
    os.chmod(path, 0o700)


def _is_marked(path: Path) -> bool:
    """Whether the file starts with the page's own marker line. Reads one line; any failure is "not ours"."""
    try:
        with open(path, encoding="utf-8") as handle:
            return handle.readline().rstrip("\n") == MARKER
    except (OSError, UnicodeDecodeError):
        return False


def own_file_in_use(environ: Mapping[str, str] | None = None) -> bool:
    """Whether the engines file in use is the person's, which the page then leaves alone. It is the page's own only when it is
    in the data folder AND carries the page's marker line: a hand-made file at the very same path (the installation that sets
    ``FREEDUET_ENGINES_FILE`` to it) is the person's."""
    chosen = engines_file_path(environ)
    if chosen == EXAMPLE_ENGINES_FILE:
        return False
    return not (chosen == panel_file(environ) and _is_marked(chosen))


def _backup(path: Path) -> None:
    """Keep a timestamped copy of the file about to be replaced, and the last five copies only."""
    if not path.is_file():
        return
    from datetime import UTC, datetime
    import shutil

    stamp = datetime.now(UTC).strftime("%Y%m%dT%H%M%S%fZ")
    try:
        shutil.copy2(path, path.with_name(f"{path.name}.bak-{stamp}"))
        # D279: only the page's own copies (its exact stamp) are counted and rotated; a copy with any other name is the person's.
        own = re.compile(re.escape(path.name) + r"\.bak-\d{8}T\d{12}Z")
        olds = sorted(f for f in path.parent.iterdir() if own.fullmatch(f.name))
        for old in olds[:-MAX_BACKUPS]:
            old.unlink()
    except OSError as error:
        raise PanelRefused("file_not_written", 500) from error


def _provider(provider_id: str) -> Provider:
    found = PROVIDERS.get(provider_id)
    if found is None:
        raise PanelRefused("unknown_provider", 404)
    return found


# ── The document ─────────────────────────────────────────────────────────────────────────────────


def _load_document(environ: Mapping[str, str] | None = None) -> dict[str, Any]:
    """The panel's file when there is one, else the shipped example: the starting point of a change."""
    path = panel_file(environ)
    source = path if path.is_file() and _is_marked(path) else EXAMPLE_ENGINES_FILE
    try:
        with open(source, encoding="utf-8") as handle:
            data = yaml.safe_load(handle)
    except (OSError, yaml.YAMLError) as error:
        raise PanelRefused("file_unreadable", 500) from error
    if not isinstance(data, dict):
        raise PanelRefused("file_unreadable", 500)
    return data


def _read_document(environ: Mapping[str, str] | None = None) -> dict[str, Any]:
    """What the cards show: the person's own file when it is in use (read only), else the panel's document."""
    if own_file_in_use(environ):
        try:
            with open(engines_file_path(environ), encoding="utf-8") as handle:
                data = yaml.safe_load(handle)
            return data if isinstance(data, dict) else {}
        except (OSError, yaml.YAMLError):
            return {}
    try:
        return _load_document(environ)
    except PanelRefused:
        return {}


def _refuse_new_refused_entries(written: Any, document: Mapping[str, Any], environ: Mapping[str, str] | None) -> None:
    """D278. The loader now keeps an entry that the free-model guards refuse (it never runs), so the page must not be the one
    that writes it. An entry that was already refused in the file and is written back unchanged does not stop another change."""
    refused = [engine_id for engine_id, engine in written.engines.items() if engine.refused_free or engine.refused_path]
    if not refused:
        return
    def entries(source: Mapping[str, Any]) -> Mapping[str, Any]:
        table = source.get("engines")
        return table if isinstance(table, Mapping) else {}

    before = entries(_read_document(environ))
    after = entries(document)
    for engine_id in refused:
        if before.get(engine_id) != after.get(engine_id):
            raise PanelRefused("invalid")


def _refuse_guard_locked_entry(provider: Provider, environ: Mapping[str, str] | None) -> None:
    """D278. The Test button sends a real request with the saved key: it never does that for an entry the free-model guards keep
    locked (a file written before the guards, or by hand, that names a model that may bill)."""
    try:
        config = parse_engines(_read_document(environ), source="the engines page")
    except EnginesFileError:
        return  # a file that is refused as a whole is not run either; the Test keeps to its own checks
    if any(
        (engine := config.engines.get(engine_id)) is not None and (engine.refused_free or engine.refused_path)
        for engine_id in (provider.assist_id, provider.member_id)
    ):
        raise PanelRefused("model_not_free")


def _write_document(document: dict[str, Any], environ: Mapping[str, str] | None = None) -> None:
    """Validate with the loader, then replace the file in one step. Nothing is written when the loader refuses."""
    try:
        written = parse_engines(document, source="the engines page")
    except EnginesFileError as error:
        raise PanelRefused("invalid") from error
    _refuse_new_refused_entries(written, document, environ)
    path = panel_file(environ)
    if path.exists() and not _is_marked(path):
        raise PanelRefused("file_is_yours", 409)  # never over a file the page did not write
    path.parent.mkdir(parents=True, exist_ok=True)
    _backup(path)
    text = _HEADER + yaml.safe_dump(document, sort_keys=False, allow_unicode=True)
    handle, temporary = tempfile.mkstemp(dir=path.parent, prefix=".engines-", suffix=".tmp")
    try:
        with os.fdopen(handle, "w", encoding="utf-8") as out:
            out.write(text)
        os.chmod(temporary, 0o600)
        os.replace(temporary, path)
    except OSError as error:
        try:
            os.unlink(temporary)
        except OSError:
            pass
        raise PanelRefused("file_not_written", 500) from error


def _engines(document: dict[str, Any]) -> dict[str, Any]:
    table = document.setdefault("engines", {})
    if not isinstance(table, dict):
        raise PanelRefused("file_unreadable", 500)
    return table


# ── Keys ─────────────────────────────────────────────────────────────────────────────────────────


def key_saved(provider: Provider, environ: Mapping[str, str] | None = None) -> bool:
    """Whether a usable key is saved for the provider. Reads it only to judge its shape; says nothing else."""
    from .compatible_engine import read_key

    if not provider.needs_key or not _key_path_safe(provider, environ):
        return False
    return read_key(f"file:{key_file(provider, environ)}", os.environ if environ is None else environ) is not None


def save_key(provider_id: str, key: Any, environ: Mapping[str, str] | None = None) -> None:
    """Write the key to its own file, mode 600. Refuses a provider that cannot be switched on, one that takes no key, and
    anything that is not shaped like a key. The key is in no message, whatever happens."""
    from .compatible_engine import KEY_MAX_LENGTH, KEY_MIN_LENGTH, KEY_SHAPE, SUBSCRIPTION_TOKEN_MARKERS

    provider = _provider(provider_id)
    if provider.blocked is not None:
        raise PanelRefused(provider.blocked)
    if not provider.needs_key:
        raise PanelRefused("no_key_needed")
    if own_file_in_use(environ):
        raise PanelRefused("file_is_yours", 409)
    if not isinstance(key, str):
        raise PanelRefused("key_shape")
    text = key.strip()
    if (
        not KEY_MIN_LENGTH <= len(text) <= KEY_MAX_LENGTH
        or not text.isascii()
        or not KEY_SHAPE.fullmatch(text)
        or any(marker in text for marker in SUBSCRIPTION_TOKEN_MARKERS)
    ):
        raise PanelRefused("key_shape")
    path = key_file(provider, environ)
    if in_hidden_folder(str(path)):
        raise PanelRefused("file_not_written", 500)
    if not _key_path_safe(provider, environ):
        raise PanelRefused("file_not_written", 500)
    try:
        data_dir(environ).mkdir(parents=True, exist_ok=True)
        _ensure_keys_dir(path.parent)
        handle, temporary = tempfile.mkstemp(dir=path.parent, prefix=".key-")
        try:
            with os.fdopen(handle, "w", encoding="ascii") as out:
                out.write(text + "\n")
            os.chmod(temporary, 0o600)
            os.replace(temporary, path)
        except OSError:
            try:
                os.unlink(temporary)
            except OSError:
                pass
            raise
    except OSError as error:
        raise PanelRefused("file_not_written", 500) from error


def remove_key(provider_id: str, environ: Mapping[str, str] | None = None) -> None:
    """Delete the key's file. Missing is fine."""
    provider = _provider(provider_id)
    if not _key_path_safe(provider, environ):
        raise PanelRefused("file_not_written", 500)
    try:
        key_file(provider, environ).unlink()
    except FileNotFoundError:
        pass
    except OSError as error:
        raise PanelRefused("file_not_written", 500) from error


# ── Reading the cards ────────────────────────────────────────────────────────────────────────────


# ── Paid cards: the person's own API credits (D287) ──────────────────────────────────────────────

#: The currency of every paid card: the providers bill in US dollars and FreeDuet never converts money, so the cap is written in
#: the currency of the price table (`engine_prices.table_currency`). The engines file says it in `metered.currency`.
DAILY_SHARE = 10  # the daily cap is a tenth of the monthly one (decision of D287, listed for the maintainer)
MAX_CAP = 100_000


def paid_models(provider: Provider) -> list[str]:
    """The models of this provider that have a row in the price table: the only ones a paid card accepts."""
    from . import engine_prices

    host = engine_prices.host_of(provider.base_url)
    rows = engine_prices.load_table()[1]
    # D306: the dearest-last order, so the card offers the cheapest model first (input, then output, then the name).
    return [model for _key, model in sorted((((rows[(h, model)].input, rows[(h, model)].output, model), model) for h, model in rows if h == host))]


def _price_date(provider: Provider) -> str | None:
    from . import engine_prices

    host = engine_prices.host_of(provider.base_url)
    dates = [row.read_on for (table_host, _model), row in engine_prices.load_table()[1].items() if table_host == host]
    return min(dates) if dates else None


def _checked_cap(value: Any) -> "Decimal":
    """The monthly cap the person typed, as an exact amount with at most two decimals: a number above 0 and at most MAX_CAP. There is
    no default: nothing typed is `cap_first`, anything else that is not such a number is `cap_shape`."""
    from decimal import Decimal, InvalidOperation

    if value is None or (isinstance(value, str) and not value.strip()):
        raise PanelRefused("cap_first")
    if isinstance(value, bool) or not isinstance(value, (int, float, str)):
        raise PanelRefused("cap_shape")
    text = value.strip() if isinstance(value, str) else str(value)
    if isinstance(value, str) and not re.fullmatch(r"[0-9]{1,6}(\.[0-9]{1,2})?", text):
        raise PanelRefused("cap_shape")  # digits and at most two decimals: no sign, no exponent, no word
    try:
        amount = Decimal(text)
    except InvalidOperation as error:
        raise PanelRefused("cap_shape") from error
    if not amount.is_finite() or amount != amount.quantize(Decimal("0.01")) or not Decimal("0.01") <= amount <= MAX_CAP:
        raise PanelRefused("cap_shape")
    return amount.quantize(Decimal("0.01"))


def _daily_cap(monthly: "Decimal") -> "Decimal":
    from decimal import ROUND_UP, Decimal

    return max(Decimal("0.01"), (monthly / DAILY_SHARE).quantize(Decimal("0.01"), rounding=ROUND_UP))


def _entry_on(entry: Any) -> bool:
    return isinstance(entry, Mapping) and entry.get("enabled") is True


def _other_paid_live(document: Mapping[str, Any], provider: Provider) -> tuple[list[str], int]:
    """D287 review. The OTHER paid engines that are on: the paid cards (their ids) and the entries written by hand (a count). The `metered:` block
    is one block for all of them, so what they share is the cap, and a Save that changes it must say so."""
    table = document.get("engines") if isinstance(document.get("engines"), Mapping) else {}
    ours = {provider.assist_id, provider.member_id}
    cards: list[str] = []
    claimed: set[str] = set()
    for other in PROVIDERS.values():
        if not other.paid:
            continue
        claimed |= {other.assist_id, other.member_id}
        if other.id != provider.id and any(
            isinstance(table.get(name), Mapping) and table[name].get("enabled") is True and table[name].get("billing") == "metered"
            for name in (other.assist_id, other.member_id)
        ):
            cards.append(other.id)
    by_hand = sum(
        1 for name, entry in table.items()
        if name not in ours and name not in claimed and isinstance(entry, Mapping) and entry.get("enabled") is True and entry.get("billing") == "metered"
    )
    return cards, by_hand


def _shared_cap(document: Mapping[str, Any]) -> float | None:
    metered = document.get("metered") if isinstance(document.get("metered"), Mapping) else {}
    value = metered.get("monthly_cap")
    if metered.get("enabled") is True and isinstance(value, (int, float)) and not isinstance(value, bool) and value > 0:
        return float(value)
    return None


def _paid_view(provider: Provider, document: Mapping[str, Any], on: bool) -> dict[str, Any]:
    """What a paid card shows about money: the models that have a price, the caps the person wrote, and what all paid engines together
    have spent today and this month (UTC), read from the spend ledger. Numbers and words from a closed list; no key, no path."""
    from . import engine_prices
    from .engine_state import ledger_file
    from .ledger import Limits, shared

    metered = document.get("metered") if isinstance(document.get("metered"), Mapping) else {}

    def number(name: str) -> float | None:
        value = metered.get(name)
        return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) and value > 0 else None

    view: dict[str, Any] = {
        "models": paid_models(provider),
        "currency": engine_prices.table_currency(),
        "priceReadOn": _price_date(provider),
        "capMonthly": number("monthly_cap") if on else None,
        "capDaily": number("daily_cap") if on else None,
        "spentMonth": None, "spentToday": None, "unknownTurns": 0, "held": None, "heldUntil": None,
    }
    # D287 review: the limit is ONE for all paid engines. The card says so, with the value now in force and who shares it.
    shares, by_hand = _other_paid_live(document, provider)
    view["sharedCap"] = _shared_cap(document) if (shares or by_hand) else None
    view["sharedWith"] = shares
    view["sharedByHand"] = by_hand
    if not on or metered.get("enforce") != "ledger" or view["capMonthly"] is None or view["capDaily"] is None:
        return view
    try:
        from decimal import Decimal

        limits = Limits(str(metered.get("currency") or "").strip().upper(), Decimal(str(view["capDaily"])), Decimal(str(view["capMonthly"])))
        ledger = shared(ledger_file())
        shown = ledger.view(provider.member_id, limits)
        hold = ledger.hold(limits)
        view["spentMonth"], view["spentToday"] = shown["month"]["spent"], shown["day"]["spent"]
        view["unknownTurns"] = int(shown["month"]["cost_unknown_turns"])
        if hold is not None:
            view["held"] = {"daily": "daily", "monthly": "monthly"}.get(hold.kind, "unknown")
            view["heldUntil"] = hold.until.strftime("%Y-%m-%d %H:%M UTC") if hold.until is not None else None
    except Exception:  # noqa: BLE001 - a ledger that cannot be read is shown as "held: unknown", never as nothing spent
        view["held"] = "unknown"
    return view


def _card(provider: Provider, document: Mapping[str, Any], environ: Mapping[str, str] | None) -> dict[str, Any]:
    table = document.get("engines") if isinstance(document.get("engines"), Mapping) else {}
    assist = table.get(provider.assist_id) if isinstance(table.get(provider.assist_id), Mapping) else {}
    member = table.get(provider.member_id) if isinstance(table.get(provider.member_id), Mapping) else {}
    entry = assist or member
    model = entry.get("model") if isinstance(entry.get("model"), str) else ""
    base = assist.get("base_url") if isinstance(assist.get("base_url"), str) else provider.base_url
    return {
        "id": provider.id,
        "tag": provider.tag,
        "enabled": bool(assist.get("enabled") is True or member.get("enabled") is True) and provider.blocked is None,
        "paid": (
            None if not provider.paid or provider.blocked is not None
            else _paid_view(provider, document, bool(assist.get("enabled") is True or member.get("enabled") is True))
        ),
        "baseUrl": base,
        "model": model,
        "keySaved": key_saved(provider, environ),
        "needsKey": provider.needs_key,
        "cloud": provider.cloud,
        "forMembers": provider.member_base is not None and provider.blocked is None,
        "forAssistants": provider.blocked is None,
        "blocked": provider.blocked,
        "addressFixed": provider.address_fixed,
        "useFor": _use_for(provider, document),
    }


def panel_state(environ: Mapping[str, str] | None = None) -> dict[str, Any]:
    """What `GET /engines/panel` answers: every card, and whether the page may change them. No key, no path."""
    mine = own_file_in_use(environ)
    document = _read_document(environ)
    return {
        "editable": not mine,
        "reason": "file_is_yours" if mine else None,
        "providers": [_card(provider, document, environ) for provider in PROVIDERS.values()],
    }


# ── Changing a card ──────────────────────────────────────────────────────────────────────────────


#: Ports of FreeDuet's own services, which a local card never points at (the agent itself, the server, the app, the supervisor and its published port, the database, the Docker API on 2375 and 2376).
_REFUSED_LOCAL_PORTS = frozenset({2375, 2376, 3001, 3010, 3101, 3110, 4230, 4231, 4300, 4500, 5432})
#: D377: where the Ollama card looks second when its stock address cannot be connected to: the bridge on the Docker host's bridge
#: address (`host.docker.internal` is that address), which relays to an Ollama that listens on this computer's loopback only.
OLLAMA_BRIDGE_ADDRESS = "http://host.docker.internal:11435/v1"
_ACCOUNT = re.compile(r"[A-Za-z0-9]{8,64}")
_LOCAL_PATH = re.compile(r"(/[A-Za-z0-9._~\-]*){0,8}")


#: Address ranges the Docker networks of this installation use. A bare address in them is a container (or the Docker host's own
#: bridge), not a computer of the person's, so a local card never points at one. The one exception is the host forwarder.
_DOCKER_RANGES = tuple(ipaddress.ip_network(net) for net in ("172.16.0.0/12", "198.18.0.0/15"))
_HOST_FORWARDER = (ipaddress.ip_address("198.19.255.1"), 11435)  # reaches the Ollama on the host (docs/design/local-models.md)


def _local_host_ok(host: str, port: int | None = None) -> bool:
    """Loopback, `host.docker.internal`, a `*.local` name, or an address literal in the person's own LAN (10.0.0.0/8,
    192.168.0.0/16, unique-local IPv6). Never: link-local (169.254.0.0/16 holds a cloud's metadata service, fe80::/10), the
    Docker networks' ranges (172.16.0.0/12, 198.18.0.0/15) except the host forwarder 198.19.255.1 on port 11435, a public
    address, or a name with no dot (a service of the compose network: postgres, supervisor, agent-freeduet...)."""
    host = host.lower().rstrip(".")
    if host in ("localhost", "host.docker.internal"):
        return True
    if host.endswith(".local") and len(host) > len(".local") and re.fullmatch(r"[a-z0-9.\-]+", host):
        return True
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return False
    if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped is not None:
        address = address.ipv4_mapped
    if address.is_link_local:
        return False
    if address == _HOST_FORWARDER[0]:
        return port == _HOST_FORWARDER[1]
    if any(address in net for net in _DOCKER_RANGES if address.version == net.version):
        return False
    return address.is_loopback or address.is_private


def checked_address(provider: Provider, value: Any, environ: Mapping[str, str] | None = None) -> str:
    """The address a card may use, or a refusal. A key is sent only to the host a provider's own card names (B2 of the review of
    PR #414): a cloud provider's host is its own, and only Cloudflare's account part is the person's to write. A local card
    may reach this machine or its own network, and never one of FreeDuet's own services."""
    if not isinstance(value, str):
        raise PanelRefused("address_shape")
    text = value.strip().rstrip("/")
    if provider.address_to_fill and "<" in text:
        raise PanelRefused("address_first")
    if not text or len(text) > 300 or re.search(r"[\s<>]", text):
        raise PanelRefused("address_shape")
    if provider.address_fixed:
        if text != provider.base_url.rstrip("/"):
            raise PanelRefused("address_fixed")
        return text
    try:
        parts = urlsplit(text)
        port = parts.port
    except ValueError as error:
        raise PanelRefused("address_shape") from error
    host = (parts.hostname or "").lower()
    if parts.username is not None or parts.password is not None or "@" in parts.netloc or parts.query or parts.fragment:
        raise PanelRefused("address_shape")
    if provider.cloud and not provider.own_address:
        expected = urlsplit(provider.base_url)
        if parts.scheme != "https" or host != expected.hostname or port is not None:
            raise PanelRefused("address_host")
        if not re.fullmatch(r"/client/v4/accounts/[A-Za-z0-9]{8,64}/ai/v1", parts.path):
            raise PanelRefused("address_shape")
        return text
    env = os.environ if environ is None else environ
    own = {int(v) for v in (env.get("FREEDUET_PORT"), env.get("PORT"), env.get("SUPERVISOR_PORT")) if v and v.strip().isdigit()}
    if (
        parts.scheme not in ("http", "https")
        or not _local_host_ok(host, port)
        or not _LOCAL_PATH.fullmatch(parts.path)
        or any(segment in (".", "..") for segment in parts.path.split("/"))
    ):
        raise PanelRefused("address_host")
    if port is not None and (port in _REFUSED_LOCAL_PORTS or port in own):
        raise PanelRefused("address_host")
    if provider.own_address:
        # D113: a router takes a key, and the loader sends a key over plain http only to this machine (`is_local_host`), so any
        # other host needs https. The address is the OpenAI-format base (it ends in /v1); a member's address is derived from it.
        if parts.scheme == "http" and not is_local_host(host):
            raise PanelRefused("address_host")
        if not parts.path.endswith("/v1"):
            raise PanelRefused("address_shape")
    return text


def _checked_model(provider: Provider, value: Any) -> str:
    if not isinstance(value, str) or not _MODEL.fullmatch(value.strip()):
        raise PanelRefused("model_shape")
    text = value.strip()
    if provider.free_model_only and not (text == OPENROUTER_FREE_ROUTER or _FREE_SUFFIX.fullmatch(text)):
        # D107: only `openrouter/free` or one id ending in `:free` costs nothing; the loader refuses anything else.
        raise PanelRefused("model_not_free")
    if provider.id == "google" and not (_GEMINI_FREE_MODEL.fullmatch(text) or text in GEMINI_LIVE_MODELS):
        # D273: only a Flash model has a free tier; the loader refuses anything else on a free entry there.
        raise PanelRefused("model_not_flash")
    if provider.id == "kilo" and not kilo_model_is_free(text):
        raise PanelRefused("model_not_listed_free")
    if provider.id == "zai" and text not in ZAI_FREE_MODELS:
        raise PanelRefused("model_not_listed_free")
    return text


def _member_address(provider: Provider, base_url: str) -> str | None:
    if provider.member_base is None:
        return None
    if provider.address_fixed:
        return provider.member_base
    if provider.member_format == "openai":
        # D308: the hop sends the OpenAI format to `{base}/chat/completions`, so `/v1` stays. A keyless entry may name this machine or
        # the host of a container only (engines.py `_plain_local`): another address on the network keeps the helpers' entry alone.
        from .engines import _plain_local

        return base_url.rstrip("/") if _plain_local(base_url) else None
    return re.sub(r"/v1/?$", "", base_url)


def _available_members() -> list[str]:
    """The team's member ids (the keys of chains), from the team file. Empty when there is none."""
    try:
        return [member for member in load_prompts() if isinstance(member, str)]
    except Exception:  # noqa: BLE001 - the card then offers nobody
        return []


def _chosen_members(provider: Provider, document: Mapping[str, Any]) -> list[str]:
    chains = document.get("chains")
    if not isinstance(chains, Mapping):
        return []
    return sorted(
        name for name, ids in chains.items()
        if name != "default" and isinstance(ids, list) and provider.member_id in ids
    )


def _use_for(provider: Provider, document: Mapping[str, Any]) -> dict[str, Any] | None:
    """Which members a CLOUD engine with a member entry is used for. None for any other card (a local engine joins every chain)."""
    if provider.member_base is None or not provider.cloud:
        return None
    return {"available": _available_members(), "chosen": _chosen_members(provider, document)}


def _set_chains(document: dict[str, Any], provider: Provider, on: bool, members: list[str] | None = None, has_member: bool = True) -> None:
    """The assistants' chain, and the members' chains. A LOCAL engine joins every chain. A CLOUD engine joins only the chains of
    the members the person chose (decision of the review of PR #414: what a free cloud service reads is the person's choice,
    member by member, and none by default); the `default` chain never gets it."""
    assistants = document.setdefault("assistants", {})
    if isinstance(assistants, dict):
        chain = [item for item in (assistants.get("chain") or []) if item != provider.assist_id]
        if on:
            chain.append(provider.assist_id)
        assistants["chain"] = chain
    chains = document.get("chains")
    if provider.member_base is None or not isinstance(chains, dict):
        return
    on = on and has_member  # D308: a local address the keyless entry may not name has no member entry, so it is in no chain
    chosen = [] if not (on and provider.cloud) else (members if members is not None else _chosen_members(provider, document))
    # D147: an engine that is already in a chain keeps its index there (the person may have put it first, D112/D115, and for a member
    # in own_order the router keeps the file's order); it is appended only where it newly joins, and removed where it no longer belongs.
    for name, ids in list(chains.items()):
        ids = list(ids or [])
        belongs = on and (name in chosen if provider.cloud else True)
        if not belongs:
            ids = [item for item in ids if item != provider.member_id]
        elif provider.member_id not in ids:
            ids.append(provider.member_id)
        chains[name] = ids
    for member in chosen:
        if member not in chains:
            chains[member] = [*(chains.get("default") or []), provider.member_id]


def apply_change(
    provider_id: str,
    *,
    enabled: Any = None,
    base_url: Any = None,
    model: Any = None,
    members: Any = None,
    context_tokens: Any = None,
    environ: Mapping[str, str] | None = None,
) -> dict[str, Any]:
    """Switch a card on or off, set its address and model, and (a cloud engine a member can run on) choose which members use it.
    Raises :class:`PanelRefused` and writes nothing when the change cannot be made; otherwise the engines file is replaced and
    the new card is returned. ``context_tokens`` (D121) is the model's context size when the caller could read it (``local_context``);
    for a free OpenRouter model it is taken from the model list the page fetched. It is written on the member entry only, and only
    when it is known: an unknown size is not guessed here, the loader's default for a local model applies."""
    provider = _provider(provider_id)
    if own_file_in_use(environ):
        raise PanelRefused("file_is_yours", 409)
    if provider.blocked is not None:
        raise PanelRefused(provider.blocked)
    if provider.paid:
        raise PanelRefused("paid_card")  # D287: a paid card is saved with `apply_paid` (a cap is required), never as a free one
    if enabled is not None and not isinstance(enabled, bool):
        raise PanelRefused("enabled_shape")

    document = copy.deepcopy(_load_document(environ))
    table = _engines(document)
    current = table.get(provider.assist_id) if isinstance(table.get(provider.assist_id), dict) else {}
    address = checked_address(provider, base_url, environ) if base_url is not None else current.get("base_url", provider.base_url)
    chosen_model = _checked_model(provider, model) if model is not None else current.get("model")
    earlier_member = table.get(provider.member_id) if isinstance(table.get(provider.member_id), dict) else {}
    # D277: a Live model writes the assistants' entry off, so "on" is read from either entry.
    switched_on = enabled if enabled is not None else bool(current.get("enabled") is True or earlier_member.get("enabled") is True)

    chosen_members: list[str] | None = None
    if members is not None:
        known = _available_members()
        if (
            provider.member_base is None
            or not provider.cloud
            or not isinstance(members, list)
            or not all(isinstance(item, str) and item in known for item in members)
        ):
            raise PanelRefused("members_shape")
        if members and not switched_on:
            raise PanelRefused("switch_on_first")
        chosen_members = sorted(set(members))

    if switched_on:
        if provider.own_address and not (isinstance(address, str) and address.strip()):
            raise PanelRefused("address_first")  # D113: a router has no default address
        if not isinstance(chosen_model, str) or not chosen_model.strip() or not _MODEL.fullmatch(chosen_model):
            raise PanelRefused("model_first")
        if provider.address_to_fill and "<" in str(address):
            raise PanelRefused("address_first")
        if provider.needs_key and not key_saved(provider, environ):
            raise PanelRefused("key_first")
    if not isinstance(address, str):
        raise PanelRefused("address_shape")
    if "<" not in address:
        address = checked_address(provider, address, environ)  # also an address already in the file: judged again

    reference = f"file:{key_file(provider, environ)}" if provider.needs_key else None
    shared: dict[str, Any] = {"billing": "free", "tier": "C", "enabled": bool(switched_on)}
    if isinstance(chosen_model, str) and chosen_model:
        shared["model"] = chosen_model
    live = provider.id == "google" and chosen_model in GEMINI_LIVE_MODELS  # D277: a Live model answers a member through the Live route only
    assist: dict[str, Any] = {"kind": "openai-compatible", "base_url": address, **shared}
    if live:
        assist["enabled"] = False  # the light assistants make a plain chat request, which a Live model does not answer
    if provider.own_address:
        assist["router"] = True
    if reference:
        assist["credential_secret_ref"] = reference
    table[provider.assist_id] = assist
    member_address = _member_address(provider, address)
    if member_address is not None:
        member: dict[str, Any] = {"kind": COMPATIBLE_KIND, "base_url": member_address, **shared}
        if live:
            member["format"] = "gemini-live"
        elif provider.member_format is not None:
            member["format"] = provider.member_format
        if provider.own_address:
            # D113: a router to cloud models is not a small local model: the loader reads `router` and gives it the router's
            # own patience, the cloud notice and the D101 sentence, and the full turn, not the light one (D108).
            member["router"] = True
            member["light"] = False
        if reference:
            member["credential_secret_ref"] = reference
        else:
            member["no_key"] = True
        if "pictures" in earlier_member:
            member["pictures"] = earlier_member["pictures"]  # D281: the person's own setting stays whatever the panel rewrites
        known = _known_context(provider, chosen_model, context_tokens)
        before = table.get(provider.member_id)
        if known is None and isinstance(before, Mapping) and before.get("model") == chosen_model:
            known = _known_context(provider, chosen_model, before.get("context_tokens"))  # the same model: what was read stays
        if known is not None:
            member["context_tokens"] = known
        table[provider.member_id] = member
    elif provider.member_base is not None:
        table.pop(provider.member_id, None)  # D308: the address moved off this machine: no keyless member entry stays
    _set_chains(document, provider, bool(switched_on), chosen_members, has_member=member_address is not None)
    _write_document(document, environ)
    return _card(provider, document, environ)


def apply_paid(
    provider_id: str,
    *,
    key: Any = None,
    monthly_cap: Any = None,
    model: Any = None,
    members: Any = None,
    replace_cap: Any = None,
    environ: Mapping[str, str] | None = None,
) -> dict[str, Any]:
    """D287. SAVE on a paid card: the key (its own file, never shown again), the entry with `billing: metered`, and the person's own
    `metered:` words (enabled, the monthly cap the person typed, a daily cap of a tenth of it, `enforce: ledger`, the currency of the
    price table), all through the panel's writer with its backup. Raises :class:`PanelRefused` and writes nothing for a missing or
    malformed cap, a model with no price, a missing key, or members that are not the team's. The key is written only when every
    other check has passed. A paid engine joins the chains after the logins and the free engines (the router sorts every chain
    that way unless the person confirmed their own order, D115); `members` are the members it may serve, none by default. The loader
    and the paid gate are asked before anything is written: a change the router would then refuse is refused here."""
    from decimal import Decimal

    from . import engine_prices
    from .engines import paid_gateway_gap

    provider = _provider(provider_id)
    if provider.blocked is not None:
        raise PanelRefused(provider.blocked)
    if not provider.paid:
        raise PanelRefused("not_paid_card")
    if own_file_in_use(environ):
        raise PanelRefused("file_is_yours", 409)
    cap = _checked_cap(monthly_cap)
    if not isinstance(model, str) or not _MODEL.fullmatch(model.strip()):
        raise PanelRefused("model_first")
    chosen_model = model.strip()
    if chosen_model not in paid_models(provider):
        raise PanelRefused("model_no_price")
    if members is None:
        members = _chosen_members(provider, _read_document(environ))  # a change of the cap alone keeps the members already chosen
    known = _available_members()
    if not isinstance(members, list) or not all(isinstance(item, str) and item in known for item in members):
        raise PanelRefused("members_shape")
    given = isinstance(key, str) and key.strip() != ""
    if key is not None and not isinstance(key, str):
        raise PanelRefused("key_shape")
    if not given and not key_saved(provider, environ):
        raise PanelRefused("key_first")

    document = copy.deepcopy(_load_document(environ))
    table = _engines(document)
    # D287 review: the `metered:` block is one block for all paid engines. A Save that would change a cap other paid engines live under is
    # not made silently: it needs the person's tick (`replaceCap`), and the card shows the value that is in force.
    shares, by_hand = _other_paid_live(document, provider)
    in_force = _shared_cap(document)
    if (shares or by_hand) and in_force is not None and Decimal(str(in_force)) != cap and replace_cap is not True:
        raise PanelRefused("cap_replace")
    earlier_member = table.get(provider.member_id) if isinstance(table.get(provider.member_id), dict) else {}
    reference = f"file:{key_file(provider, environ)}"
    shared: dict[str, Any] = {"billing": "metered", "tier": "C", "enabled": True, "model": chosen_model, "credential_secret_ref": reference}
    table[provider.assist_id] = {"kind": "openai-compatible", "base_url": provider.base_url, **shared}
    member: dict[str, Any] = {"kind": COMPATIBLE_KIND, "base_url": provider.member_base, "format": provider.member_format or "openai", **shared}
    if "pictures" in earlier_member:
        member["pictures"] = earlier_member["pictures"]
    table[provider.member_id] = member
    document["metered"] = {
        "enabled": True, "currency": engine_prices.table_currency(), "daily_cap": float(_daily_cap(cap)), "monthly_cap": float(cap),
        "enforce": "ledger",
    }
    _set_chains(document, provider, True, sorted(set(members)))
    try:
        loaded = parse_engines(document, source="the engines page")
    except EnginesFileError as error:
        raise PanelRefused("invalid") from error
    for engine_id in (provider.member_id, provider.assist_id):
        written = loaded.engines.get(engine_id)
        if written is None or paid_gateway_gap(written, loaded) is not None or written.refused_free or written.refused_path:
            raise PanelRefused("paid_not_ready")  # the router would refuse it: nothing is written
    if given:
        save_key(provider_id, key, environ)
    _write_document(document, environ)
    return _card(provider, document, environ)


def switch_off_paid(provider_id: str, environ: Mapping[str, str] | None = None) -> dict[str, Any]:
    """D287. The one button that switches a paid card off: both entries are written `enabled: false` and leave every chain, and the
    router is rebuilt by the caller, so the next message cannot use it. The key and the cap words stay (switching it on again asks
    for a cap anyway). `metered.enabled` goes false when no paid entry is on any more."""
    provider = _provider(provider_id)
    if not provider.paid or provider.blocked is not None:
        raise PanelRefused("not_paid_card")
    if own_file_in_use(environ):
        raise PanelRefused("file_is_yours", 409)
    document = copy.deepcopy(_load_document(environ))
    table = _engines(document)
    for engine_id in (provider.assist_id, provider.member_id):
        if isinstance(table.get(engine_id), dict):
            table[engine_id]["enabled"] = False
    _set_chains(document, provider, False, [])
    still_on = any(
        _entry_on(table.get(other.member_id)) or _entry_on(table.get(other.assist_id))
        for other in PROVIDERS.values() if other.paid and other.id != provider.id
    )
    metered = document.get("metered")
    if not still_on and isinstance(metered, dict):
        metered["enabled"] = False
    _write_document(document, environ)
    return _card(provider, document, environ)


def engine_settings(environ: Mapping[str, str] | None = None) -> dict[str, tuple[Any, Any, Any]]:
    """D280. What decides which engine an entry is, by entry id: its address, model and format, as the file holds them now. An
    unreadable file gives nothing (the change that follows then reports its own refusal)."""
    try:
        table = _engines(copy.deepcopy(_load_document(environ)))
    except PanelRefused:
        return {}
    return {
        str(name): (entry.get("base_url"), entry.get("model"), entry.get("format"))
        for name, entry in table.items()
        if isinstance(entry, Mapping)
    }


def changed_engines(before: Mapping[str, tuple[Any, Any, Any]], after: Mapping[str, tuple[Any, Any, Any]]) -> set[str]:
    """D280. The entries whose address, model or format differ between two `engine_settings` (one only in `after` is new: it has no
    record to reset, and the reset of a missing record is harmless). An entry that did not change is not in the answer."""
    return {name for name, settings in after.items() if name in before and before[name] != settings}


def _known_context(provider: Provider, model: Any, given: Any) -> int | None:
    """D121. The context size to write for this member entry: the one the caller gave (read from Ollama), else the one OpenRouter's
    model list gave for this model. None when neither is known or valid; a value out of the loader's bounds is dropped here, so a
    wrong number read from a provider can never make the loader refuse the whole file."""
    value = given
    if value is None and provider.free_model_only and isinstance(model, str):
        value = _free_models_cache["contexts"].get(model)
    if isinstance(value, bool) or not isinstance(value, int) or not MIN_CONTEXT_TOKENS <= value <= MAX_CONTEXT_TOKENS:
        return None
    return value


def _set_own_order(document: dict[str, Any], member_id: str, on: bool) -> None:
    """D115: add the member to the file's ``own_order`` list, or drop it (and the whole key when it is then empty)."""
    raw = document.get("own_order")
    members = [item for item in raw if isinstance(item, str)] if isinstance(raw, list) else []
    members = [item for item in members if item != member_id]
    if on:
        members.append(member_id)
    if members:
        document["own_order"] = members
    else:
        document.pop("own_order", None)


def apply_order(
    member_id: Any,
    order: Any,
    *,
    current: list[str] | None = None,
    confirmed: Any = False,
    environ: Mapping[str, str] | None = None,
) -> dict[str, Any]:
    """D112, D115: put one member's engines in a new order, by hand. ``order`` is the member's whole chain as the page shows it
    (``current``, else every engine of the member's chain that will run), in the new order. It must be a permutation of
    it: nothing added, nothing dropped, nothing unknown. Engines the chain names that do not run keep their place in the file.
    The same rules as every change here: only the page's own marked file (`file_is_yours`), validated by the loader, a
    backup, written in one step.

    By default the router puts subscription logins first, then free engines, then metered ones, whatever order the file lists
    (``engines.order_logins_first``). The person is free to choose another order (D115), so an order that leaves that group order
    is written only when ``confirmed`` is exactly ``True``: the member is then added to the file's ``own_order`` list, and the
    router keeps that member's order as written. Without the confirmation nothing is written and the answer is
    `order_needs_confirmation` (409) with the kind of break: `free_before_login` or `paid_before_free_or_login`. An order that
    goes back to the group order drops the member from ``own_order``. A paid engine still runs only when the person has switched
    it on (``metered``); this changes no switch.
    Returns ``{"member", "chain", "changed", "ownOrder", "confirmedKind"}``; nothing is written when the order is the one in use.
    ``confirmedKind`` is the kind the person confirmed in this call (None when the order needed none)."""
    if own_file_in_use(environ):
        raise PanelRefused("file_is_yours", 409)
    if not isinstance(member_id, str) or member_id not in _available_members():
        raise PanelRefused("unknown_member", 404)
    if not isinstance(order, list) or not all(isinstance(item, str) for item in order):
        raise PanelRefused("order_shape")
    if not isinstance(confirmed, bool):
        raise PanelRefused("order_shape")
    document = copy.deepcopy(_load_document(environ))
    try:
        config = parse_engines(document, source="the engines page")
        shown = list(current) if current is not None else [engine.id for engine in ordered_chain(member_id, config)]
    except EnginesFileError as error:
        raise PanelRefused("invalid") from error
    if len(set(order)) != len(order) or sorted(order) != sorted(shown):
        raise PanelRefused("order_not_permutation")
    chains = document.get("chains")
    if not isinstance(chains, dict):
        raise PanelRefused("file_unreadable", 500)
    in_file = list(chains.get(member_id) or chains.get("default") or [])
    if not set(shown) <= set(in_file):
        raise PanelRefused("order_not_permutation")
    own = member_id in config.own_order
    if order == shown:
        return {"member": member_id, "chain": shown, "changed": False, "ownOrder": own, "confirmedKind": None}
    slots = [at for at, engine in enumerate(in_file) if engine in set(shown)]
    for slot, engine in zip(slots, order):
        in_file[slot] = engine
    chains[member_id] = in_file
    wanted = set(shown)
    try:
        # First as the router would sort it: the order is in the group order when the sort leaves it as written.
        _set_own_order(document, member_id, False)
        sorted_chain = parse_engines(document, source="the engines page")
        kept = [engine.id for engine in ordered_chain(member_id, sorted_chain) if engine.id in wanted]
        kind = None
        if kept != order:
            kind = order_break(sorted_chain.engines[engine_id] for engine_id in order)
            if kind is None:  # cannot happen: an order the sort changes is out of group; refuse rather than guess
                raise PanelRefused("invalid")
            if confirmed is not True:
                raise PanelRefused("order_needs_confirmation", 409, kind)
            _set_own_order(document, member_id, True)
            own_config = parse_engines(document, source="the engines page")
            if [engine.id for engine in ordered_chain(member_id, own_config) if engine.id in wanted] != order:
                raise PanelRefused("invalid")
    except EnginesFileError as error:
        raise PanelRefused("invalid") from error
    _write_document(document, environ)
    return {"member": member_id, "chain": order, "changed": True, "ownOrder": kind is not None, "confirmedKind": kind}


def apply_claude_choice(
    member_id: Any, model: Any, effort: Any, *, environ: Mapping[str, str] | None = None
) -> dict[str, Any]:
    """D139: set one member's optional Claude model and effort (the subscription Claude Code engine only). ``model`` is one word
    of ``claude_choice.MODELS`` and ``effort`` one of ``claude_choice.EFFORTS``; ``None`` or ``"default"`` means the subscription's
    own default, which writes no flag. Anything else is refused (`claude_choice_invalid`): no free text is ever stored, so none can
    reach the command line. The same rules as every change here: only the page's own marked file, validated by the loader, a
    backup, written in one step. It switches nothing on, changes no order and touches no other engine.
    Returns ``{"member", "model", "effort", "changed"}``; nothing is written when the choice is the one in the file."""
    if own_file_in_use(environ):
        raise PanelRefused("file_is_yours", 409)
    if not isinstance(member_id, str) or member_id not in _available_members():
        raise PanelRefused("unknown_member", 404)
    wanted = []
    for value, allowed in ((model, MODELS), (effort, EFFORTS)):
        if value is None or value == "default":
            wanted.append(None)
        elif isinstance(value, str) and value in allowed:
            wanted.append(value)
        else:
            raise PanelRefused("claude_choice_invalid")
    document = copy.deepcopy(_load_document(environ))
    try:
        before = parse_engines(document, source="the engines page").claude.get(member_id, ClaudeChoice())
    except EnginesFileError as error:
        raise PanelRefused("invalid") from error
    choice = ClaudeChoice(wanted[0], wanted[1])
    if choice == before:
        return {"member": member_id, "model": choice.model, "effort": choice.effort, "changed": False}
    table = document.get("claude")
    table = dict(table) if isinstance(table, dict) else {}
    if choice.is_default():
        table.pop(member_id, None)
    else:
        table[member_id] = {key: value for key, value in (("model", choice.model), ("effort", choice.effort)) if value}
    if table:
        document["claude"] = table
    else:
        document.pop("claude", None)
    _write_document(document, environ)
    return {"member": member_id, "model": choice.model, "effort": choice.effort, "changed": True}


# ── The two small requests a card makes ──────────────────────────────────────────────────────────


_BUSY_WORDS = re.compile(r"\bunavailable\b|\bhigh demand\b|\boverloaded\b", re.IGNORECASE)


def _classify(status: int, text: str = "") -> str:
    """The HTTP status as one word of a closed list. The status itself is never passed on. `busy` (D276): the provider says it is
    overloaded (503 or 529, or a 5xx whose own words say UNAVAILABLE, high demand or overloaded); `model_missing`: 404, and the 400s."""
    if status == 200:
        return "ok"
    if status in (401, 403):
        return "key_rejected"
    if status in (400, 404, 422):
        return "model_missing"
    if status in (402, 429):
        return "rate_limited"
    if status in (503, 529) or (status >= 500 and _BUSY_WORDS.search(text[:2000])):
        return "busy"
    return "unreachable"


async def _ask(
    method: str,
    url: str,
    key: str | None,
    body: dict[str, Any] | None,
    transport: httpx.AsyncBaseTransport | None,
    refused: list[bool] | None = None,
) -> tuple[str, Any]:
    """One request. ``(code, json-or-None)`` with the code from the closed list of :func:`_classify`. The key goes in a header
    to the address :func:`checked_address` already judged; nothing it can appear in comes back. ``refused`` (D377) is a list the
    caller passes to learn that no connection could be made at all (a refused connection or an unknown name), as against an
    answer with an error status or a timeout: it gets one True in that case and nothing else changes."""
    headers = {"content-type": "application/json"}
    if key:
        headers["authorization"] = f"Bearer {key}"
    try:
        async with httpx.AsyncClient(
            timeout=REQUEST_TIMEOUT_S, transport=transport, trust_env=False, follow_redirects=False
        ) as client:
            response = await client.request(method, url, json=body, headers=headers)
    except Exception as error:  # noqa: BLE001 - a timeout, a refused connection, anything: one word, never what the library wrote
        if refused is not None and isinstance(error, httpx.ConnectError):
            refused.append(True)
        return "unreachable", None
    parsed: Any = None
    if response.status_code == 200:
        try:
            parsed = response.json()
        except ValueError:
            return "unreachable", None
    return _classify(response.status_code), parsed


async def _ask_first_chunk(
    url: str,
    key: str | None,
    body: dict[str, Any],
    transport: httpx.AsyncBaseTransport | None,
) -> str:
    """D276. A streamed POST, read only as far as its first chunk or its first error: the code of :func:`_classify`. The key goes in a
    header to the address :func:`checked_address` already judged. Nothing the provider wrote comes back, only the word."""
    headers = {"content-type": "application/json", "accept": "text/event-stream"}
    if key:
        headers["authorization"] = f"Bearer {key}"
    timeout = httpx.Timeout(connect=REQUEST_TIMEOUT_S, read=FIRST_BYTE_S, write=REQUEST_TIMEOUT_S, pool=REQUEST_TIMEOUT_S)
    try:
        async with httpx.AsyncClient(timeout=timeout, transport=transport, trust_env=False, follow_redirects=False) as client:
            async with client.stream("POST", url, json=body, headers=headers) as response:
                if response.status_code == 200:
                    async for piece in response.aiter_bytes():
                        if piece:
                            return "ok"
                    return "unreachable"  # a 200 with nothing in it
                raw = b""
                async for piece in response.aiter_bytes():
                    raw += piece
                    if len(raw) >= 4096:
                        break
                return _classify(response.status_code, raw.decode("utf-8", "replace"))
    except Exception:  # noqa: BLE001 - a timeout, a refused connection, anything: one word, never what the library wrote
        return "unreachable"


# ── D327: the read-aloud voice, Gemini text-to-speech ──────────────────────────────────────────────
# A SECOND READER of the key store: this is the only place besides the card's own test and the router that opens
# ``keys/google``. It reads the FREE `google` provider's key and no other (never `google-paid`, never a metered provider).
# The server (voice-routes.ts) cannot see this folder; it sends only `{text, voice}` here and gets audio or one word back.
#
# D329: the model id, the path, the request and the answer follow Google's text-to-speech guide for the Gemini API
# (ai.google.dev, "Text-to-speech generation (TTS)", read on 11 December 2026): model `gemini-3.8-flash-tts`, POST
# `/v1beta/models/{model}:generateContent`, `speechConfig.voiceConfig.voice`, and a unary answer that is already a WAV file
# (24 kHz, mono, 16-bit) at `candidates[0].content.parts[0].inlineData.data`. D327 had written them from memory, and the
# live call of 11 December fell back to the local voice. They stay settings, so a change at Google is a one-line fix.
SPEAK_HOST = "https://generativelanguage.googleapis.com"  # fixed: the key goes to this host only
SPEAK_DEFAULT_MODEL = "gemini-3.8-flash-tts"  # D329: Google's TTS guide (speech-generation), read 11 Dec 2026
SPEAK_DEFAULT_PATH = "/v1beta/models/{model}:generateContent"
SPEAK_TIMEOUT_S = 10.0
SPEAK_MAX_TEXT = 600
SPEAK_MAX_AUDIO_BYTES = 5 * 1024 * 1024
_SPEAK_MODEL_OK = re.compile(r"[A-Za-z0-9._-]{1,80}")
_SPEAK_PATH_OK = re.compile(r"/[A-Za-z0-9._:/{}-]{1,120}")
_SPEAK_VOICE_OK = re.compile(r"[A-Za-z0-9_-]{1,64}")


def _speak_int(environ: Mapping[str, str], name: str, default: int, low: int, high: int) -> int:
    try:
        value = int((environ.get(name) or "").strip() or default)
    except ValueError:
        return default
    return value if low <= value <= high else default


def wav_wrap(pcm: bytes, rate: int, channels: int, width: int) -> bytes:
    """PCM (little-endian, signed) as a WAV file."""
    import struct

    header = b"RIFF" + struct.pack("<I", 36 + len(pcm)) + b"WAVEfmt " + struct.pack(
        "<IHHIIHH", 16, 1, channels, rate, rate * channels * width, channels * width, width * 8
    ) + b"data" + struct.pack("<I", len(pcm))
    return header + pcm


async def speak_google(
    text: Any,
    voice: Any,
    environ: Mapping[str, str] | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
) -> bytes:
    """WAV audio for ``text`` in Gemini voice ``voice``, using the saved key of the free `google` provider only. Raises
    :class:`PanelRefused` with one word (`key_first`, `bad_request`, `unreachable`, `too_big`); never a key, an address, a status or a
    body from Google."""
    env = os.environ if environ is None else environ
    if not isinstance(text, str) or not text.strip() or len(text.strip()) > SPEAK_MAX_TEXT:
        raise PanelRefused("bad_request")
    if not isinstance(voice, str) or not _SPEAK_VOICE_OK.fullmatch(voice):
        raise PanelRefused("bad_request")
    provider = _provider("google")  # the literal id: nothing in the request can name another provider
    if not _key_path_safe(provider, environ):
        raise PanelRefused("key_first")
    from .compatible_engine import read_key

    key = read_key(f"file:{key_file(provider, environ)}", env)
    if key is None:
        raise PanelRefused("key_first")
    model = (env.get("FREEDUET_VOICE_GEMINI_MODEL") or "").strip() or SPEAK_DEFAULT_MODEL
    path = (env.get("FREEDUET_VOICE_GEMINI_PATH") or "").strip() or SPEAK_DEFAULT_PATH
    # Review of PR #854: a model of "." or one holding ".." would change the path once it is put in (the host stays fixed).
    if (
        not _SPEAK_MODEL_OK.fullmatch(model)
        or model == "."
        or ".." in model
        or not _SPEAK_PATH_OK.fullmatch(path)
        or "//" in path
        or ".." in path
    ):
        raise PanelRefused("bad_request")
    rate = _speak_int(env, "FREEDUET_VOICE_GEMINI_RATE", 24000, 8000, 96000)
    channels = _speak_int(env, "FREEDUET_VOICE_GEMINI_CHANNELS", 1, 1, 2)
    width = _speak_int(env, "FREEDUET_VOICE_GEMINI_WIDTH", 2, 1, 4)
    # D329: the request of Google's TTS guide for the Gemini 3.x TTS models: `voiceConfig.voice`. A `gemini-2.` model set by hand keeps
    # the older `prebuiltVoiceConfig.voiceName` form (from memory, not checked).
    voice_config = {"prebuiltVoiceConfig": {"voiceName": voice}} if model.startswith("gemini-2.") else {"voice": voice}
    body = {
        "contents": [{"role": "user", "parts": [{"text": text.strip()}]}],
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {"voiceConfig": voice_config},
        },
    }
    url = SPEAK_HOST + path.replace("{model}", model)
    timeout = httpx.Timeout(SPEAK_TIMEOUT_S)
    try:
        async with httpx.AsyncClient(timeout=timeout, transport=transport, trust_env=False, follow_redirects=False) as client:
            async with client.stream("POST", url, json=body, headers={"x-goog-api-key": key, "content-type": "application/json"}) as response:
                if response.status_code != 200:
                    raise PanelRefused("unreachable", 502)
                raw = b""
                async for piece in response.aiter_bytes():
                    raw += piece
                    if len(raw) > SPEAK_MAX_AUDIO_BYTES * 2:  # base64 is a third bigger than the audio
                        raise PanelRefused("too_big", 502)
    except PanelRefused:
        raise
    except Exception:  # noqa: BLE001 - a timeout, a refused connection, anything: one word, never what the library wrote
        raise PanelRefused("unreachable", 502) from None
    try:
        import base64

        data = json.loads(raw)["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]
        pcm = base64.b64decode(data, validate=True)
    except Exception:  # noqa: BLE001 - not the shape we expect
        raise PanelRefused("unreachable", 502) from None
    if not pcm:
        raise PanelRefused("unreachable", 502)
    if len(pcm) > SPEAK_MAX_AUDIO_BYTES:
        raise PanelRefused("too_big", 502)
    # D329: by Google's TTS guide a unary answer is already a WAV file (RIFF header, 24 kHz, mono, 16-bit): it goes on as it is.
    # Raw PCM (the streaming form, or an older model) is wrapped with the format settings.
    if pcm[:4] == b"RIFF" and pcm[8:12] == b"WAVE":
        return pcm
    return wav_wrap(pcm, rate, channels, width)


#: D287. A thinking model may spend more than `max_tokens` on thoughts before it answers: when the provider's usage cannot be read, the
#: Save's test request is counted at this many output tokens, which is more than any answer to it can be.
TEST_OUTPUT_BOUND = 2048


async def _ask_counted(url: str, key: str | None, body: dict[str, Any], transport: httpx.AsyncBaseTransport | None, meter: UsageMeter) -> str:
    """D287. Like :func:`_ask_first_chunk`, but the whole (short) stream is read, so the provider's `usage` reaches `meter`. A request that was
    answered and whose usage was not read is counted at its bound; one that never reached the provider (no connection) is not counted."""
    headers = {"content-type": "application/json", "accept": "text/event-stream"}
    if key:
        headers["authorization"] = f"Bearer {key}"
    sent = json.dumps(body, ensure_ascii=False).encode("utf-8")
    bound = (len(sent), TEST_OUTPUT_BOUND)
    timeout = httpx.Timeout(connect=REQUEST_TIMEOUT_S, read=FIRST_BYTE_S, write=REQUEST_TIMEOUT_S, pool=REQUEST_TIMEOUT_S)
    reached = False
    got: Any = None
    code = "unreachable"
    try:
        async with httpx.AsyncClient(timeout=timeout, transport=transport, trust_env=False, follow_redirects=False) as client:
            async with client.stream("POST", url, content=sent, headers=headers) as response:
                if response.status_code != 200:
                    raw = b""
                    async for piece in response.aiter_bytes():
                        raw += piece
                        if len(raw) >= 4096:
                            break
                    return _classify(response.status_code, raw.decode("utf-8", "replace"))  # refused: nothing was billed
                reached = True
                seen = False
                async for line in response.aiter_lines():
                    if not line.startswith("data:"):
                        continue
                    seen = True
                    text = line[5:].strip()
                    if text == "[DONE]":
                        break
                    try:
                        event = json.loads(text)
                    except ValueError:
                        continue
                    if isinstance(event, dict) and isinstance(event.get("usage"), dict):
                        got = event["usage"]
                code = "ok" if seen else "unreachable"
    except Exception as error:  # noqa: BLE001 - a timeout, a refused connection, anything: one word, never what the library wrote
        code = "unreachable"
        if isinstance(error, (httpx.ReadTimeout, httpx.ReadError, httpx.RemoteProtocolError)):
            reached = True  # the request was sent and no answer came back: the provider may have billed it
    if reached:
        prompt, output = (got or {}).get("prompt_tokens"), (got or {}).get("completion_tokens")
        if isinstance(prompt, int) and isinstance(output, int) and not isinstance(prompt, bool) and not isinstance(output, bool):
            total = got.get("total_tokens")
            if isinstance(total, int) and not isinstance(total, bool):
                output = max(output, total - prompt)
            from .engine_prices import cache_counts

            cached, write = cache_counts(got, url)
            known = isinstance(write, int) and not isinstance(write, bool)
            meter.add(prompt, output, cached, write if known else 0, split_known=known)
        else:
            meter.unknown(bound)
    return code


def _configured(provider_id: str, environ: Mapping[str, str] | None) -> tuple[Provider, str, str, str | None]:
    provider = _provider(provider_id)
    if provider.blocked is not None:
        raise PanelRefused(provider.blocked)
    document = _read_document(environ)
    table = document.get("engines") if isinstance(document.get("engines"), Mapping) else {}
    entry = table.get(provider.assist_id) if isinstance(table.get(provider.assist_id), Mapping) else {}
    base = entry.get("base_url") if isinstance(entry.get("base_url"), str) else provider.base_url
    model = entry.get("model") if isinstance(entry.get("model"), str) else ""
    if provider.address_to_fill and "<" in base:
        raise PanelRefused("address_first")
    # Judged again at the moment a key is about to be sent: whatever the file holds, a key goes only to the provider's own host.
    base = checked_address(provider, base, environ)
    key = None
    if provider.needs_key:
        from .compatible_engine import read_key

        if not _key_path_safe(provider, environ):
            raise PanelRefused("key_first")
        key = read_key(f"file:{key_file(provider, environ)}", os.environ if environ is None else environ)
        if key is None:
            raise PanelRefused("key_first")
    return provider, base, model, key


async def test_provider(
    provider_id: str,
    environ: Mapping[str, str] | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
    meter: UsageMeter | None = None,
) -> dict[str, Any]:
    """A tiny real request with the saved key, streamed and read to its first chunk or error (D276): one word from a closed list
    (ok, key_rejected, model_missing, rate_limited, busy, unreachable). Never a key, a body or the provider's own status.
    `meter` (D287): a PAID card's Save. The request costs money like any other, so it is read to its end, with the provider's own usage
    counted into `meter` (a request whose usage cannot be read is counted at the most it could cost), and the caller writes it down."""
    _provider_checked, base, model, key = _configured(provider_id, environ)
    if not model:
        raise PanelRefused("model_first")
    _refuse_guard_locked_entry(_provider_checked, environ)
    if _provider_checked.id == "google" and model in GEMINI_LIVE_MODELS:
        # D277: a Live model has no chat route: open a Live session and ask for "ok" through the transcript of the spoken answer.
        from . import gemini_live

        failure = await gemini_live.check(base, model, key or "", first_byte_seconds=FIRST_BYTE_S)
        return {"ok": failure is None, "code": "ok" if failure is None else _classify(failure.status, failure.message)}
    payload = {"model": model, "messages": [{"role": "user", "content": "Reply with the word ok."}], "max_tokens": 8, "stream": True}
    if meter is not None:
        payload["stream_options"] = {"include_usage": True}
        from .engine_prices import limit_field

        if limit_field(base) != "max_tokens":
            payload[limit_field(base)] = payload.pop("max_tokens")  # OpenAI's and xAI's current models take the documented replacement
        code = await _ask_counted(f"{base}/chat/completions", key, payload, transport, meter)
        return {"ok": code == "ok", "code": code}
    code = await _ask_first_chunk(f"{base}/chat/completions", key, payload, transport)
    return {"ok": code == "ok", "code": code}


#: D276. Google's list holds every model of the account (65 ids seen live), most of them not for a text chat with tools.
_GOOGLE_NOT_CHAT = (
    "live", "tts", "embedding", "image", "imagen", "veo", "audio", "transcribe", "translate", "lyria", "aqa", "robotics", "computer-use",
)


def _google_chat_model(name: str) -> bool:
    """A text-chat model the card may also select: not one of the kinds above, and (the free guard of `_checked_model`) a Flash or
    Flash-Lite id, since the card writes `billing: free`."""
    lowered = name.lower()
    if name in GEMINI_LIVE_MODELS:
        return True  # D277: the one Live id that was measured to take AUDIO with a transcription (gemini_live.py)
    return not any(word in lowered for word in _GOOGLE_NOT_CHAT) and _GEMINI_FREE_MODEL.fullmatch(name) is not None


async def list_models(
    provider_id: str,
    environ: Mapping[str, str] | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
) -> dict[str, Any]:
    """The model ids the provider lists (the OpenAI format's `GET /models`), at most 300. For OpenRouter only the free ones.

    D377: the Ollama card at its stock address (`host.docker.internal:11434`) that cannot be connected to at all is asked once more at
    the bridge (`host.docker.internal:11435`, scripts/ollama-bridge.py). The answer then carries `address`, the one of the two that
    answered, so the caller saves that one. No other card, address or kind of failure is retried."""
    provider, base, _model, key = _configured(provider_id, environ)
    refused: list[bool] = []
    code, body = await _ask("GET", f"{base}/models", key, None, transport, refused)
    if code != "ok" and refused and provider.id == "ollama" and base == provider.base_url.rstrip("/"):
        code, body = await _ask("GET", f"{OLLAMA_BRIDGE_ADDRESS}/models", key, None, transport)
        if code == "ok":
            base = OLLAMA_BRIDGE_ADDRESS
    if code != "ok":
        return {"ok": False, "code": code, "models": []}
    rows = body.get("data") if isinstance(body, dict) else None
    ids: list[str] = []
    for row in rows if isinstance(rows, list) else []:
        name = row.get("id") if isinstance(row, dict) else None
        if not isinstance(name, str):
            continue
        name = name.removeprefix("models/")
        if provider.id == "kilo" and not kilo_model_is_free(name):
            continue  # D273: only the free ones are offered
        if provider.id == "zai" and name not in ZAI_FREE_MODELS:
            continue
        if provider.id == "google" and not _google_chat_model(name):
            continue  # D276: Live, speech, image, audio, embedding and other models do not answer a chat turn
        if _MODEL.fullmatch(name) and (not provider.free_model_only or name == OPENROUTER_FREE_ROUTER or _FREE_SUFFIX.fullmatch(name)):
            ids.append(name)
    answer: dict[str, Any] = {"ok": True, "code": "ok", "models": sorted(set(ids))[:MAX_MODELS]}
    if provider.id == "ollama":
        answer["address"] = base  # only ever the stock address or the bridge's
    return answer


# ── The context size of a local model (D121) ─────────────────────────────────────────────────────


def _num_ctx(body: Any) -> int | None:
    """The `num_ctx` that Ollama's `POST /api/show` lists in a model's `parameters` text (a Modelfile's `PARAMETER num_ctx`), limited to
    the model's own `<architecture>.context_length` when that is listed too. None when the model does not set one: Ollama then serves
    its own default, which this cannot read, so the size stays unknown and the loader's default applies."""
    if not isinstance(body, Mapping):
        return None
    text = body.get("parameters")
    found = None
    for line in text.splitlines() if isinstance(text, str) else []:
        parts = line.split()
        if len(parts) == 2 and parts[0] == "num_ctx" and parts[1].isdigit():
            found = int(parts[1])
    if found is None:
        return None
    info = body.get("model_info")
    limits = [v for k, v in info.items() if isinstance(k, str) and k.endswith(".context_length") and isinstance(v, int) and not isinstance(v, bool)] if isinstance(info, Mapping) else []
    return min(found, *limits) if limits else found


async def local_context(
    provider_id: str,
    model: Any,
    base_url: Any = None,
    environ: Mapping[str, str] | None = None,
    transport: httpx.AsyncBaseTransport | None = None,
) -> int | None:
    """D121. The context size of an Ollama model, asked of the Ollama the card points at (`POST /api/show`, no key), or None when it
    cannot be read. It never raises and never reaches an address the card's own rules refuse: the address is judged again here."""
    try:
        provider = _provider(provider_id)
        if provider.id != "ollama" or not isinstance(model, str) or not _MODEL.fullmatch(model.strip()):
            return None
        document = _read_document(environ)
        table = document.get("engines") if isinstance(document.get("engines"), Mapping) else {}
        entry = table.get(provider.assist_id) if isinstance(table.get(provider.assist_id), Mapping) else {}
        address = base_url if isinstance(base_url, str) and base_url.strip() else entry.get("base_url", provider.base_url)
        root = re.sub(r"/v1/?$", "", checked_address(provider, address, environ))
        code, body = await _ask("POST", f"{root}/api/show", None, {"model": model.strip()}, transport)
        return _num_ctx(body) if code == "ok" else None
    except Exception:  # noqa: BLE001 - the size is a help, never a reason to refuse a card
        return None


# ── The free models that support tools (D116) ────────────────────────────────────────────────────

#: OpenRouter's public list of models. It needs no key and none is sent: this is a plain GET of a public page.
OPENROUTER_MODELS_URL = "https://openrouter.ai/api/v1/models"
#: How long a fetched list is reused. Free models change often, so a day would be too long; an hour keeps the page quick.
FREE_MODELS_TTL_S = 3600.0
_free_models_cache: dict[str, Any] = {"at": None, "models": [], "contexts": {}}


def free_model_contexts_from(body: Any) -> dict[str, int]:
    """D121. The `context_length` OpenRouter lists for each of the models `free_tool_models_from` keeps, by id. A row with no whole
    number there is left out (its size is then unknown, never guessed)."""
    rows = body.get("data") if isinstance(body, Mapping) else None
    kept = set(free_tool_models_from(body))
    found: dict[str, int] = {}
    for row in rows if isinstance(rows, list) else []:
        if not isinstance(row, Mapping) or row.get("id") not in kept:
            continue
        length = row.get("context_length")
        if isinstance(length, int) and not isinstance(length, bool) and length > 0:
            found[row["id"]] = length
    return found


def free_tool_models_from(body: Any) -> list[str]:
    """The ids in an OpenRouter models answer that cost nothing and can use tools: an id that ends in `:free` (the guard of
    D107, the same one that checks a model the person chooses) whose ``supported_parameters`` include ``tools``. At most 300,
    sorted. Anything of another shape is skipped, so a changed answer gives a shorter list and never an error."""
    rows = body.get("data") if isinstance(body, Mapping) else None
    found: set[str] = set()
    for row in rows if isinstance(rows, list) else []:
        if not isinstance(row, Mapping):
            continue
        name, parameters = row.get("id"), row.get("supported_parameters")
        if (
            isinstance(name, str)
            and _FREE_SUFFIX.fullmatch(name)
            and _MODEL.fullmatch(name)
            and isinstance(parameters, list)
            and "tools" in parameters
        ):
            found.add(name)
    return sorted(found)[:MAX_MODELS]


async def _fetch_models(transport: httpx.AsyncBaseTransport | None) -> Any:
    code, body = await _ask("GET", OPENROUTER_MODELS_URL, None, None, transport)
    return body if code == "ok" else None


async def free_tool_models(
    provider_id: str,
    fetch: Callable[[], Awaitable[Any]] | None = None,
    now: Callable[[], float] = time.monotonic,
    transport: httpx.AsyncBaseTransport | None = None,
) -> dict[str, Any]:
    """The models the OpenRouter card offers besides the router: ``{"models": [...], "source": "live" | "cached" | "stale" |
    "fallback"}``. The router `openrouter/free` is always first and always there. The list is fetched from OpenRouter's public
    page and reused for an hour; when the fetch fails, the last list that was fetched is kept (``stale``), and with none the
    answer is the router alone (``fallback``). Only the card of a provider with the free-model guard has one. ``fetch`` and
    ``now`` are for tests: a test never reaches the network."""
    provider = _provider(provider_id)
    if not provider.free_model_only:
        raise PanelRefused("unknown_provider", 404)
    cache = _free_models_cache
    moment = now()
    if cache["at"] is not None and moment - cache["at"] < FREE_MODELS_TTL_S:
        return {"models": [OPENROUTER_FREE_ROUTER, *cache["models"]], "source": "cached"}
    try:
        body = await (fetch() if fetch is not None else _fetch_models(transport))
    except Exception:  # noqa: BLE001 - any failure is the same: keep what we had
        body = None
    models = free_tool_models_from(body) if body is not None else []
    if models:
        cache["at"], cache["models"], cache["contexts"] = moment, models, free_model_contexts_from(body)
        return {"models": [OPENROUTER_FREE_ROUTER, *models], "source": "live"}
    if cache["models"]:
        return {"models": [OPENROUTER_FREE_ROUTER, *cache["models"]], "source": "stale"}
    return {"models": [OPENROUTER_FREE_ROUTER], "source": "fallback"}


def forget_free_models() -> None:
    """Empty the cache (tests, and a restart of nothing: the cache lives only in this process)."""
    _free_models_cache.update(at=None, models=[], contexts={})


__all__ = [
    "free_tool_models",
    "free_tool_models_from",
    "free_model_contexts_from",
    "local_context",
    "forget_free_models",
    "PROVIDERS",
    "PanelRefused",
    "apply_change",
    "list_models",
    "panel_state",
    "remove_key",
    "save_key",
    "test_provider",
]
