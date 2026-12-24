import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
mkdirSync("artifacts", { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1360, height: 920 } });
page.setDefaultTimeout(13500);
page.on("pageerror", (e) => console.log("ERROR", e.message.slice(0, 400)));
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type()))
    console.log(m.text().slice(0, 250));
});
const shot = (name) => page.screenshot({ path: "artifacts/" + name + ".png" });
const btn = (name) =>
  page.getByRole("button", { name, exact: true }).first().click();
try {
  await page.goto(process.env.APP_URL || "http://127.0.0.1:4173", {
    timeout: 100000,
  });
  await page
    .getByText("Generate game", { exact: true })
    .first()
    .waitFor({ timeout: 65000 });
  await page.waitForTimeout(800);
  await shot("wide");
  await page.setViewportSize({ width: 390, height: 844 });
  await shot("mobile");
  for (const [mode, idea] of [
    ["vault", "underwater treasure puzzle"],
    ["leap", "forest fox platformer"],
    ["pulse", "fight waves of robots in a city"],
    ["race", "neon hovercraft race"],
  ]) {
    if (mode === "race") await btn("3D");
    await page.getByLabel("Game description").fill(idea);
    await btn("Generate game");
    await btn("Play level");
    const frame = page.frameLocator("iframe");
    await frame.locator("#total").filter({ hasText: /Sprint|\// }).waitFor();
    await page.waitForTimeout(550);
    await shot(mode);
    if (mode === "pulse") {
      await page.keyboard.down(" ");
      await page
        .getByText("Level complete", { exact: true })
        .first()
        .waitFor({ timeout: 33000 });
      await page.keyboard.up(" ");
      await btn("Back to game");
    } else {
      await frame.locator("#pause").click();
      await frame.locator("#exit").click();
    }
    console.log("played", mode);
    if (mode === "vault") {
      await btn("Edit game");
      await page.getByLabel("Changes").fill("Make level 2 harder");
      await btn("Create version");
      await page
        .getByText(/Version 2/)
        .first()
        .waitFor();
      await btn("Add surprise level");
      await page.getByText("Reveal & play", { exact: true }).first().waitFor();
      await btn("Reveal & play");
      await frame.getByText("Begin chapter").click();
      await frame.locator("#pause").click();
      await frame.locator("#exit").click();
    }
    await btn("Create");
  }
  await btn("Surprise me");
  await page.getByText("Play level",{exact:true}).first().waitFor();
  await page.reload();
  await btn("Library");
  await page
    .getByText(/Level 2 of 3/)
    .first()
    .waitFor();
  await page.route("**/generate",route=>route.abort());
  await page.getByText(/Level 2 of 3/).first().click();
  await btn("Play level");
  await page.frameLocator("iframe").locator("#total").filter({ hasText: "/" }).waitFor();
  console.log("PASS create, play, edit, extend, surprise, reload, resume without generation");
} catch (e) {
  await shot("failed");
  console.error(
    e.message.slice(0, 450),
    (await page.locator("body").innerText()).slice(0, 450),
  );
  process.exitCode = 1;
} finally {
  await browser.close();
}
