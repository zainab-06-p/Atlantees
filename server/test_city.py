import random
import uuid

import pytest
from fastapi import HTTPException

from . import app
from .design import Request, local

PROMPT = "create a game wherein a user has a lot of freedon to create its own city and has levels, where in doing so and so taks will rank it to aposition and more land will be given to exapnad its city and build more enetrprises"


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setattr(app, "DB", tmp_path / "city.sqlite")
    monkeypatch.setenv("PROVIDERS", "local")


def generate(prompt, **options):
    return app.generate(Request(prompt=prompt, requestId=uuid.uuid4().hex, **options))


@pytest.mark.parametrize(
    "prompt",
    [
        PROMPT,
        "Build your own city with tasks and levels",
        "city-builder",
        "manage a small town",
        "I want to be a mayor and unlock land",
        "create a city and collect tax",
        "Build houses, parks and shops",
        "grow a village into a metropolis",
    ],
)
def test_city_intent(prompt):
    game = generate(prompt, dimension="3D", style="Low poly", environment="grove")
    assert game["pitch"]["mode"] == "city" and game["dimension"] == "3D"
    assert all(c["world"] == "grove" for c in game["pitch"]["chapters"])
    assert all("cells" not in l and "gates" not in l for l in game["layouts"])
    assert game["layouts"][0]["targets"] == {"residents": 8, "business": 1, "parks": 1}
    assert game["layouts"][1]["plots"] == 16
    assert game["layouts"][2]["rank"] == "Mayor"


@pytest.mark.parametrize(
    "prompt,mode",
    [
        ("Race in a city", "race"),
        ("Create a racing game in a city", "race"),
        ("Run across a city in this platformer", "leap"),
        ("create a game in a city where you solve a maze", "vault"),
        ("fight waves of enemies in a neon city", "pulse"),
        ("a duel in the city", "duel"),
        ("Make a platformer set in a city", "leap"),
    ],
)
def test_setting_is_not_gameplay(prompt, mode):
    assert generate(prompt)["pitch"]["mode"] == mode


@pytest.mark.parametrize(
    "prompt",
    ["I want to play chess", "a football manager", "a city", "a flight simulator"],
)
def test_do_not_pick_at_random(prompt, monkeypatch):
    monkeypatch.setenv("PROVIDERS", "groq")
    monkeypatch.setattr(
        app, "ask", lambda *args: pytest.fail("should clarify before generating")
    )
    with pytest.raises(HTTPException) as error:
        generate(prompt)
    assert error.value.status_code == 422


def test_groq_mismatch(monkeypatch):
    monkeypatch.setenv("PROVIDERS", "groq")

    def wrong(name, payload):
        assert payload["requiredMode"] == "city"
        assert payload["cityCharters"][0]["plots"] == 9
        return local(
            Request(prompt="treasure maze", requestId="failcase"),
            None,
            random.Random(3),
            1,
        )

    monkeypatch.setattr(app, "ask", wrong)
    game = generate(PROMPT)
    assert game["provider"] == "local" and game["pitch"]["mode"] == "city"
    assert "genre" in game["warning"]


def test_explicit_gameplay():
    assert (
        generate("Create an industrial empire", gameplay="city")["pitch"]["mode"]
        == "city"
    )
    assert generate("a shooting game", gameplay="city")["pitch"]["mode"] == "city"
    assert generate("", action="surprise", gameplay="city")["pitch"]["mode"] == "city"


def test_convert_and_extend():
    a = generate("a treasure puzzle in a city", count=8)
    b = generate(PROMPT, parent=a["id"], action="edit")
    assert b["pitch"]["mode"] == "city" and a["pitch"]["mode"] == "vault"
    c = generate("", parent=b["id"], action="restyle", dimension="3D")
    assert b["layouts"] == c["layouts"]
    for _ in range(4):
        d = generate("", action="extend", parent=c["id"])
        assert d["layouts"][:-1] == c["layouts"]
        c = d
    for i, l in enumerate(c["layouts"]):
        t = l["targets"]
        assert 1 + t["residents"] // 4 + t["business"] + t["parks"] <= l["plots"]
        assert l["plots"] + l["expansion"] == (i + 4) ** 2
