import hashlib
import json
import os
import subprocess
import secrets
import sqlite3
import uuid
from contextlib import closing
from pathlib import Path

import httpx
from dotenv import dotenv_values
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from .design import Blueprint, DIRECTOR, Request, validate
from .visuals import presentation

HERE = Path(__file__).parent


def config(key, default=""):
    # Re-read local settings so a key can be added after launching the preview.
    if key in os.environ:
        return os.environ[key]
    return dotenv_values(HERE / ".env").get(key) or default


DB = Path("/tmp/games.sqlite") if os.environ.get("VERCEL") else HERE / "games.sqlite"
app = FastAPI(title="Atlantees", version="1")
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+):\d+|https://[a-z0-9-]+\.vercel\.app", 
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)


def providers():
    p = config("PROVIDERS", "auto").strip().lower()
    return (
        (["groq"] if config("GROQ_API_KEY").strip() else [])
        if p == "auto"
        else [
            k.strip() for k in p.split(",") if k.strip() in ("groq", "gemini", "ollama")
        ]
    )


@app.get("/health")
def health():
    return {"provider": next(iter(providers()), "unconfigured")}



def ask(provider,payload):
    schema=Blueprint.model_json_schema()
    messages = [
        {"role": "system", "content": DIRECTOR},
        {"role": "user", "content": json.dumps(payload, ensure_ascii=False)},
    ]
    if provider == "groq":
        result = httpx.post(
            "https://api.groq.com/openai/v1/chat/completions",
            timeout=65,
            headers={"Authorization": "Bearer " + config("GROQ_API_KEY").strip()},
            json={
                "model": config("GROQ_MODEL", "openai/gpt-oss-20b"),
                "messages": messages,
                "temperature": 0.62,
                "max_completion_tokens": 7600,
                "reasoning_effort": "medium",
                "response_format": {
                    "type": "json_schema",
                    "json_schema": {"name": "game", "strict": True, "schema": schema},
                },
            },
        )
        raw = result.raise_for_status().json()["choices"][0]["message"]["content"]
    elif provider == "ollama":
        result = httpx.post(
            config("OLLAMA_URL", "http://localhost:11434").rstrip("/") + "/api/chat",
            timeout=75,
            json={
                "model": config("OLLAMA_MODEL", "qwen3:8b"),
                "messages": messages,
                "stream": False,
                "format": schema,
                "think": False,
            },
        )
        raw = result.raise_for_status().json()["message"]["content"]
    else:
        model = config("GEMINI_MODEL", "gemini-2.5-flash")
        result = httpx.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
            headers={"x-goog-api-key": config("GEMINI_API_KEY")},
            timeout=38,
            json={
                "contents": [
                    {"parts": [{"text": DIRECTOR + "\n" + messages[1]["content"]}]}
                ],
                "generationConfig": {
                    "responseMimeType": "application/json",
                    "responseJsonSchema": schema,
                },
            },
        )
        raw = result.raise_for_status().json()["candidates"][0]["content"]["parts"][0][
            "text"
        ]

    return Blueprint.model_validate_json(raw)


def generate_plan(req,previous,recent,seed):
    count=1 if req.action=="extend" else req.count
    start=req.count-count+1
    payload={
        "request":req.prompt, "action":req.action, "count":count,"firstLevel":start,
        "totalLevels":req.count,"dimension":req.dimension,"style":req.style,"environment":req.environment,
        "seed":seed, "avoidTitles":[g["pitch"]["title"] for g in recent[:8]] if not previous else []
    }
    if previous:
        payload["previous"]={"pitch":previous["pitch"], "prompt": previous.get("prompt",""),
            "rules":previous.get("programs",[{}])[-1], "controls":previous["controls"]}
    names=providers()
    if not names:
        raise HTTPException(503,"Game generation needs an AI designer. Configure GROQ_API_KEY in server/.env or connect a local Ollama model. Your saved games still work.")
    reason="No designer responded."
    for provider in names:
        for attempt in range(2):
            try:
                plan=ask(provider,payload)
                if plan.limitation:
                    raise HTTPException(422,plan.limitation[:320])
                validate(plan,count,start,seed)
                if not previous and any(
                    any(p["source"]==plan.source for p in game.get("programs",[]))
                    for game in recent
                ):
                    raise ValueError("Repeated rule program. Vary the layout and interactions while keeping the requested mechanics.")
                return plan,provider
            except httpx.HTTPStatusError as exc:
                status=exc.response.status_code
                reason=f"{provider} returned HTTP {status}."
                if status==429:
                    try:
                        snippet=str(exc.response.json().get("error",{}).get("message","")).replace("\n"," ").strip()[:140]
                    except Exception:
                        snippet=exc.response.text.replace("\n"," ").strip()[:140]
                    reason+=" The provider is rate limited."+(f" {snippet}" if snippet else "")+" Please retry later."
                if status in (401,403):
                    reason+=" Check your API key and model access."
                if status not in (400,422):
                    break
                payload["repair"]="Return a shorter complete JSON object conforming to the schema."
            except (httpx.HTTPError,KeyError,TypeError,IndexError):
                reason=f"{provider} could not deliver a complete game."
                break
            except (OSError,subprocess.TimeoutExpired):
                reason="The game validator did not finish. Check Node.js and the project dependencies."
                break
            except ValueError as exc:
                message=str(exc).splitlines()[0][:180]
                payload["repair"]="The previous attempt failed playtesting. Fix this and return the entire corrected design. "+message
                if "plan" in locals() and len(plan.source)<13000:
                    payload["failedRules"]=plan.source
                reason="Generated rules failed validation. "+message
    raise HTTPException(502,reason+" Nothing was substituted or saved.")


