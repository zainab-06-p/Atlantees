import Phaser from "phaser";
import board from "./board";

// Eight drawn poses form a small atlas. The scarf, gait and silhouette respond to movement.
function actor(scene, api) {
  const texture = scene.textures.createCanvas("traveler", 64 * 8, 64);
  const t = texture.context;
  for (let i = 0; i < 8; i++) {
    const step = Math.sin((i * Math.PI) / 4),
      fox = api.p.avatar === "fox",
      bot = api.p.avatar === "bot";
    t.save();
    t.translate(i * 64 + 32, 33 + Math.abs(step) * 2);
    function circle(x, y, r, color) {
      t.fillStyle = color;
      t.beginPath();
      t.arc(x, y, r, 0, Math.PI * 2);
      t.fill();
    }
    function shape(color, ...xy) {
      t.fillStyle = color;
      t.beginPath();
      for (let j = 0; j < xy.length; j += 2) t.lineTo(xy[j], xy[j + 1]);
      t.closePath();
      t.fill();
    }
    const dark = "#0a1830",
      light = fox
        ? "#ff944f"
        : bot
          ? "#d6ecfa"
          : api.p.avatar === "mage"
            ? "#8c62f2"
            : "#23708e";
    circle(-5 + step * 6, 21, 5, dark);
    circle(5 - step * 6, 21, 5, dark);
    shape(dark, -9, 0, 8, 0, 14, 20, -14, 20);
    shape(light, -8, 2, 7, 1, 9, 16, -12, 17);
    shape(
      "#ff5051",
      -6,
      4,
      -20,
      7,
      -31,
      step * 5,
      -25,
      10,
      -31,
      17 + step * 3,
      -11,
      12,
    );
    circle(0, -7, 18, dark);
    circle(0, -8, 16, light);
    if (fox) {
      shape(light, -15, -12, -14, -30, -3, -20, 7, -19, 16, -28, 15, -8);
      shape("#fff3cd", -15, -6, 0, 0, 15, -7, 8, 7, -6, 7);
    }
    if (bot) {
      t.fillStyle = api.color;
      t.fillRect(-2, -30, 3, 10);
      circle(0, -28, 3, api.color);
    }
    if (api.p.avatar === "mage")
      shape(light, -23, -13, -9, -17, 4, -32, 13, -18, 23, -13);
    circle(5, -5, 12, dark);
    circle(3, -5, 2.6, api.color);
    circle(11, -5, 2.5, api.color);
    shape("#ff5157", -12, 3, 11, 5, 8, 10, -10, 9);
    shape("#ffffff77", -12, -16, -5, -22, 7, -21, -5, -19);
    t.restore();
    texture.add(i, 0, i * 64, 0, 64, 64);
  }
  texture.refresh();
  scene.anims.create({
    key: "run",
    frames: Array.from({ length: 8 }, (_, frame) => ({
      key: "traveler",
      frame,
    })),
    frameRate: 15,
    repeat: -1,
  });
  return scene.add.sprite(0, 0, "traveler", 0).setDepth(5);
}

