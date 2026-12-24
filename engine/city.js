import { cityMap, icon } from "./city-art";
import "./city.css";

const buildings = {
  house: ["House", 60, 4, 0, 0, "Adds 4 residents"],
  shop: ["Shop", 90, 0, 22, 0, "Earns 22 per day"],
  park: ["Park", 40, 0, 0, 0, "Adds a public park"],
  road: ["Road", 15, 0, 0, 0, "Adds 10 daily income per neighboring business"],
  works: ["Workshop", 145, 0, 43, 1, "Earns 43 per day"],
  flat: ["Apartments", 160, 14, 0, 1, "Adds 14 residents"],
  office: ["Office", 225, 0, 78, 2, "Earns 78 per day"],
  hotel: ["Hotel", 310, 0, 110, 3, "Earns 110 per day"],
  remove: ["Clear", 0, 0, 0, 0, "Remove a building for a full refund"],
};
const $ = (id) => document.getElementById(id);
function totals(plots) {
  let residents = 0,
    business = 0,
    parks = 0,
    income = 20;
  for (const [pos, id] of Object.entries(plots)) {
    if (id === "hall") continue;
    const [, , pop, cash] = buildings[id];
    residents += pop;
    parks += Number(id === "park");
    if (cash) {
      const [x, y] = pos.split(",").map(Number);
      business++;
      income += cash;
      for (const k of [
        [x - 1, y],
        [x + 1, y],
        [x, y - 1],
        [x, y + 1],
      ])
        if (plots[k.join(",")] === "road") income += 10;
    }
  }
  return { residents, business, parks, income };
}
export default function city({ g, c, l, dimension, look, post, index }) {
  document.body.classList.add("city");
  const state = g.city || {
    plots: { "0,0": "hall" },
    day: 1,
    cash: 400,
    rank: 0,
  };
  const { plots } = state;
  const n = 3 + state.rank,
    done = state.rank >= g.layouts.length;
  let tool = "house",
    stats;
  const hud = document.createElement("div");
  hud.id = "civic";
  hud.innerHTML = `
 <div class="ledger glass">
   <div><small id="district"></small><strong id="office"></strong></div>
   <div><small>Treasury</small><b id="cash"></b></div>
   <div><small>People</small><b id="pop"></b></div>
   <div><small>Land</small><b id="area"></b></div>
   <button id="earn"><span id="day"></span><b id="yield"></b></button>
   <button id="leave" aria-label="Save and exit">Exit</button>
 </div>
 <section id="mandate" class="glass">
 <small id="level"></small>
 <strong id="target"></strong>
 <div id="tasks"></div>
 <button id="promote"></button>
 </section>
 <nav class="tools glass"><button id="in" aria-label="Zoom in">+</button><button id="out" aria-label="Zoom out">−</button><button id="rotate" aria-label="Rotate">↻</button><button id="fit" aria-label="Fit map">⛶</button></nav>
 <div id="construction">
 <div id="tip" role="status"></div>
 <div class="glass" id="dock"></div>
 </div>`;
  document.body.append(hud);
  const put = (id, value) => ($(id).textContent = value);
  const tip = (text) => put("tip", text);
  const save = () => post({ type: "checkpoint", city: state });
  const map = cityMap(
    { look, c: { ...c, seed: g.layouts[0].seed }, dimension },
    $("stage"),
    choose,
  );
  const rank = state.rank ? g.layouts[state.rank - 1].rank : "Founder";
  put("district", g.pitch.title);
  put("office", rank);
  put(
    "level",
    done
      ? "City charter complete"
      : "Level " + (index + 1) + " of " + g.layouts.length,
  );
  put("target", done ? "Free build" : "Become " + l.rank);
  put("area", n + " × " + n);
  $("leave").onclick = () => post({ type: "exit", city: state });
  for (const op of ["in", "out", "rotate", "fit"])
    $(op).onclick = () => map.view(op);
  const buttons = {};
  for (const [id, [name, cost, , , unlock, desc]] of Object.entries(
    buildings,
  )) {
    const btn = document.createElement("button");
    btn.id = "build-" + id;
    btn.setAttribute("aria-label", name);
    btn.title = desc;
    btn.innerHTML = "<canvas></canvas><span></span><em></em>";
    btn.querySelector("span").textContent = name;
    const locked = unlock > state.rank;
    btn.querySelector("em").textContent = locked
      ? "Rank " + unlock
      : cost
        ? "$" + cost
        : "Refund";
    if (id === "remove")
      btn
        .querySelector("canvas")
        .replaceWith(
          Object.assign(document.createElement("b"), { textContent: "×" }),
        );
    else icon(btn.firstChild, id, look);
    btn.classList.toggle("locked", locked);
    btn.onclick = () => {
      if (locked)
        return tip(
          "Earn " +
            unlock +
            " promotion" +
            (unlock === 1 ? "" : "s") +
            " to unlock " +
            name +
            ".",
        );
      buttons[tool].classList.remove("chosen");
      tool = id;
      btn.classList.add("chosen");
      tip(
        desc + " · Tap " + (tool === "remove" ? "a building" : "an open plot"),
      );
    };
    buttons[id] = btn;
    $("dock").append(btn);
  }
  buttons[tool].classList.add("chosen");
  function refresh() {
    stats = totals(plots);
    put("pop", stats.residents);
    put("cash", "$" + state.cash);
    put("day", "Next day");
    put("yield", "+$" + stats.income);
    $("earn").title = "Day " + state.day + " · Collect income";
    const tasks = $("tasks");
    tasks.replaceChildren();
    let ready = true;
    for (const [key, label] of [
      ["residents", "Residents"],
      ["business", "Businesses"],
      ["parks", "Parks"],
    ]) {
      const row = document.createElement("div"),
        now = stats[key],
        goal = l.targets[key];
      if (now < goal) ready = false;
      row.innerHTML =
        "<span>" +
        label +
        "</span><b>" +
        now +
        (done ? "" : " / " + goal) +
        "</b>";
      if (!done && now >= goal) row.className = "met";
      tasks.append(row);
    }
    $("promote").disabled = !ready;
    $("promote").hidden = done;
    put("promote", (ready ? "Promote · " : "Unlock ") + (2 * n + 1) + " plots");
    map.refresh(n, plots);
  }
  function choose(key) {
    const before = plots[key];
    if (before === "hall")
      return tip(
        "Town Hall · Your city earns $20 a day before business income.",
      );
    if (tool === "remove") {
      if (!before) return tip("This plot is already open.");
      state.cash += buildings[before][1];
      delete plots[key];
      tip(buildings[before][0] + " cleared · Full refund");
    } else {
      if (before)
        return tip(buildings[before][0] + " · Select Clear for a refund.");
      const [name, cost] = buildings[tool];
      if (state.cash < cost)
        return tip(
          "Need $" +
            (cost - state.cash) +
            " more · Tap Next day to earn income.",
        );
      plots[key] = tool;
      state.cash -= cost;
      tip(name + " built · " + buildings[tool][5]);
    }
    refresh();
    save();
    if (!done && !$("promote").disabled)
      tip("Tasks complete · Claim your promotion and expand!");
  }
  $("earn").onclick = () => {
    state.day++;
    state.cash += stats.income;
    tip("Day " + state.day + " · $" + stats.income + " collected");
    refresh();
    save();
  };
  $("promote").onclick = () => {
    if (done || state.rank !== index || $("promote").disabled) return;
    state.rank++;
    state.cash += l.grant;
    post({
      type: "result",
      win: true,
      score: stats.residents * 10 + stats.income + stats.parks * 10,
      city: state,
    });
  };
  refresh();
  tip(
    done
      ? "Your charter is complete · Keep building freely."
      : "Tap an open plot to place a house · Drag to pan",
  );
}
