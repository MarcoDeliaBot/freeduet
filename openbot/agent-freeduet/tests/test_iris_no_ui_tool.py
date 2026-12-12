"""D203: Iris coordinates and never builds, so the browser's interface-drawing tools are never offered to her.

On 28 November 2026 Iris drew a game in the chat herself with generateSandboxedUi (the tool answers "UI generated") instead of
handing it to Kai. A sentence in her prompt already said not to; the tool was still in her list. The list is what these tests read.
"""

from __future__ import annotations

import pytest

from freeduet import agui
from freeduet.app import app
from gateway_support import chain
from helpers import post_run, run_body, standing, tool
from test_local_light_turn import LIMIT, LOCAL

UI_TOOLS = ("generateSandboxedUi", "render_a2ui")
OTHER = ("message_bot", "ask_person", "make_page")
ASK = [{"id": "u1", "role": "user", "content": "Rifai Bubble Bobble con musica e grafica esportabile"}]


def offered(bot_id: str, names=(*UI_TOOLS, *OTHER)) -> list[str]:
    body = run_body([standing(bot_id), *ASK], bot_id=bot_id, tools=[tool(name) for name in names])
    return [item["name"] for item in agui.parse_run_input(body).tools]


def test_irises_run_input_has_no_interface_drawing_tool_and_keeps_the_others():
    assert offered("freeduet") == list(OTHER)


def test_only_the_three_builders_are_offered_the_drawing_tools():
    import yaml
    from test_local_light_turn import AGENTS

    ids = [row["id"] for row in yaml.safe_load(AGENTS.read_text(encoding="utf-8"))["agents"]]
    holders = sorted(i for i in ids if set(UI_TOOLS) <= set(offered(i)))
    assert holders == ["designer", "gamedev", "webdev"] == sorted(agui.UI_TOOL_HOLDERS)
    assert all(offered(i) == list(OTHER) for i in ids if i not in holders)


def test_the_name_is_matched_exactly_and_for_irises_id_only():
    assert offered("freeduet", ("generateSandboxedUi2", "myrender_a2ui", "message_bot")) == ["generateSandboxedUi2", "myrender_a2ui", "message_bot"]
    assert offered("freeduet-copy", UI_TOOLS) == list(UI_TOOLS)


@pytest.mark.parametrize("light", [False, None])
def test_the_tool_list_a_model_gets_on_irises_turn_has_none_of_them(client, fake_cli, tmp_path, monkeypatch, light):
    """The real turn, full and light: what reaches the engine."""
    # D338: pinned, because a light engine is no fallback for a turn that offers tools beyond a plain conversation's.
    team = chain(tmp_path, monkeypatch, {**LOCAL, "light": light}, key=None, switching={"freeduet": {"pin": "gw"}})
    fake_cli.plan([LIMIT])
    team.gw.plan([{"text": "Done."}])
    app.state.engine_router = team.router
    post_run(client, run_body([standing(), *ASK], tools=[tool(name) for name in (*UI_TOOLS, *OTHER)]))
    names = {item["name"] for item in team.gw.run(0)["tools"]}
    assert "message_bot" in names or light is None  # a light turn keeps only a plain conversation's tools
    assert not names & set(UI_TOOLS)
