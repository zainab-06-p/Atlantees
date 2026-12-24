// Builds server/check_rules.js so the validator can run under quickjs on Vercel.
import {build} from "esbuild";
await build({
  entryPoints: ["scripts/rules-entry.mjs"],
  bundle: true,
  format: "iife",
  platform: "neutral",
  target: "es2020",
  outfile: "server/check_rules.js",
  logLevel: "info",
});
