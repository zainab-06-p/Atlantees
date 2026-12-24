import random
import uuid

import httpx
import pytest

from . import app as service
from .design import Request, local


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setattr(service, "DB", tmp_path / "test.sqlite")
    monkeypatch.setenv("PROVIDERS", "local")


def game(prompt, **kwargs):
    return service.generate(
        Request(prompt=prompt, requestId=uuid.uuid4().hex, **kwargs)
    )


@pytest.mark.parametrize(
    "prompt",
    [
        "make something like Shadow Fight 2 with an epic campaign",
        "ShadowFight with realistic combos",
        "one-on-one fighting game with a dojo",
        "2D martial arts with punches and kicks",
        "a side-view fighter in the rain",
        "a sword duel with a final boss",
    ],
)
def test_reference_and_playable_rules(prompt):
    g = game(prompt)
    assert g["pitch"]["mode"] == "duel"
    assert len({c["enemy"] for c in g["pitch"]["chapters"]}) == 3
    for level in g["layouts"]:
        assert level["goal"] >= 80 and level["hp"] > 0
        assert set(level["pattern"]) <= {"guard", "punch", "kick"}
        assert "gates" not in level and "waves" not in level


def test_3d_duel_keeps_selection():
    g = game("shadow fight style duels with swords", dimension="3D")
    assert g["dimension"] == "3D" and g["pitch"]["mode"] == "duel"
    assert all(l["blade"] for l in g["layouts"])


def test_convert_save_and_extend():
    g = game("find treasure in a maze")
    b = game(
        "Turn it into a side view fighting game with a katana",
        action="edit",
        parent=g["id"],
    )
    assert b["pitch"]["mode"] == "duel" and g["pitch"]["mode"] == "vault"
    assert all(l["blade"] for l in b["layouts"])
    e = game("", action="extend", parent=b["id"])
    assert (
        e["pitch"]["mode"] == "duel"
        and e["layouts"][:-1] == b["layouts"]
        and e["layouts"][-1]["blade"]
    )
    f = game("Make it unarmed", action="edit", parent=e["id"])
    assert all(not l["blade"] for l in f["layouts"])


def test_groq_genre_lock(monkeypatch):
    calls = []
    monkeypatch.setenv("PROVIDERS", "groq")
    monkeypatch.setenv("GROQ_API_KEY", "mock")

    def post(url, **kw):
        schema = kw["json"]["response_format"]["json_schema"]["schema"]
        assert schema["properties"]["mode"]["enum"] == ["duel"]
        calls.append(1)
        pitch = local(
            Request(prompt="treasure hunt", requestId="other123"),
            None,
            random.Random(7),
            0,
        )
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"choices": [{"message": {"content": pitch.model_dump_json()}}]},
        )

    monkeypatch.setattr(httpx, "post", post)
    g = game("Shadow fight type fighting with a sword in a rainy forest")
    assert len(calls) == 2
    assert g["pitch"]["mode"] == "duel" and g["provider"] == "local"
    assert g["pitch"]["chapters"][0]["world"] == "grove"
    assert g["pitch"]["chapters"][0]["weather"] == "rain"
    assert g["layouts"][0]["blade"]
