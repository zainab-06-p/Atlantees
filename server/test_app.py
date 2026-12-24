import random
import uuid

import httpx
import pytest
from pydantic import ValidationError

from . import app as service
from .design import Pitch, Request, build, local, reachable


@pytest.fixture(autouse=True)
def isolated(tmp_path, monkeypatch):
    monkeypatch.setattr(service, "DB", tmp_path / "test.sqlite")
    monkeypatch.setenv("PROVIDERS", "local")


def make(prompt="an underwater treasure maze", **params):
    return service.generate(
        Request(prompt=prompt, requestId=uuid.uuid4().hex, **params)
    )


def test_cache():
    r = Request(prompt="forest platformer", requestId=uuid.uuid4().hex)
    assert service.generate(r) == service.generate(r)
    assert make()["id"] != make()["id"]


def test_modes():
    assert [
        make(s)["pitch"]["mode"]
        for s in [
            "neon jumping platformer",
            "an underwater puzzle",
            "fight waves in a battle",
        ]
    ] == ["leap", "vault", "pulse"]
    assert make(dimension="3D")["pitch"]["mode"] == "vault"


def test_novelty():
    games = [make(action="surprise") for _ in range(15)]
    assert len({service.fingerprint(g["layouts"][0]) for g in games}) == 15
    assert (
        len({tuple(service.signature(Pitch.model_validate(g["pitch"]))) for g in games})
        > 8
    )


def test_reachability():
    chapter = local(
        Request(prompt="hard", requestId="testcase"), None, random.Random(3), 0
    ).chapters[0]
    for seed in range(160):
        for mode in ["vault", "leap", "pulse", "race"]:
            l = build(mode, chapter, seed % 12, seed)
            assert l == build(mode, chapter, seed % 12, seed)
            if mode == "vault":
                assert set(l["gems"] + [80]) <= reachable(set(l["cells"]), 9)
            if mode == "race":
                last = 0
                for row in l["gates"]:
                    assert abs(last - row[1]) <= 1 and row[1] not in row[2:]
                    last = row[1]


def test_versions():
    a = make()
    b = make(
        "Make level 2 harder and add a secret passage in a rainy night",
        action="edit",
        parent=a["id"],
    )
    assert b["pitch"]["chapters"][1]["difficulty"] == "hard"
    assert b["pitch"]["chapters"][1]["secret"]
    assert b["pitch"]["chapters"][1]["weather"] == "storm"
    assert a["layouts"][0] == b["layouts"][0]
    c = make("", action="extend", parent=b["id"])
    assert c["version"] == 3 and c["surprise"]
    assert c["layouts"][:-1] == b["layouts"]


def test_groq(monkeypatch):
    monkeypatch.setenv("PROVIDERS", "groq")
    monkeypatch.setenv("GROQ_API_KEY", "fake")

    def post(url, **kwargs):
        schema = kwargs["json"]["response_format"]["json_schema"]
        assert schema["strict"] and not schema["schema"]["additionalProperties"]
        p = local(
            Request(prompt="platformer", requestId="sample00"),
            None,
            random.Random(3),
            0,
        )
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={"choices": [{"message": {"content": p.model_dump_json()}}]},
        )

    monkeypatch.setattr(httpx, "post", post)
    assert make("platformer")["provider"] == "groq"
    assert (
        make("platformer")["provider"] == "local"
    )  # identical creative pitch is rejected


def test_quota(monkeypatch):
    monkeypatch.setenv("PROVIDERS", "groq")
    monkeypatch.setenv("GROQ_API_KEY", "fake")
    monkeypatch.setattr(
        httpx,
        "post",
        lambda url, **kwargs: httpx.Response(429, request=httpx.Request("POST", url)),
    )
    assert "429" in make()["warning"]


def test_limits():
    with pytest.raises(ValidationError):
        make(count=9)
    with pytest.raises(ValidationError):
        make("x" * 1401)
    with pytest.raises(ValidationError):
        make(script="alert(1)")


def test_rules_change_objectives():
    sprint = make("fox platform sprint with no collecting")
    collect = make("fox platform collect every stone in order")
    assert sprint["layouts"][0]["goal"] == 0
    assert collect["layouts"][0]["goal"] > 0
    race = make("a precision slalom race", dimension="3D")
    assert race["layouts"][0]["goal"] > len(race["layouts"][0]["gates"]) / 2
    vault = make("a treasure puzzle in any order")
    assert vault["pitch"]["chapters"][0]["variation"]


def test_invalid_mode_and_retry(monkeypatch):
    calls = []

    def provider(name, payload):
        calls.append(name)
        prompt = Request(prompt="forest platformer", requestId="mockcase")
        return local(prompt, None, random.Random(5), 0)

    monkeypatch.setattr(service, "ask", provider)
    monkeypatch.setenv("PROVIDERS", "groq")
    game = make("neon city race", dimension="3D")
    assert calls == ["groq", "groq"]
    assert game["provider"] == "local"
    assert game["pitch"]["mode"] == "race"
