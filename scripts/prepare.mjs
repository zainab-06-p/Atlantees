import { existsSync, statSync, readdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
const targets = ["assets/runtime.html", "public/runtime.html"];
const sources = readdirSync("engine", { withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => "engine/" + f.name);
for (const folder of ["assets", "assets/scenes"]) {
  for (const file of readdirSync(folder))
    if (file.endsWith(".jpg")) sources.push(folder + "/" + file);
}
const stale = targets.some(
  (file) =>
    !existsSync(file) ||
    sources.some((src) => statSync(src).mtimeMs > statSync(file).mtimeMs),
);
if (stale) {
  const build = spawnSync(
    process.execPath,
    [
      "node_modules/vite/bin/vite.js",
      "build",
      "--config",
      "engine/vite.config.mjs",
    ],
    { stdio: "inherit" },
  );
  if (build.status !== 0) process.exit(1);
}
