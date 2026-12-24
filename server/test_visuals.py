import random
import uuid
from typing import get_args

import pytest

from . import app
from .design import Request, Style, local


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setattr(app, "DB", tmp_path / "visuals.sqlite")
    monkeypatch.setenv("PROVIDERS", "local")


def game(prompt, **args):
    return app.generate(Request(requestId=uuid.uuid4().hex, prompt=prompt, **args))


@pytest.mark.parametrize("dimension", ["2D", "3D"])
@pytest.mark.parametrize("style", get_args(Style))
def test_visuals(style, dimension):
    g = game(
        "Silhouette fighting game at a temple",
        dimension=dimension,
        style=style,
        environment="reef",
    )
    assert g["dimension"] == dimension and g["style"] == style
    assert g["pitch"]["mode"] == "duel"
    assert all(c["world"] == "reef" for c in g["pitch"]["chapters"])


@pytest.mark.parametrize(
    "prompt,mode",
    [
        ("fighting game", "duel"),
        ("shooter", "pulse"),
        ("platformer", "leap"),
        ("race", "race"),
        ("maze", "vault"),
    ],
)
def test_gameplay_independent_of_dimension(prompt, mode):
    for d in ["2D", "3D"]:
        g = game(prompt, dimension=d)
        assert g["dimension"] == d and g["pitch"]["mode"] == mode


def test_visual_version():
    a = game("pixel art duel", style="Pixel art", environment="grove")
    b = game(
        "",
        parent=a["id"],
        action="restyle",
        dimension="3D",
        style="Low poly",
        environment="neon",
    )
    assert b["layouts"] == a["layouts"]
    assert (
        b["pitch"]["mode"] == "duel"
        and b["dimension"] == "3D"
        and b["style"] == "Low poly"
    )
    assert b["pitch"]["chapters"][0]["world"] == "neon"
    assert a["pitch"]["chapters"][0]["world"] == "grove"
    c = game("", parent=b["id"], action="extend")
    assert c["style"] == "Low poly" and c["dimension"] == "3D"
    assert all(row["world"] == "neon" for row in c["pitch"]["chapters"])


def test_visual_rules_override_provider(monkeypatch):
    monkeypatch.setenv("PROVIDERS", "groq")

    def fake(provider, payload):
        return local(
            Request(prompt="temple duel", requestId="fakedata"),
            None,
            random.Random(10),
            0,
        )

    monkeypatch.setattr(app, "ask", fake)
    g = game(
        "a duel in a forest. Level 2 underwater. Level 3 in the desert.",
        dimension="3D",
        style="Fantasy",
    )
    assert g["provider"] == "groq"
    assert [row["world"] for row in g["pitch"]["chapters"]] == [
        "grove",
        "reef",
        "dunes",
    ]
    g = game("a duel", dimension="3D", style="Cartoon", environment="sky")
    assert all(row["world"] == "sky" for row in g["pitch"]["chapters"])


def test_custom():
    g = game("a monochrome pixel art race", style="Custom")
    assert (g["artBase"], g["palette"]) == ("Pixel art", "mono")
