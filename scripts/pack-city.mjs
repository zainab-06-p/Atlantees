// Package a playable local example using the same exported player as Expo.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
const py =
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python";
const game = JSON.parse(
  execFileSync(
    py,
    [
      "-c",
      `
import json,tempfile,uuid
from pathlib import Path
from server import app
with tempfile.TemporaryDirectory() as temp:
 app.DB=Path(temp)/"example.sqlite"
 r=app.Request(requestId=uuid.uuid4().hex,prompt="create a game wherein a user has a lot of freedon to create its own city and has levels, where in doing so and so taks will rank it to aposition and more land will be given to exapnad its city and build more enetrprises",dimension="3D",style="Low poly")
 print(json.dumps(app.generate(r)))
`,
    ],
    { encoding: "utf8", env: { ...process.env, PROVIDERS: "local" } },
  ),
);
if (game.pitch.mode !== "city")
  throw Error("City example matched another mode");

function launch(example) {
  const key = "atlantees.city." + example.id;
  let data = { dimension: "3D" };
  try {
    data = JSON.parse(localStorage.getItem(key)) || data;
  } catch {}
  const persist = () => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
      return true;
    } catch {
      return false;
    }
  };
  const el = (id) => document.getElementById(id);
  document.title = example.pitch.title + " · Atlantees";
  function overlay(title, text, canResume) {
    el("veil").hidden = false;
    el("veil").style.zIndex = "10";
    el("headline").textContent = title;
    el("note").textContent = text;
    el("hint").textContent = persist()
      ? "Progress saved in this browser."
      : "Browser storage unavailable. Enable storage to continue.";
    el("resume").hidden = !canResume;
    el("resume").textContent = "Continue building";
    el("resume").onclick = () => location.reload();
    const next = data.dimension === "3D" ? "2D" : "3D";
    el("exit").textContent = "Switch to " + next;
    el("exit").onclick = () => {
      data.dimension = next;
      persist();
      location.reload();
    };
  }
  window.addEventListener("message", (e) => {
    if (e.source !== window || typeof e.data !== "string") return;
    let msg;
    try {
      msg = JSON.parse(e.data);
    } catch {
      return;
    }
    if (msg.type === "ready") {
      const index = Math.min(data.city?.rank || 0, example.layouts.length - 1);
      window.postMessage(
        JSON.stringify({ type: "start", game: { ...example, ...data }, index }),
        "*",
      );
    }
    if (msg.city) {
      data.city = msg.city;
      persist();
    }
    if (msg.type === "result") {
      const l = example.layouts[data.city.rank - 1];
      overlay(
        "Promoted to " + l.rank,
        l.expansion +
          " new plots and $" +
          l.grant +
          " awarded. " +
          (example.pitch.chapters[data.city.rank]?.beat ||
            example.pitch.ending),
        true,
      );
    }
    if (msg.type === "exit")
      overlay(
        example.pitch.title,
        "Day " + data.city.day + " · $" + data.city.cash + " in the treasury",
        true,
      );
    if (msg.type === "error") overlay("Player unavailable", msg.message, false);
  });
}
const html = readFileSync("public/runtime.html", "utf8").replace(
  "</head>",
  () =>
    "<script>(" +
    launch.toString() +
    ")(" +
    JSON.stringify(game).replaceAll("<", "\\u003c") +
    ")</script></head>",
);
mkdirSync("artifacts", { recursive: true });
writeFileSync("artifacts/City.html", html);
if (existsSync("dist/web/index.html"))
  writeFileSync("dist/web/city.html", html);
console.log("Exported", game.pitch.title);
