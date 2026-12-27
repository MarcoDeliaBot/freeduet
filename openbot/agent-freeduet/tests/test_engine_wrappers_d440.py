"""D440. A wrapper around an engine answers what the engine answers. The segment asks the wrapper whether the engine is masked,
so one that answers for itself sends a secret on as it is."""

import asyncio

import pytest

from freeduet import agui, masking
from freeduet.engine_adapter import EngineAdapter
from freeduet.engine_router import _Attempt
from freeduet.engine_state import EngineState, RecordedEngine
from freeduet.members import resolve_member
from freeduet.segment import SegmentNotes
from gateway_support import chain, rig
from helpers import run_body, standing
from test_compatible_engine import play

WRAPPERS = (_Attempt, RecordedEngine)
API_KEY = "sk" + "-ant-api03-" + "Ab3dE6gH9jK2mN5pQ8sT1vW4"
MESSAGES = [standing(), {"id": "u1", "role": "user", "content": f"key\u200b{API_KEY}"}]


def subclasses(cls):
    for child in cls.__subclasses__():
        yield child
        yield from subclasses(child)


def test_every_wrapper_in_the_service_is_on_the_list():
    """An adapter that holds another adapter (`self._engine` given to `__init__` as an EngineAdapter) is a wrapper."""
    found = {
        cls for cls in subclasses(EngineAdapter)
        if cls.__module__.startswith("freeduet.") and cls.__init__.__annotations__.get("engine") in (EngineAdapter, "EngineAdapter")
    }
    assert found == set(WRAPPERS)


@pytest.mark.parametrize("wrapper", WRAPPERS)
def test_a_wrapper_overrides_every_method_of_the_adapter(wrapper):
    public = {name for name, value in vars(EngineAdapter).items() if callable(value) and not name.startswith("_")}
    assert sorted(public - set(vars(wrapper))) == []


def test_an_engine_that_does_not_say_whether_it_is_masked_cannot_be_built():
    class Forgets(EngineAdapter):
        def __init__(self, engine):
            self._engine = engine

        def child_env(self, source=None):
            return {}

        async def probe(self):
            raise NotImplementedError

        async def run_turn(self, ctx, sink, gate):
            raise NotImplementedError

    with pytest.raises(TypeError, match="masked"):
        Forgets(None)


@pytest.fixture
def masked_gateways(monkeypatch):
    monkeypatch.setattr(masking, "should_mask", lambda engine: True)


def test_through_the_router_a_masked_gateway_gets_placeholders(fake_cli, tmp_path, monkeypatch, masked_gateways):
    built = chain(tmp_path, monkeypatch, chains={"default": ["gw"]})
    built.gw.plan([{"text": "Done."}])

    async def go():
        run = agui.parse_run_input(run_body(MESSAGES))
        member = resolve_member(run.bot_id, run.messages)
        return [event async for event in built.router.run(run, member, SegmentNotes())]

    asyncio.run(go())
    assert built.gw.runs() == 1
    assert API_KEY not in built.gw.run(0)["prompt"] and "[[FD_KEY_" in built.gw.run(0)["prompt"]


def test_recorded_a_masked_gateway_gets_placeholders(fake_cli, tmp_path, monkeypatch, masked_gateways):
    gw = rig(tmp_path, monkeypatch)
    gw.plan([{"text": "Done."}])
    state = EngineState(None)
    play(state.recorded(gw.engine), MESSAGES)
    assert API_KEY not in gw.run(0)["prompt"] and "[[FD_KEY_" in gw.run(0)["prompt"]