def create(req,previous,recent,seed):
    plan,provider=generate_plan(req,previous,recent,seed)
    adding=req.action=="extend"
    chapters=[c.model_dump(exclude={"test"}) for c in plan.chapters]
    if req.environment:
        for c in chapters:
            c["world"]=req.environment
    base,palette=presentation(req,plan,previous)
    pitch=dict(mode="generated",title=plan.title,gameplay=plan.gameplay,premise=plan.premise,ending=plan.ending,art=plan.art,chapters=chapters)
    programs=[]
    layouts=[]
    if adding:
        pitch={**previous["pitch"],"ending":plan.ending,"chapters":previous["pitch"]["chapters"]+chapters}
        programs=list(previous["programs"])
        layouts=list(previous["layouts"])
    layouts.extend(dict(program=len(programs),seed=seed,goal=c["objective"]) for c in chapters)
    programs.append(dict(source=plan.source,directions=plan.directions,buttons=plan.buttons,carry=plan.carry,controls=plan.controls))
    return dict(pitch=pitch,layouts=layouts,programs=programs,provider=provider,warning="",
        prompt=previous.get("prompt","") if adding else req.prompt,
        goal=chapters[0]["objective"],controls=plan.controls,loss="",surprise=adding,artBase=base,palette=palette)


def restyle(req,previous):
    from types import SimpleNamespace
    game={**previous}
    game["artBase"],game["palette"]=presentation(req,SimpleNamespace(art=previous["pitch"]["art"]),previous)
    if req.environment:
        for c in game["pitch"]["chapters"]:
            c["world"]=req.environment
    return game


@app.post("/generate")
def generate(req:Request):
    if req.action in ("create","edit") and not req.prompt:
        raise HTTPException(422,"Describe the game or change first.")
    with closing(sqlite3.connect(DB,timeout=10)) as db:
        db.execute("CREATE TABLE IF NOT EXISTS designs (token TEXT PRIMARY KEY,id TEXT UNIQUE, body TEXT)")
        cached=db.execute("SELECT body FROM designs WHERE token=?",(req.requestId,)).fetchone()
        if cached:
            return json.loads(cached[0])
        previous=None
        if req.action in ("edit","extend","restyle"):
            row=db.execute("SELECT body FROM designs WHERE id=?",(req.parent,)).fetchone()
            if not row:
                raise HTTPException(404,"Reconnect to the server that created this game to edit it.")
            previous=json.loads(row[0])
            if req.action=="extend" and not previous.get("programs"):
                raise HTTPException(422,"Use Edit game to generate rules for this older save before adding levels.")
            if req.action!="restyle":
                req.dimension=previous["dimension"]
                req.style=previous["style"]
                req.environment=previous.get("environment")
            req.count=len(previous["layouts"])+int(req.action=="extend")
            if req.count>12:
                raise HTTPException(422,"This game already has 12 chapters.")
        if req.action=="surprise":
            req.prompt=""
        seed=secrets.randbits(32)
        if req.action=="restyle":
            game=restyle(req,previous)
        else:
            recent=[json.loads(row[0]) for row in db.execute("SELECT body FROM designs ORDER BY rowid DESC LIMIT 32")]
            game=create(req,previous,recent,seed)
        game.update(id=str(uuid.uuid4()),version=previous["version"]+1 if previous else 1,
            seed=previous["seed"] if req.action=="restyle" else seed,
            dimension=req.dimension,style=req.style,environment=req.environment,parent=req.parent)
        with db:
            db.execute("INSERT OR IGNORE INTO designs VALUES (?,?,?)",(req.requestId,game["id"],json.dumps(game)))
        return json.loads(db.execute("SELECT body FROM designs WHERE token=?",(req.requestId,)).fetchone()[0])
