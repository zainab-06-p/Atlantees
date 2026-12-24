import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
mkdirSync("artifacts", { recursive: true });
const py =
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python";
const examples = JSON.parse(
  execFileSync(
    py,
    [
      "-c",
      `
import json,uuid,tempfile
from server import app
from pathlib import Path
with tempfile.TemporaryDirectory() as temp:
 app.DB=Path(temp)/"demo.sqlite"
 prompts=["a sword duel in the temple","a race through a forest","a platformer in the mountains","a numbered treasure maze undersea","a neon city shooter"]
 print(json.dumps([app.generate(app.Request(prompt=p,count=1,requestId=uuid.uuid4().hex)) for p in prompts]))
`,
    ],
    { encoding: "utf8", env: { ...process.env, PROVIDERS: "local" } },
  ),
);
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const styles = [
  "Cinematic",
  "Pixel art",
  "Cartoon",
  "Low poly",
  "Fantasy",
  "Stylized",
  "Realistic",
  "Custom",
];
const prefixes = [
  "",
  "pixel",
  "toon",
  "low",
  "fantasy",
  "stylized",
  "real",
  "stylized",
];
const embedded = readFileSync("dist/web/runtime.html", "utf8");
const backdrops = new Set();
for (const world of ["arena", "grove", "sky", "dunes", "reef", "neon"]) {
  for (const code of new Set(prefixes)) {
    const asset = readFileSync(
      "assets/" + (code ? "scenes/" + code + "-" : "") + world + ".jpg",
      "base64",
    );
    assert(embedded.includes(asset), "Missing backdrop: " + code + " " + world);
    backdrops.add(asset);
  }
}
assert.equal(backdrops.size, 42);
console.log("PASS 42 distinct embedded backdrops");
const names = ["duel", "race", "leap", "vault", "pulse"];
const url = process.env.APP_URL || "http://127.0.0.1:4173";
try {
  const page = await browser.newPage({ viewport: { width: 840, height: 510 } });
  page.on("pageerror", (err) =>
    console.error("page error", err.message.slice(0, 120)),
  );
  await page.goto(url);
  await page.evaluate(() => {
    document.body.innerHTML = "";
    window.onmessage = (e) => {
      if (e.source !== document.querySelector("iframe")?.contentWindow) return;
      let msg;
      try {
        msg = JSON.parse(e.data);
      } catch {
        return;
      }
      if (msg?.type === "ready")
        e.source.postMessage(
          JSON.stringify({ type: "start", game: window.testGame, index: 0 }),
          "*",
        );
      if (msg?.type === "error")
        window.failure = msg.message || "player failure";
      if (msg?.type === "started" || msg?.type === "error") window.done = true;
    };
  });
  const thumbs = [];
  const backgrounds = new Set();
  for (const dimension of ["3D", "2D"]) {
    for (let i = 0; i < 12; i++) {
      const mode = i < 8 ? 0 : i - 7;
      const style = styles[i % 8];
      const g = structuredClone(examples[mode]);
      g.dimension = dimension;
      g.style = style;
      g.artBase = style === "Custom" ? "Stylized" : style;
      g.palette = style === "Custom" ? "mono" : "natural";
      assert.equal(g.pitch.mode, names[mode]);
      if (g.pitch.mode === "vault") g.pitch.chapters[0].variation = false;
      g.pitch.chapters[0].weather = "clear";
      await page.evaluate((game) => {
        window.testGame = game;
        window.done = false;
        window.failure = null;
        const f = document.createElement("iframe");
        f.sandbox = "allow-scripts";
        f.src = "/runtime.html?v=worlds-2";
        f.style = "position:fixed;inset:0;width:100%;height:100%;border:0";
        document.body.replaceChildren(f);
      }, g);
      await page.waitForFunction(() => window.done, null, { timeout: 15000 });
      await page.waitForTimeout(dimension === "3D" ? 1250 : 460);
      assert.equal(
        await page.evaluate(() => window.failure),
        null,
        dimension + " " + style + " " + g.pitch.mode + " runtime failure",
      );
      const f = page.frameLocator("iframe");
      const info = await f
        .locator("#stage canvas")
        .first()
        .evaluate((el) => ({
          gl: !!(el.getContext("webgl2") || el.getContext("webgl")),
          style: el.parentElement.dataset.style,
          world: el.parentElement.dataset.world,
          filter: document.getElementById("back").style.filter,
          signature: document
            .getElementById("back")
            .style.backgroundImage.slice(-82, -2),
          url: document.getElementById("back").style.backgroundImage.length,
        }));
      assert.equal(info.gl, dimension === "3D");
      assert.equal(info.style, style);
      assert(info.url > 10000);
      const world = g.pitch.chapters[0].world;
      assert.equal(info.world, world);
      const code = prefixes[i % 8];
      const expected = readFileSync(
        "assets/" + (code ? "scenes/" + code + "-" : "") + world + ".jpg",
        "base64",
      );
      assert.equal(info.signature, expected.slice(-80));
      if (style === "Custom") assert.match(info.filter, /grayscale/);
      console.log("PASS", dimension, style, g.pitch.mode, info.url);
      const name =
        dimension + "-" + style.replaceAll(" ", "") + "-" + g.pitch.mode;
      const png = await page.screenshot({ path: "artifacts/" + name + ".png" });
      if (!mode) {
        backgrounds.add(info.url);
        thumbs.push({
          input: await sharp(png).resize(360, 220).png().toBuffer(),
          left: 360 * (i % 4),
          top: (dimension === "3D" ? 0 : 440) + 220 * Math.floor(i / 4),
        });
      }
    }
  }
  assert.equal(backgrounds.size, 7);
  await sharp({
    create: { width: 1440, height: 880, channels: 3, background: "#000" },
  })
    .composite(thumbs)
    .png()
    .toFile("artifacts/styles.png");
} finally {
  await browser.close();
}
