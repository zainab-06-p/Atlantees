import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import "./prepare.mjs";
const win = process.platform === "win32";
const python = win ? ".venv/Scripts/python.exe" : ".venv/bin/python";
if (!existsSync(python))
  throw Error("Set up the Python environment first. See README.md.");
const backend = spawn(
  python,
  ["-m", "uvicorn", "server.app:app", "--host", "0.0.0.0", "--port", "8000"],
  { stdio: "inherit" },
);
const frontend = spawn(
  process.execPath,
  [join("node_modules", "expo", "bin", "cli"), "start", "--lan"],
  { stdio: "inherit" },
);
const stop = () => {
  backend.kill();
  frontend.kill();
};
backend.on("exit", () => frontend.kill());
frontend.on("exit", () => backend.kill());
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
