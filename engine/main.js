import generated from "./generated";
import city from "./city";
import { look } from "./look";
import race2d from "./race2d";
import two from "./two";
import three from "./three";
import duel from "./duel";
import arena from "../assets/arena.jpg";
import grove from "../assets/grove.jpg";
import sky from "../assets/sky.jpg";
import neon from "../assets/neon.jpg";
import reef from "../assets/reef.jpg";
import dunes from "../assets/dunes.jpg";
const $ = (id) => document.getElementById(id);
function post(data) {
  const msg = JSON.stringify(data);
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(msg);
  else parent.postMessage(msg, "*");
}
let started = false,
  failed = false;
function fail(reason) {
  if (failed) return;
  failed = true;
  const message = String(
    reason?.message || reason || "Unknown runtime error",
  ).slice(0, 180);
  post({ type: "error", message });
}
function start({ game: g, index }) {
  if (started) return;
  if (!g?.pitch?.chapters?.[index] || !g.layouts?.[index]) {
    throw Error("This save is missing its level data. Choose another chapter.");
  }
  started = true;
  const p = g.pitch,
    c = p.chapters[index],
    l = g.layouts[index],
    m = p.mode;
  const back = $("back");
  const fighting = m === "duel";
  const theme = look(
    g,
    c,
    l,
    back,
    { grove, sky, neon, reef, dunes, arena }[c.world],
  );
  const dimension = g.dimension;
  if (!["2D", "3D"].includes(dimension))
    throw Error("Missing dimension in saved game.");
  Object.assign($("stage").dataset, {
    dimension,
    world: c.world,
    style: g.style,
    mode: m,
  });
  if(m==="generated"){
    generated({g,index,l,c,look:theme,post,fail});
    post({type:"started"});
    return;
  }
  // Previously saved campaigns keep the renderer they were created with.
  if (m === "city") {
    city({ g, c, l, dimension, look: theme, post, index });
    post({ type: "started" });
    return;
  }
  const vertical = m === "vault" || m === "pulse";
  $("keys").classList.toggle("vertical", vertical);
  $("up").hidden = $("down").hidden = !vertical;
  $("act").hidden = m === "vault";
  if (m === "pulse") $("act").textContent = "Fire";
  if (fighting) {
    document.body.classList.add("duel");
    $("act").textContent = l.blade ? "Slash" : "Punch";
    $("kick").hidden = $("guard").hidden = false;
    $("heart").textContent = p.hero;
    $("total").textContent = c.enemy;
  }
  let paused = false,
    finished = false,
    time = 0,
    hp = l.hp,
    count = 0,
    immune = 0;
  const pressed = {},
    held = {},
    codes = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
      a: "left",
      d: "right",
      w: "up",
      s: "down",
      " ": "act",
      j: "act",
      k: "kick",
      l: "guard",
      Shift: "guard",
    };
  function input(id, on) {
    if (!id) return;
    if (on && !held[id]) pressed[id] = true;
    held[id] = on;
  }
  for (let id of ["up", "down", "left", "right", "act", "guard", "kick"]) {
    let b = $(id);
    b.onpointerdown = (e) => {
      b.setPointerCapture(e.pointerId);
      b.classList.add("on");
      input(id, true);
    };
    b.onlostpointercapture = () => {
      b.classList.remove("on");
      input(id, false);
    };
  }
  window.onkeydown = (e) => {
    if (e.key === "Escape") pause(!paused);
    if (!e.repeat) input(codes[e.key] || codes[e.key.toLowerCase()], true);
  };
  window.onkeyup = (e) =>
    input(codes[e.key] || codes[e.key.toLowerCase()], false);
  function pause(state) {
    if (finished) return;
    paused = state;
    for (let k in held) held[k] = pressed[k] = false;
    $("veil").hidden = !paused;
    $("headline").textContent = c.name;
    $("note").textContent = g.goal;
    $("hint").textContent =
      g.controls +
      (fighting || (vertical && m === "vault")
        ? ""
        : "  •  Space to jump or fire.");
    if (!state) $("resume").textContent = "Resume";
  }
  $("pause").onclick = () => pause(true);
  $("resume").onclick = () => pause(false);
  $("exit").onclick = () => post({ type: "exit" });
  document.onvisibilitychange = () => {
    if (document.hidden) pause(true);
  };
  const weather = $("weather"),
    ctx = weather.getContext("2d");
  let seed = l.seed;
  const rng = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const motes = Array.from({ length: 85 }, () => [
    rng(),
    rng(),
    rng() * 2 + 0.5,
  ]);
  function fx() {
    const w = innerWidth,
      h = innerHeight;
    if (weather.width !== w || weather.height !== h) {
      weather.width = w;
      weather.height = h;
    }
    ctx.clearRect(0, 0, w, h);
    const wet = ["rain", "storm"].includes(c.weather);
    ctx.fillStyle = wet
      ? "#c8f4ff88"
      : c.weather === "snow"
        ? "white"
        : "#fff6b6aa";
    for (let [x, y, z] of motes) {
      ctx.globalAlpha = 0.54 + Math.sin(time * 2 + z * 3) * 0.4;
      ctx.fillRect(
        x * w + 8 * Math.sin(time * z + y * 20),
        (((y * h + time * z * (wet ? 290 : c.weather === "snow" ? 32 : -9)) %
          h) +
          h) %
          h,
        wet ? 1 : z,
        wet ? z * 10 : z,
      );
    }
  }
  function finish(win) {
    if (finished) return;
    finished = true;
    post({
      type: "result",
      win,
      score:
        count * 100 + (win ? hp * 50 + Math.max(0, 300 - Math.floor(time)) : 0),
    });
  }
  const api = {
    p,
    c,
    l,
    dimension,
    look: theme,
    style: theme.style,
    back,
    rng,
    held,
    pressed,
    get count() {
      return count;
    },
    get hp() {
      return hp;
    },
    get immune() {
      return immune > 0;
    },
    get time() {
      return time;
    },
    finish,
    color: {
      mint: "#53ffcb",
      amber: "#ffae36",
      violet: "#c698ff",
      rose: "#ff7095",
      ice: "#5de6ff",
    }[p.accent],
    pickup(points = 1) {
      count += points;
    },
    bonus() {
      hp++;
      immune = 2;
    },
    damage(points = 1) {
      if (immune > 0) return;
      immune = fighting ? 0.26 : 1.15;
      $("flash").style.opacity = ".95";
      setTimeout(() => ($("flash").style.opacity = "0"), 160);
      hp = Math.max(0, hp - points);
      if (!hp) finish(false);
    },
    tick(dt, step) {
      if (paused || finished || failed) return;
      dt = Math.min(0.045, dt);
      time += dt;
      immune -= dt;
      if (l.seconds && time >= l.seconds) return finish(false);
      try {
        step(dt);
      } catch (error) {
        fail(error);
        return;
      }
      for (const k in pressed) pressed[k] = false;
      if (fighting) {
        fx();
        return;
      }
      $("heart").textContent = "♥ " + hp;
      $("total").textContent =
        (m === "pulse" ? "✦ " : "◆ ") +
        count +
        (l.goal ? " / " + l.goal : "   ·   Sprint") +
        (l.seconds ? "   ·   " + Math.ceil(l.seconds - time) + "s" : "");
      $("meter").style.width =
        (l.goal ? Math.min(100, (100 * count) / l.goal) : 0) + "%";
      fx();
    },
  };
  const play = fighting
    ? duel
    : m === "race"
      ? dimension === "3D"
        ? three
        : race2d
      : two;
  play(api);
  if (g.surprise && index === p.chapters.length - 1) {
    pause(true);
    $("note").textContent = c.beat;
    $("hint").textContent = g.goal + " " + g.controls;
    $("resume").textContent = "Begin chapter";
  }
  post({ type: "started" });
}
function receive(e) {
  if (e.source && e.source !== parent && e.source !== window) return;
  if (started || typeof e.data !== "string" || !e.data.startsWith("{")) return;
  let msg;
  try {
    msg = JSON.parse(e.data);
  } catch {
    return;
  }
  if (msg?.type !== "start" || !msg.game || !Number.isInteger(msg.index))
    return;
  try {
    start(msg);
  } catch (err) {
    fail(err);
  }
}
window.addEventListener("message", receive);
document.addEventListener("message", receive);
// Extensions and embedded browsers can also run scripts in this document.
window.addEventListener("error", (event) => {
  if (started && event.filename === location.href && event.error)
    fail(event.error);
});
window.addEventListener("unhandledrejection", (event) => {
  if (started && event.reason?.stack?.includes(location.href))
    fail(event.reason);
});
post({ type: "ready" });