export default function two(api) {
  const spatial = api.dimension === "3D" ? board(api) : null;
  const stone = parseInt(api.look.rock.slice(1), 16),
    ground = parseInt(api.look.floor.slice(1), 16);
  const { p, c, l, held, pressed, rng } = api,
    mode = p.mode;
  const color = Number("0x" + api.color.slice(1)),
    red = 0xff3f61,
    gold = 0xffce54;
  const pixel = api.style === "Pixel art",
    cartoon = api.style === "Cartoon";
  let scene,
    brush,
    hero,
    labels = [],
    effects = [],
    used = 0,
    W,
    H;
  const dist = Math.hypot,
    clamp = Phaser.Math.Clamp;
  function disc(x, y, r, col, alpha = 1) {
    brush.fillStyle(col, alpha).fillCircle(x, y, r);
  }
  function box(x, y, w, h, col, a = 1, r = 6) {
    brush.fillStyle(col, a).fillRoundedRect(x, y, w, h, pixel ? 0 : r);
  }
  function ring(x, y, r, col, width = 2, a = 1) {
    brush.lineStyle(width, col, a).strokeCircle(x, y, r);
  }
  function label(x, y, str, size = 15, col = "#fff") {
    const text =
      labels[used] ??
      (labels[used] = scene.add
        .text(0, 0, "", { fontFamily: "Arial", fontStyle: "bold" })
        .setOrigin(0.5)
        .setDepth(4));
    used++;
    text
      .setVisible(true)
      .setPosition(x, y)
      .setColor(col)
      .setFontSize(size)
      .setText(str);
  }
  function burst(x, y, col) {
    if (spatial) return;
    for (let i = 0; i < 16; i++) {
      let a = rng() * 6.28,
        v = rng() * 100 + 22;
      effects.push({
        x,
        y,
        col,
        vx: v * Math.cos(a),
        vy: v * Math.sin(a),
        life: rng() * 0.48 + 0.23,
      });
    }
  }
  function gem(x, y, r = 12, on = true) {
    y += Math.sin(api.time * 4 + x) * 2;
    disc(x, y, 2 * r, gold, on ? 0.15 : 0.04);
    disc(x, y, 1.4 * r, gold, on ? 0.3 : 0.1);
    brush
      .fillStyle(on ? gold : 0x978773)
      .fillTriangle(x - r, y, x, y - r * 1.36, x + r, y)
      .fillTriangle(x - r, y, x, y + r * 1.36, x + r, y);
    brush.fillStyle(0xfff7c5).fillTriangle(x - r, y, x, y - r * 1.3, x, y);
  }
  function portal(x, y, on) {
    for (let i = 0; i < 4; i++)
      ring(x, y, 15 + i * 3, on ? color : 0xa7b3cf, 3, 0.95 - i * 0.22);
    disc(x, y, 14, color, 0.23);
    for (let j = 0; j < 4; j++)
      disc(
        x + 21 * Math.cos(api.time * 2 + j * 1.57),
        y + 21 * Math.sin(api.time * 2 + j * 1.57),
        2,
        0xffffff,
      );
  }
  function foe(x, y, r = 15) {
    disc(x, y, r * 1.6, red, 0.2);
    disc(x, y, r, 0x2e142b);
    ring(x, y, r, red, 2);
    for (let j = 0; j < 5; j++) {
      const a = j * 1.257 + api.time * 2;
      disc(x + r * Math.cos(a), y + r * Math.sin(a), 3, red);
    }
    disc(x, y, r * 0.48, red);
    disc(x + 2, y - 1, r * 0.2, 0xffffff);
  }
  function player(x, y, v, size) {
    hero
      .setPosition(x, y)
      .setDisplaySize(size, size)
      .setAlpha(api.immune ? 0.58 + 0.33 * Math.sin(api.time * 32) : 1);
    if (v !== 0) hero.setFlipX(v < 0);
    if (v) hero.play("run", true);
    else hero.stop().setFrame(0);
    if (api.immune) ring(x, y, size * 0.54, color);
  }
  let cell = 0,
    delay = 0,
    dx = 0,
    dy = 0;
  const collected = new Set();
  function vault(dt) {
    const s = Math.min(W * 0.94, H * 0.66) / 9;
    const pos = (a) => [
      W / 2 + ((a % 9) - 4) * s,
      H * 0.472 + (Math.floor(a / 9) - 4) * s,
    ];
    delay -= dt;
    let vx = +!!held.right - !!held.left,
      vy = +!!held.down - !!held.up;
    if (delay <= 0 && (vx || vy)) {
      let next = cell + (vx || vy * 9);
      if (Math.abs((cell % 9) - (next % 9)) <= 1 && l.cells.includes(next)) {
        cell = next;
        delay = 0.145;
      }
    }
    let [x, y] = pos(cell);
    if (!dx) {
      dx = x;
      dy = y;
    }
    dx += (x - dx) * Math.min(1, dt * 22);
    dy += (y - dy) * Math.min(1, dt * 22);
    if (!spatial) {
      box(
        W / 2 - 4.5 * s - 6,
        H * 0.472 - 4.5 * s - 6,
        9 * s + 12,
        9 * s + 12,
        ground,
        0.85,
        14,
      );
      for (let i = 0; i < 81; i++) {
        let [u, v] = pos(i);
        if (l.cells.includes(i)) {
          box(
            u - s * 0.47,
            v - s * 0.47,
            s * 0.94,
            s * 0.94,
            i === cell ? color : stone,
            i === cell ? 0.52 : 0.42,
          );
          box(u - s * 0.41, v - s * 0.44, s * 0.82, 1.5, 0x9ccdcc, 0.36, 0);
        } else {
          box(u - s * 0.45, v - s * 0.51, s * 0.9, s * 0.93, 0x0b1a2a);
          box(u - s * 0.43, v - s * 0.55, s * 0.86, s * 0.76, stone, 0.95);
          box(u - s * 0.36, v - s * 0.48, s * 0.72, 2, 0x688ea8);
        }
      }
    }
    for (const a of l.traps) {
      const [u, v] = pos(a),
        active = Math.sin(api.time * l.speed * 2.2 + a) > 0.2;
      if (active) {
        if (!spatial) foe(u, v, s * 0.23);
        if (a === cell) api.damage();
      } else if (!spatial) ring(u, v, s * 0.25, red, 2, 0.5);
    }
    if (c.secret) {
      const a = l.cells[1];
      if (!spatial) ring(...pos(a), s * 0.36, color);
      if (cell === a && api.count === l.goal) {
        cell = 80;
        burst(x, y, color);
      }
    }
    l.gems.forEach((a, i) => {
      if (collected.has(i)) return;
      const [u, v] = pos(a);
      if (!spatial) gem(u, v, s * 0.34, c.variation || i === api.count);
      if (!spatial && !c.variation)
        label(u, v, String(i + 1), Math.round(s * 0.39), "#20131d");
      if (a === cell && (c.variation || api.count === i)) {
        collected.add(i);
        api.pickup();
        burst(u, v, gold);
      }
    });
    if (cell === 80 && api.count >= l.goal) api.finish(true);
    if (spatial) return spatial.maze(pos, s, dx, dy, vx, cell, collected);
    portal(...pos(80), api.count >= l.goal);
    player(dx, dy, vx, s * 1.1);
  }
  let x = 59,
    y = 350,
    vy = 0,
    jumps = 0,
    floor = 0,
    cam = 0,
    got = new Set(),
    safe = 0;
  function leap(dt) {
    const v = +!!held.right - !!held.left;
    x = clamp(
      x + v * 205 * dt,
      16,
      l.platforms.at(-1)[0] + l.platforms.at(-1)[2],
    );
    if ((pressed.act || pressed.up) && jumps < 2) {
      vy = -455;
      jumps++;
      burst(x - cam, y, color);
    }
    const prev = y;
    vy += 950 * dt;
    y += vy * dt;
    cam = clamp(x - W * 0.32, 0, Math.max(0, l.platforms.at(-1)[0] + 230 - W));
    api.back.style.backgroundPositionX = cam * 0.022 + 20 + "%";
    for (let j = 0; j < l.platforms.length; j++) {
      const [a, b, w, enemy] = l.platforms[j],
        u = a - cam;
      if (x >= a - 6 && x <= a + w + 6 && prev <= b && y >= b && vy >= 0) {
        y = b;
        vy = 0;
        jumps = 0;
        floor = j;
      }
      if (u > W || u + w < 0) continue;
      if (!spatial) {
        brush
          .fillStyle(0x081928, 0.95)
          .fillTriangle(u, b + 9, u + w, b + 9, u + w * 0.4, b + 76);
        for (let k = 0; k < 6; k++)
          box(
            u + (w * k) / 6,
            b,
            w / 6 + 1,
            20 + 17 * (1 + Math.sin(j * 3 + k)),
            ground,
          );
        box(u, b, w, 15, stone);
        box(u, b, w, cartoon ? 8 : 4, color);
        for (let k = 0; k < 11; k++)
          box(
            u + (k * w) / 11,
            b + 7,
            3,
            6 + 5 * Math.sin(k * 3 + j),
            color,
            0.56,
            1,
          );
      }
      if (j > 0 && j < l.platforms.length - 1 && !got.has(j)) {
        if (!spatial) gem(u + w * 0.5, b - 54);
        if (dist(x - a - w * 0.5, y - 21 - (b - 54)) < 38) {
          got.add(j);
          api.pickup();
          burst(u + w * 0.5, b - 54, gold);
        }
      }
      if (enemy) {
        const ex =
          u + w * 0.5 + Math.sin(api.time * 2 * l.speed + j) * w * 0.35;
        if (!spatial) foe(ex, b - 14, 13);
        if (dist(ex - (x - cam), y - b - 6) < 27 && !api.immune) {
          api.damage();
          vy = -340;
          scene?.cameras.main.shake(100, 0.006);
        }
      }
      if (j === l.platforms.length - 1) {
        if (!spatial) portal(u + w * 0.55, b - 25, api.count >= l.goal);
        if (
          Math.abs(x - a - w * 0.55) < 32 &&
          Math.abs(y - b) < 43 &&
          api.count >= l.goal
        )
          api.finish(true);
      }
    }
    if (y > H + 40) {
      api.damage();
      let [a, b] = l.platforms[floor];
      x = a + 22;
      y = b - 12;
      vy = 0;
    }
    if (spatial) return spatial.jump(x - cam, y, v, cam, got);
    player(x - cam, y - 21, v, 54);
  }
  let mobs = [],
    shots = [],
    spawn = 0,
    cool = 0,
    next = 0;
  function pulse(dt) {
    if (!spawn) {
      x = W / 2;
      y = H * 0.47;
    }
    const vx = +!!held.right - !!held.left,
      vy = +!!held.down - !!held.up;
    x = clamp(x + vx * 192 * dt, 20, W - 20);
    y = clamp(y + vy * 192 * dt, 65, H - 96);
    const radius = Math.min(W, H) * 0.44;
    if (!spatial)
      for (let i = 1; i < 5; i++)
        ring(W / 2, H * 0.47, radius * i * 0.25, color, 1, 0.18);
    next -= dt;
    cool -= dt;
    if (spawn < l.waves.length && next <= 0) {
      const [deg, hp] = l.waves[spawn++],
        a = deg * 0.01745;
      mobs.push({
        x: W / 2 + Math.cos(a) * W * 0.56,
        y: H * 0.47 + Math.sin(a) * H * 0.56,
        hp,
      });
      next = (c.variation ? 0.74 : 1.05) / l.speed;
    }
    let target = null,
      best = Infinity;
    for (let e of mobs) {
      const r = dist(e.x - x, e.y - y) || 0.1;
      if (r < best) {
        best = r;
        target = e;
      }
      e.x += ((x - e.x) / r) * dt * 78 * l.speed;
      e.y += ((y - e.y) / r) * dt * 78 * l.speed;
      if (r < 30) {
        api.damage();
        e.x += ((e.x - x) / r) * 45;
        e.y += ((e.y - y) / r) * 45;
      }
      if (!spatial) foe(e.x, e.y, e.hp === 2 ? 21 : 15);
    }
    if ((held.act || pressed.act) && target && cool <= 0) {
      const aim = Math.atan2(target.y - y, target.x - x);
      for (const offset of c.variation ? [-0.32, -0.16, 0, 0.16, 0.32] : [0]) {
        shots.push({
          x,
          y,
          vx: 620 * Math.cos(aim + offset),
          vy: 620 * Math.sin(aim + offset),
        });
      }
      cool = c.variation ? 0.55 : 0.28;
      hero?.setFlipX(target.x < x);
    }
    shots = shots.filter((b) => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (!spatial) {
        disc(b.x, b.y, 10, color, 0.28);
        disc(b.x, b.y, 5, color);
      }
      const e = mobs.find((m) => dist(b.x - m.x, b.y - m.y) < 25);
      if (e) {
        if (--e.hp <= 0) {
          burst(e.x, e.y, red);
          mobs.splice(mobs.indexOf(e), 1);
          api.pickup();
        }
        return false;
      }
      return b.x > -60 && b.y > -60 && b.x < W + 60 && b.y < H + 60;
    });
    if (api.count === l.goal) api.finish(true);
    if (spatial) return spatial.waves(x, y, vx, mobs, shots);
    player(x, y, vx, 53);
  }
  function init() {
    scene = this;
    brush = this.add.graphics();
    hero = actor(this, api);
  }
  function frame(_, ms) {
    api.tick(ms * 0.001, (dt) => {
      brush?.clear();
      used = 0;
      if (c.secret && mode !== "vault" && !safe && api.time > 3) {
        safe = 1;
        api.bonus();
        burst(x - cam, y, color);
      }
      ({ vault, leap, pulse })[mode](dt);
      for (let j = used; j < labels.length; j++) labels[j].setVisible(false);
      effects = effects.filter((e) => {
        e.x += dt * e.vx;
        e.y += dt * e.vy;
        e.vy += dt * 235;
        e.life -= dt;
        if (e.life > 0) disc(e.x, e.y, e.life * 6, e.col);
        return e.life > 0;
      });
    });
  }
  function measure() {
    const aspect = innerWidth / innerHeight;
    H =
      mode === "leap"
        ? Math.max(540, Math.min(800, 380 / aspect))
        : Math.max(580, 396 / aspect);
    W = H * aspect;
  }
  measure();
  if (spatial) {
    spatial.resize(W, H);
    window.addEventListener("resize", () => {
      measure();
      spatial.resize(W, H);
      dx = 0;
    });
    let last = performance.now();
    function step(now) {
      frame(now, now - last);
      last = now;
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    return;
  }
  const game = new Phaser.Game({
    type: Phaser.CANVAS,
    parent: "stage",
    width: W,
    height: H,
    transparent: true,
    banner: false,
    pixelArt: pixel,
    audio: { noAudio: true },
    scene: { create: init, update: frame },
  });
  window.addEventListener("resize", () => {
    measure();
    game.scale.resize(W, H);
    dx = 0;
  });
}
