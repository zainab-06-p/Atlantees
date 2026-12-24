// Entry for the bundled quickjs validator used on hosts without Node.js.
import {check} from "./check-rules-core.mjs";
globalThis.__atlanteesCheck = function (input) {
  try {
    check(JSON.parse(input));
    return "ok";
  } catch (e) {
    return "error:" + String((e && e.message) || e).slice(0, 190);
  }
};
