import { fighterStage } from "./stage";
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (x, y, t) => x + (y - x) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const point = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

// Resolve the elbow or knee along the bend side of a two-link limb.
function joint(a, b, length, bend) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    d = Math.max(1, Math.hypot(dx, dy));
  const k = (bend * Math.sqrt(Math.max(0, length * length - d * d * 0.25))) / d;
  return [(a[0] + b[0]) / 2 - dy * k, (a[1] + b[1]) / 2 + dx * k];
}

export default function duel(api) {
  const { l, c, pressed, held, rng } = api;
  const spatial = api.dimension === "3D" ? fighterStage(api) : null;
  const canvas = spatial ? null : document.createElement("canvas");
  if (canvas) document.getElementById("stage").appendChild(canvas);
  const ctx = canvas?.getContext("2d");
  const playerBar = document.getElementById("heart"),
    enemyBar = document.getElementById("total");
  const tint = api.p.accent === "rose" ? "#79e7ff" : api.color;
  playerBar.style.setProperty("--tint", tint);
  let w,
    h,
    scale,
    limit,
    ground,
    elapsed = 0,
    shake = 0,
    stop = 0,
    combo = 0,
    chain = 0,
    turn = 0,
    aiDelay = 1.45;
  let sparks = [],
    popup = "",
    messageTime = 0;
  const make = (side, color) => ({
    x: -side * 135,
    side,
    color,
    v: 0,
    move: 0,
    stride: 0,
    action: null,
    guard: false,
    stun: 0,
    combo: 0,
  });
  const hero = make(1, tint),
    rival = make(-1, "#ff5740");
  function resize() {
    w = innerWidth;
    h = innerHeight;
    if (spatial) {
      limit = 430;
      return;
    }
    const ratio = api.look.pixel
      ? Math.min(1, 420 / w)
      : Math.min(2, devicePixelRatio || 1, 2048 / Math.max(w, h));
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale = Math.min(w / 535, h / 510);
    ground = h * (w > h ? 0.755 : 0.68);
    limit = Math.min(475, w / (2 * scale) - 44);
  }
  resize();
  window.addEventListener("resize", resize);
  function hitFX(x, y, color, guarded) {
    shake = guarded ? 3 : 8;
    stop = guarded ? 0.035 : 0.07;
    for (let i = 0; i < 24; i++) {
      const a = rng() * Math.PI * 2,
        v = rng() * 355 + 50;
      sparks.push({
        x,
        y,
        vx: v * Math.cos(a),
        vy: v * Math.sin(a),
        life: 0.14 + rng() * 0.25,
        color: i % 3 ? color : "#fff8d5",
      });
    }
  }
  function begin(f, kind) {
    const npc = f === rival,
      kick = kind === "kick";
    const wind = npc ? (kick ? 0.62 : 0.46) / l.speed : kick ? 0.23 : 0.11;
    const impact = wind + 0.09,
      duration = impact + (kick ? 0.39 : 0.24);
    f.action = { kind, wind, impact, duration, t: 0, hit: false };
    f.guard = false;
  }
  function attack(f, other, dt) {
    const a = f.action;
    if (!a) return;
    a.t += dt;
    if (a.t > a.duration) {
      f.action = null;
      return;
    }
    if (a.hit || a.t < a.impact) return;
    a.hit = true;
    const kick = a.kind === "kick";
    if (Math.abs(f.x - other.x) > (kick ? 150 : l.blade ? 162 : 119)) return;
    hitFX(
      other.x - f.side * 18,
      kick ? -104 : -132,
      other.guard ? "#b4faff" : "#ffb24c",
      other.guard,
    );
    if (other.guard) {
      f.stun = 0.21;
      f.action = null;
      other.v = f.side * 60;
      if (other === hero) {
        popup = "BLOCK";
        messageTime = 0.48;
        aiDelay = 0.74;
      }
      return;
    }
    other.v = f.side * (kick ? 245 : 115);
    other.stun = kick ? 0.31 : 0.2;
    other.action = null;
    if (f === hero) {
      combo = chain > 0 ? combo + 1 : 1;
      chain = 0.89;
      const damage = (kick ? 18 : l.blade ? 14 : 11) + (combo >= 3 ? 4 : 0);
      api.pickup(Math.min(l.goal - api.count, damage));
      if (combo >= 2) {
        popup = combo + " HIT COMBO";
        messageTime = 0.56;
      }
      if (api.count >= l.goal) api.finish(true);
    } else {
      chain = 0;
      api.damage((kick ? 14 : 9) + l.tier);
    }
  }
  function step(dt) {
    if (stop > 0) {
      stop -= dt;
      return;
    }
    elapsed += dt;
    chain -= dt;
    aiDelay -= dt;
    messageTime -= dt;
    shake = Math.max(0, shake - dt * 55);
    for (const f of [hero, rival]) {
      f.stun = Math.max(0, f.stun - dt);
      f.x += f.v * dt;
      f.v *= Math.exp(-7 * dt);
      f.move = 0;
      f.guard = false;
    }
    if (!hero.stun && !hero.action) {
      hero.guard = held.guard || held.down;
      if (!hero.guard) {
        if (pressed.kick || held.kick) begin(hero, "kick");
        else if (pressed.act || held.act) begin(hero, "punch");
        else hero.move = (+!!held.right - +!!held.left) * 190;
      }
    }
    const gap = rival.x - hero.x;
    const tactic = l.pattern[turn % l.pattern.length];
    if (!rival.stun && !rival.action && elapsed > 0.92) {
      const reach = tactic === "kick" ? 126 : l.blade ? 139 : 94;
      if (gap > reach) rival.move = -108 * l.speed;
      else if (aiDelay <= 0) {
        turn++;
        if (tactic === "guard") {
          aiDelay = 0.65;
          rival.guard = true;
        } else {
          begin(rival, tactic);
          aiDelay = (c.variation ? 1.38 : 1.85) / l.speed;
        }
      } else {
        rival.guard =
          l.pattern[(turn + l.pattern.length - 1) % l.pattern.length] ===
            "guard" && aiDelay > 0.09;
        if (!rival.guard && gap < 76) rival.move = 55;
      }
    }
    for (const f of [hero, rival]) {
      f.stride += dt * f.move * 0.05;
      f.x = clamp(f.x + dt * f.move, -limit, limit);
    }
    if (rival.x - hero.x < 66) {
      const mid = clamp((rival.x + hero.x) / 2, -limit + 33, limit - 33);
      hero.x = mid - 33;
      rival.x = mid + 33;
    }
    attack(hero, rival, dt);
    attack(rival, hero, dt);
    for (const s of sparks) {
      s.life -= dt;
      s.x += dt * s.vx;
      s.y += dt * s.vy;
      s.vy += dt * 590;
    }
    sparks = sparks.filter((s) => s.life > 0);
    playerBar.style.setProperty("--hp", (100 * api.hp) / l.hp + "%");
    enemyBar.style.setProperty("--hp", 100 * (1 - api.count / l.goal) + "%");
  }
  function polygon(color, ...points) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const [x, y] of points) ctx.lineTo(x, y);
    ctx.closePath();
    ctx.fill();
  }
  function ellipse(x, y, rx, ry, color) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function line(a, b, size, color) {
    ctx.lineCap = "round";
    ctx.lineWidth = size;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  }
  function limb(a, b, r1, r2, col) {
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const edge = (p, r) => [
      p[0] - Math.sin(angle) * r,
      p[1] + Math.cos(angle) * r,
    ];
    polygon(col, edge(a, r1), edge(b, r2), edge(b, -r2), edge(a, -r1));
    ellipse(...a, r1, r1, col);
    ellipse(...b, r2, r2, col);
  }
  function drawFighter(f) {
    const enemy = f === rival,
      col = f.color,
      dark = api.look.toon
        ? enemy
          ? "#8b262c"
          : "#194381"
        : api.look.fantasy
          ? "#281945"
          : "#100f1b",
      far = api.look.toon ? "#1d213c" : "#242030";
    const a = f.action;
    let prep = 0,
      thrust = 0;
    if (a) {
      prep = clamp(a.t / a.wind, 0, 1);
      thrust =
        smooth(clamp((a.t - a.wind) / 0.09, 0, 1)) *
        smooth(
          clamp((a.duration - a.t) / (a.duration - a.impact - 0.07), 0, 1),
        );
      prep *= 1 - smooth(clamp((a.t - a.wind) / 0.09, 0, 1));
    }
    const kick = a?.kind === "kick" ? thrust : 0,
      punch = thrust - kick;
    const gait = f.move ? Math.sin(f.stride) : 0;
    const bounce = Math.sin(elapsed * 4 + f.side) * 2 + Math.abs(gait) * 4;
    const guard = f.guard ? 1 : 0,
      hurt = Math.min(1, f.stun * 6);
    const hip = [
      -7 + 12 * punch + 6 * kick,
      -76 + bounce + 7 * prep + guard * 5,
    ];
    const neck = [
      hip[0] + 13 + 20 * punch - 30 * kick - 12 * prep - 31 * hurt,
      hip[1] - 48 + 6 * guard + 5 * prep + 7 * thrust,
    ];
    const head = [neck[0] + 6 - 8 * hurt, neck[1] - 15];
    const lead = point(
      [39 + gait * 13, -6 - Math.max(0, gait) * 14],
      [117, -102],
      kick,
    );
    const rear = point(
      [-50 - gait * 13, -6 + Math.min(0, gait) * 14],
      [-14, -6],
      kick,
    );
    const backHand = [neck[0] + 28 + guard * 2, neck[1] - 10 - guard * 10];
    const fist = point(
      [
        neck[0] + 43 - 18 * prep - 23 * guard - 18 * kick,
        neck[1] + 7 - 21 * guard + kick * 12,
      ],
      [neck[0] + 65, neck[1] - 9],
      punch,
    );
    if (spatial) {
      const feet = [lead, rear],
        hands = [fist, backHand];
      return spatial.fighter(f, {
        hip,
        neck,
        head,
        feet,
        hands,
        punch,
        prep,
        knees: feet.map((foot) => joint(hip, foot, 49, -1)),
        elbows: hands.map((hand, i) =>
          joint([neck[0] + (i ? 9 : -8), neck[1] + 9], hand, 34, 1),
        ),
      });
    }
    ctx.save();
    ctx.translate(f.x, 0);
    ctx.scale(f.side, 1);
    ellipse(-5, 0, 78, 7, "#080913b0");
    function leg(foot, shade, front) {
      const knee = joint(hip, foot, 49, -1);
      limb(hip, knee, 15, 11, shade);
      limb(knee, foot, 11, 6, shade);
      line(foot, [foot[0] + 13, foot[1] + (front ? kick * 3 : 0)], 5, shade);
      line(
        point(knee, foot, 0.59),
        point(knee, foot, 0.68),
        13,
        front ? col : "#524959",
      );
      line(point(knee, foot, 0.76), point(knee, foot, 0.8), 12, shade);
    }
    function arm(hand, shade, front) {
      const shoulder = [neck[0] + (front ? -8 : 9), neck[1] + 9];
      const elbow = joint(shoulder, hand, 34, 1);
      limb(shoulder, elbow, 10, 7, shade);
      limb(elbow, hand, 8, 5, shade);
      line(
        point(elbow, hand, 0.58),
        point(elbow, hand, 0.76),
        12,
        front ? col : "#615068",
      );
      ellipse(...hand, 8, 7, shade);
    }
    const wind = Math.sin(elapsed * 8 + f.side) * 6;
    polygon(
      col,
      neck,
      [neck[0] - 33, neck[1] + 7],
      [neck[0] - 64, neck[1] - 3 + wind],
      [neck[0] - 104, neck[1] + 9 + wind],
      [neck[0] - 71, neck[1] + 9 + wind],
      [neck[0] - 43, neck[1] + 18],
      [neck[0] - 17, neck[1] + 15],
    );
    leg(rear, far, false);
    arm(backHand, far, false);
    limb(hip, neck, 14, 17, dark);
    polygon(
      dark,
      [hip[0] - 12, hip[1] - 7],
      [hip[0] - 41, hip[1] + 23],
      [hip[0] - 7, hip[1] + 15],
      [hip[0] + 19, hip[1] + 20],
      [hip[0] + 11, hip[1] - 4],
    );
    leg(lead, dark, true);
    line([hip[0] - 13, hip[1] - 5], [hip[0] + 12, hip[1] - 3], 6, col);
    ellipse(...head, 13, 17, dark);
    if (enemy) {
      polygon(
        dark,
        [head[0] - 29, head[1] - 6],
        [head[0] - 5, head[1] - 28],
        [head[0] + 28, head[1] - 6],
      );
      line([head[0] - 29, head[1] - 6], [head[0] + 28, head[1] - 6], 3, col);
    } else {
      ellipse(head[0] - 10, head[1] - 16, 8, 8, dark);
      line([head[0] - 13, head[1] - 7], [head[0] + 11, head[1] - 6], 4, col);
    }
    line([head[0] + 5, head[1] - 2], [head[0] + 12, head[1] - 3], 2.4, col);
    line([neck[0] - 13, neck[1] - 3], [neck[0] + 12, neck[1] + 1], 7, col);
    arm(fist, dark, true);
    if (l.blade) {
      ctx.save();
      ctx.translate(...fist);
      ctx.rotate(-1.03 - punch * -0.95 + kick * 0.65 - 0.52 * guard);
      line([-14, 0], [8, 0], 5, dark);
      line([6, -8], [6, 8], 4, col);
      polygon("#171321", [7, -4], [68, -4], [80, -10], [70, 1], [7, 4]);
      line([9, 3], [68, 0], 2, "#fff9cf");
      ctx.restore();
    }
    if (thrust > 0.32) {
      ctx.beginPath();
      ctx.arc(0, -90, kick ? 122 : l.blade ? 157 : 100, -0.83, 0.08);
      ctx.strokeStyle = col;
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    if (guard) {
      ctx.beginPath();
      ctx.arc(1, -100, 53, -1.18, 1.02);
      ctx.strokeStyle = col;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    if (enemy && prep > 0.18) {
      ctx.font = "bold 29px system-ui";
      ctx.textAlign = "center";
      ctx.fillStyle = "#b42423";
      ctx.fillText("!", 0, -177);
    }
    ctx.restore();
  }
  function draw() {
    const msg =
      elapsed < 1.25
        ? "FIGHT"
        : messageTime > 0
          ? popup
          : l.seconds
            ? Math.ceil(l.seconds - elapsed) + "s"
            : "";
    if (spatial) {
      spatial.begin(msg);
      drawFighter(rival);
      drawFighter(hero);
      spatial.draw(hero, rival, sparks, shake);
      return;
    }
    ctx.clearRect(0, 0, w, h);
    const mist = ctx.createLinearGradient(0, h * 0.2, 0, ground);
    mist.addColorStop(0, "#ffe8bf00");
    mist.addColorStop(1, c.weather === "night" ? "#bdb6ebbb" : "#ffdda496");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 0, w, ground);
    const floor = ctx.createLinearGradient(0, ground, 0, h);
    floor.addColorStop(0, api.look.rock);
    floor.addColorStop(0.18, api.look.floor);
    floor.addColorStop(1, "#110e20");
    ctx.fillStyle = floor;
    ctx.fillRect(0, ground, w, h - ground);
    for (let i = -12; i <= 12; i++)
      line(
        [w * 0.5 + (i * w) / 14, ground],
        [w * 0.5 + (i * w) / 7, h],
        2,
        "#130e204f",
      );
    for (const t of [0, 0.06, 0.17, 0.33, 0.62, 0.99])
      line(
        [0, ground + t * (h - ground)],
        [w, ground + t * (h - ground)],
        t ? 1 : 3,
        t ? "#0b061a99" : api.look.edge,
      );
    ctx.save();
    ctx.translate(
      w / 2 + Math.sin(elapsed * 96) * shake,
      ground + Math.cos(elapsed * 61) * shake * 0.6,
    );
    ctx.scale(scale, scale);
    drawFighter(rival);
    drawFighter(hero);
    for (const s of sparks)
      line(
        [s.x, s.y],
        [s.x - s.vx * 0.044, s.y - s.vy * 0.044],
        s.life * 6,
        s.color,
      );
    ctx.restore();
    ctx.textAlign = "center";
    ctx.shadowColor = "#241426";
    ctx.shadowBlur = 9;
    ctx.fillStyle = "#fff7de";
    ctx.font = "800 " + clamp(w * 0.032, 14, 27) + "px system-ui";
    if (msg) ctx.fillText(msg, w / 2, Math.max(81, h * 0.23));
    ctx.shadowBlur = 0;
  }
  let last = performance.now();
  function frame(now) {
    api.tick((now - last) / 1000, (dt) => {
      step(dt);
      draw();
    });
    last = now;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
