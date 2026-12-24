import { chromium } from "playwright";
import { mkdirSync, existsSync, readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
mkdirSync("artifacts", { recursive: true });
// Exercise the actual FastAPI generator with temporary history. Never spend cloud quota.
const python =
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python";
const games = JSON.parse(
  execFileSync(
    python,
    [
      "-c",
      `
from server.app import Request
from server import app
from pathlib import Path
from tempfile import TemporaryDirectory
import json
with TemporaryDirectory() as folder:
 app.DB=Path(folder)/"test.sqlite"
 def make(text,**data):
    return app.generate(Request(requestId=app.uuid.uuid4().hex,prompt=text,**data))
 maze=make("a treasure puzzle")
 duel=make("a game similar to Shadow Fight 2 with sword fighting at a sunset temple. Easy.")
 fists=make("Make it a fighting game with blocks kicks and punches. Unarmed.",parent=maze["id"],action="edit")
 print(json.dumps([duel,fists,maze]))
`,
    ],
    { encoding: "utf8", env: { ...process.env, PROVIDERS: "local" } },
  ),
);
const spatial = process.argv.includes("--3d");
if (spatial) for (const g of games) g.dimension = "3D";
const browser = await chromium.launch({
  channel: "chrome",
  args: spatial ? ["--enable-unsafe-swiftshader"] : ["--disable-webgl"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1360, height: 780 } });
  p.setDefaultTimeout(14000);
  p.on("pageerror", (e) => console.log("ERROR", e.message.slice(0, 140)));
  const shot = (name) => p.screenshot({ path: "artifacts/" + name + ".png" });
  const btn = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  let selected = 0;
  await p.route("**/generate", (r) => r.fulfill({ json: games[selected] }));
  await p.goto(process.env.APP_URL || "http://127.0.0.1:4173");
  const frame = p.frameLocator("iframe");
  const noise = async () =>
    p.evaluate(() => {
      for (const msg of [
        { type: "unrelated" },
        "extension-message",
        "{bad JSON",
        "null",
      ])
        document.querySelector("iframe").contentWindow.postMessage(msg, "*");
    });
  async function open(i) {
    selected = i;
    await btn(games[i].dimension);
    await btn(games[i].style);
    await p.getByLabel("Game description").fill("a silhouette fighting game");
    await btn("Generate game");
    await btn("Play level");
    await frame.locator("#stage canvas").waitFor();
    await noise();
    await p.waitForTimeout(550);
  }
  async function leave() {
    await frame.locator("#pause").click();
    await frame.locator("#exit").click();
    await btn("Create");
  }
  await open(0);
  assert.equal(await frame.locator("#act").innerText(), "Slash");
  await shot(spatial ? "duel-3d" : "duel");
  await p.keyboard.down("l");
  await p.waitForTimeout(2800);
  await p.keyboard.up("l");
  assert.equal(
    await frame
      .locator("#heart")
      .evaluate((e) => e.style.getPropertyValue("--hp")),
    "100%",
  );
  await p.keyboard.down("j");
  await p
    .getByText("Level complete", { exact: true })
    .first()
    .waitFor({ timeout: 22000 });
  await p.keyboard.up("j");
  console.log(
    "PASS sword combat, guard and victory",
    spatial ? "in 3D" : "without WebGL",
  );
  await btn("Create");
  await p.setViewportSize({ width: 390, height: 844 });
  await open(1);
  assert.equal(await frame.locator("#act").innerText(), "Punch");
  await shot(spatial ? "duel-mobile-3d" : "duel-mobile");
  const button = await frame.locator("#kick").boundingBox();
  await p.mouse.move(button.x + 10, button.y + 10);
  await p.mouse.down();
  await p.waitForTimeout(2950);
  await p.mouse.up();
  assert.notEqual(
    await frame
      .locator("#total")
      .evaluate((e) => e.style.getPropertyValue("--hp")),
    "100%",
  );
  await leave();
  console.log("PASS mobile kick and pause");
  const old = process.env.REPLAY_FILE;
  if (old && existsSync(old))
    games.push(...JSON.parse(readFileSync(old, "utf8")));
  for (let i = 2; i < games.length; i++) {
    await open(i);
    await leave();
  }
  console.log("PASS saved layouts and unrelated browser messages");
  if (!spatial) {
    selected =
      games.push({ ...games[0], id: "disabled3d", dimension: "3D" }) - 1;
    await btn("3D");
    await btn(games[0].style);
    await p.getByLabel("Game description").fill("a sword duel in 3D");
    await btn("Generate game");
    await btn("Play level");
    await p
      .getByText(/3D needs WebGL/)
      .first()
      .waitFor();
    assert.equal(await p.locator("iframe").count(), 0);
    console.log(
      "PASS disabled WebGL reports a specific error instead of silently changing to 2D",
    );
  }
} finally {
  await browser.close();
}
