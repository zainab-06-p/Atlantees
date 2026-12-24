import { chromium } from "playwright";
import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const prompt =
  "create a game wherein a user has a lot of freedon to create its own city and has levels, where in doing so and so taks will rank it to aposition and more land will be given to exapnad its city and build more enetrprises";
const url = process.env.APP_URL || "http://127.0.0.1:4173";
const py =
  process.platform === "win32"
    ? ".venv/Scripts/python.exe"
    : ".venv/bin/python";
mkdirSync("artifacts", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  for (const dimension of ["3D", "2D"]) {
    const mobile = dimension === "2D";
    const page = await browser.newPage({
      viewport: mobile
        ? { width: 390, height: 844 }
        : { width: 1400, height: 880 },
      hasTouch: mobile,
    });
    page.setDefaultTimeout(15000);
    page.on("pageerror", (error) => console.log(error.message.slice(0, 120)));
    let game;
    await page.route("**/generate", (route) => {
      const result = JSON.parse(
        execFileSync(
          py,
          [
            "-c",
            `
from server import app
from fastapi import HTTPException
from pathlib import Path
import sys,json
app.DB=Path("artifacts/test-city.sqlite")
try:
 print(json.dumps(app.generate(app.Request.model_validate_json(sys.stdin.buffer.read()))))
except HTTPException as e:
 print(json.dumps({"detail":e.detail}))
`,
          ],
          {
            encoding: "utf8",
            input: route.request().postData(),
            env: { ...process.env, PROVIDERS: "local" },
          },
        ),
      );
      if (result.detail) return route.fulfill({ status: 422, json: result });
      game = result;
      return route.fulfill({ json: game });
    });
    const f = page.frameLocator("iframe");
    const btn = (name) =>
      page.getByRole("button", { name, exact: true }).first().click();
    const click = (id) => f.locator("#" + id).click();
    const val = (id) => f.locator("#" + id).innerText();
    const shot = async (id) => {
      await page.waitForTimeout(360);
      await page.screenshot({
        path: "artifacts/city-" + dimension + "-" + id + ".png",
      });
    };
    let n = 3;
    async function plot(x, y) {
      const canvas = f.locator("#stage canvas");
      const { width: w, height: h } = await canvas.boundingBox();
      const sin = mobile ? 0.565 : 0.725;
      const scale = Math.min(
        w / (n * Math.SQRT2 + 0.25),
        h / (n * Math.SQRT2 * sin + 1.15),
      );
      const position = {
        x: w / 2 + (scale * (x - y)) / Math.SQRT2,
        y: h / 2 + scale * (0.354 + ((x + y - n + 1) * sin) / Math.SQRT2),
      };
      if (mobile) await canvas.tap({ position });
      else await canvas.click({ position });
    }
    const build = async (id, x, y) => {
      await click("build-" + id);
      await plot(x, y);
    };
    try {
      await page.goto(url);
      const input = page.getByLabel("Game description");
      await input.fill("a game of chess");
      await btn("Generate game");
      await page
        .getByText(/couldn't match the gameplay/)
        .first()
        .waitFor();
      assert.equal(await input.inputValue(), "a game of chess");
      await btn(dimension);
      await btn(mobile ? "Cartoon" : "Low poly");
      await input.fill(prompt);
      await btn("Generate game");
      await btn("Play level");
      await f.locator("#promote").waitFor();
      assert.equal(game.pitch.mode, "city");
      assert.equal(game.dimension, dimension);
      assert.equal(
        await f
          .locator("#stage canvas")
          .evaluate(
            (el) => !!(el.getContext("webgl2") || el.getContext("webgl")),
          ),
        !mobile,
      );
      assert.equal(await f.locator("#promote").isDisabled(), true);
      await shot("start");
      await plot(1, 0);
      await plot(0, 1);
      assert.equal(await val("pop"), "8");
      await build("shop", 1, 1);
      await build("park", 2, 0);
      assert.equal(await val("cash"), "$150");
      await build("road", 1, 2);
      assert.equal(await val("yield"), "+$52");
      await click("earn");
      assert.equal(await val("cash"), "$187");
      await build("remove", 1, 2);
      assert.equal(await val("cash"), "$202");
      await shot("ready");
      await click("promote");
      await btn("Next level");
      n = 4;
      await f.locator("#area").waitFor();
      assert.equal(await val("area"), "4 × 4");
      assert.equal(await val("office"), "Planner");
      assert.equal(await val("pop"), "8");
      await build("flat", 3, 0);
      await build("works", 0, 3);
      assert.equal(await val("pop"), "22");
      assert.equal(await val("cash"), "$97");
      await click("leave");
      await btn("Play level");
      assert.equal(await val("cash"), "$97");
      await click("promote");
      await btn("Next level");
      n = 5;
      assert.equal(await val("area"), "5 × 5");
      assert.equal(await val("office"), "Councilor");
      await build("office", 0, 4);
      await build("park", 2, 2);
      await build("house", 4, 1);
      await click("promote");
      await btn("Continue building");
      n = 6;
      assert.equal(await val("area"), "6 × 6");
      assert.equal(await val("office"), "Mayor");
      await click("earn");
      await build("hotel", 4, 3);
      await click("rotate");
      await click("fit");
      await shot("expanded");
      const saved = await val("cash");
      await page.reload();
      await btn("Library");
      await page.getByText(game.pitch.title, { exact: true }).first().click();
      await btn("Play level");
      assert.equal(await val("office"), "Mayor");
      assert.equal(await val("cash"), saved);
      await shot("restored");
      console.log(
        "PASS",
        dimension,
        "exact prompt, city economy, land, 3 ranks, free build and reload",
      );
    } catch (e) {
      await shot("error");
      console.log((await page.locator("body").innerText()).slice(0, 400));
      throw e;
    }
    await click("leave");
    await btn("Create");
    await btn("City builder");
    await page
      .getByLabel("Game description")
      .fill("A growing industrial empire");
    await btn("Generate game");
    await btn("Play level");
    await f.locator("#promote").waitFor();
    assert.equal(game.pitch.mode, "city");
    console.log("PASS manual gameplay selection");
    await page.close();
  }
} finally {
  await browser.close();
}
