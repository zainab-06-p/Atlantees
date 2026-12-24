// The same interpreter runs here and in the offline player. Only JSON on stdin.
import {readFileSync} from "node:fs";
import {check} from "./check-rules-core.mjs";
export {check};
try{check(JSON.parse(readFileSync(0,"utf8"))); console.log("ok")}
catch(e){console.log(e.message.slice(0,180));process.exitCode=1}
