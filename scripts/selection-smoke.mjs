import { chromium } from "playwright";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
const python =
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1380, height: 990 } });
page.setDefaultTimeout(17000);
const click = (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
const shot = (name) => page.screenshot({ path: "artifacts/" + name + ".png" });
const results = [];
await page.route("**/generate", (route) => {
  const payload = route.request().postData();
  const game = JSON.parse(
    execFileSync(
      python,
      [
        "-c",
        `
from server import app
from pathlib import Path
import sys,json
app.DB=Path("artifacts/ui-test.sqlite")
print(json.dumps(app.generate(app.Request.model_validate_json(sys.stdin.buffer.read()))))
`,
      ],
      {
        encoding: "utf8",
        input: payload,
        env: { ...process.env, PROVIDERS: "local" },
      },
    ),
  );
  results.push(game);
  return route.fulfill({ json: game });
});
try {
  await page.goto("http://127.0.0.1:4173");
  await click("3D");
  await click("Low poly");
  await click("Forest");
  await page.getByText("Sunfall Duel", { exact: true }).first().click();
  await shot("selection");
  await click("Generate game");
  await click("Play level");
  const f = page.frameLocator("iframe");
  await f.locator("#stage canvas").waitFor();
  await page.waitForTimeout(1650);
  assert.equal(results[0].dimension, "3D");
  assert.equal(results[0].style, "Low poly");
  assert.equal(results[0].pitch.mode, "duel");
  assert.equal(results[0].pitch.chapters[0].world, "grove");
  await shot("forest");
  await f.locator("#pause").click();
  await f.locator("#exit").click();
  await click("Change visuals");
  await click("2D");
  await click("Pixel art");
  await click("Neon city");
  await click("Save visual version");
  await page
    .getByText(/Version 2/)
    .first()
    .waitFor();
  assert.equal(results[1].dimension, "2D");
  assert.equal(results[1].style, "Pixel art");
  assert.equal(results[1].pitch.chapters[0].world, "neon");
  assert.deepEqual(results[1].layouts, results[0].layouts);
  await click("Play level");
  await f.locator("#stage canvas").waitFor();
  await page.waitForTimeout(750);
  await shot("city");
  await f.locator("#pause").click();
  await f.locator("#exit").click();
  await page.reload();
  await click("Library");
  await page
    .getByText(/3D.*v1/)
    .first()
    .waitFor();
  await page
    .getByText(/2D.*v2/)
    .first()
    .waitFor();
  await shot("saved-visuals");
  console.log(
    "PASS style, dimension and setting in examples, play, restyle and library",
  );
} catch (e) {
  await shot("selection-error");
  console.log((await page.locator("body").innerText()).slice(0, 300));
  throw e;
} finally {
  await browser.close();
}
