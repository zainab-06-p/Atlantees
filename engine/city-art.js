import {
  Mesh,
  VertexData,
  StandardMaterial,
  Vector3,
  Color3,
} from "@babylonjs/core";
import { stage } from "./stage";

// A plot has unit width. Project the same miniature architecture into painted
// polygons or a depth-tested mesh so hit testing and street layouts agree.
const root2 = Math.sqrt(2),
  shades = new Map();
function tone(hex, k) {
  const key = hex + k;
  if (!shades.has(key))
    shades.set(
      key,
      "#" +
        hex
          .slice(1)
          .match(/../g)
          .map((v) =>
            Math.min(255, Math.round(parseInt(v, 16) * k))
              .toString(16)
              .padStart(2, "0"),
          )
          .join(""),
    );
  return shades.get(key);
}
function model(kind, look, seed, face) {
  const { pixel, night, facet, real, fantasy, toon } = look;
  const ice = look.floor === "#25456b",
    sand = look.floor === "#884334";
  const ground = ice
    ? "#c3e6eb"
    : sand
      ? "#e5b879"
      : fantasy
        ? "#89d6b6"
        : real
          ? "#94b765"
          : toon
            ? "#8cd75d"
            : "#8bcd78";
  const glass = night ? "#ffdb72" : real ? "#4c677d" : "#2f6883";
  const tile = seed % 3,
    cream = "#fff0cb",
    stone = "#a5bfc3",
    ink = "#365163",
    sun = "#ffc757",
    coral = "#ee6450",
    mint = "#3eb5a5";
  const roof = fantasy ? "#a376e4" : [coral, "#277ea0", "#ec9853"][tile];
  function box(x, y, z, w, d, h, col, top = col, taper = 1) {
    const square = (level, r) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => [x + (a * r * w) / 2, y + (b * r * d) / 2, level]);
    const b = square(z, 1),
      t = square(z + h, taper);
    if (h > 0) {
      for (const i of [0, 3, 1, 2]) {
        const j = (i + 1) % 4;
        face(
          [b[i], b[j], t[j], t[i]],
          tone(col, [0.65, 0.7, 0.89, 0.8][i]),
          i === 0 || i === 3,
        );
      }
    }
    if (taper) face(t, top);
  }
  function tree(x, y, r, autumn = false) {
    box(x, y, 0, 0.05, 0.05, r * 0.86, "#855439");
    for (let i = 0; i < 2; i++) {
      const size = r * (1 - i * 0.33);
      box(
        x,
        y,
        r * (0.48 + i * 0.57),
        size,
        size,
        r * 0.85,
        autumn ? ["#ef803a", "#ffb846"][i] : ["#248b60", "#57ba60"][i],
        ice ? "#f4faf5" : autumn ? sun : "#7dd059",
        pixel ? 1 : facet || fantasy ? 0.09 : 0.53,
      );
    }
  }
  function road() {
    box(0, 0, 0, 0.98, 0.98, 0.01, "#5a7280");
    for (const i of [-1, 1]) {
      box(0.43 * i, 0, 0.01, 0.09, 0.98, 0.012, stone);
      box(0, 0.32 * i, 0.011, 0.033, 0.21, 0.005, sun);
    }
    box(0.18, -0.05, 0.012, 0.23, 0.42, 0.095, roof);
    box(0.18, -0.08, 0.11, 0.2, 0.24, 0.073, glass, cream, 0.8);
  }
  function tower(x, y, w, d, h, col, floors) {
    box(x, y, 0, w, d, h, col);
    for (let i = 0; i < floors; i++) {
      const z = (h * (i + 0.38)) / floors;
      for (const j of [-1, 1]) {
        box(x + j * w * 0.25, y + d / 2, z, w * 0.25, 0.019, 0.087, glass);
        box(x + w / 2, y + j * d * 0.24, z, 0.019, d * 0.26, 0.087, glass);
      }
    }
    box(x, y, h, w + 0.045, d + 0.045, 0.046, cream);
    box(x, y + d * 0.505, 0, 0.118, 0.02, 0.195, ink);
  }
  function flag(z) {
    box(0, 0, z, 0.022, 0.022, 0.276, cream);
    box(0.091, 0, z + 0.173, 0.182, 0.025, 0.102, coral);
  }
  box(0, 0, -0.195, 0.999, 0.999, 0.134, "#476372");
  box(
    0,
    0,
    -0.064,
    0.987,
    0.987,
    0.064,
    "#5e9358",
    tone(ground, [1, 1.034, 0.97][tile]),
  );
  if (!kind) {
    for (const [x, y] of [
      [-0.33, -0.31],
      [0.29, 0.33],
      [0.37, -0.22],
      [-0.34, 0.22],
    ])
      box(x, y, 0, 0.045, 0.018, 0.01, tone(ground, 0.82));
    if (seed % 4 === 0) tree(-0.35, -0.34, 0.144);
    return;
  }
  if (kind === "road") return road();
  if (kind !== "park") box(0, 0, 0, 0.92, 0.92, 0.025, stone, "#cbd3bd");
  if (kind === "park") {
    box(0, 0, 0, 0.18, 0.98, 0.013, "#f5d799");
    box(0, 0, 0, 0.98, 0.18, 0.014, "#f5d799");
    tree(-0.255, -0.25, 0.43);
    tree(0.245, -0.25, 0.29, true);
    tree(-0.25, 0.25, 0.28);
    box(0.18, 0.18, 0.02, 0.49, 0.48, 0.04, cream);
    box(0.18, 0.18, 0.06, 0.415, 0.41, 0.009, "#38c7eb");
    box(0.18, 0.18, 0.07, 0.06, 0.06, 0.146, "#c5f5fb");
    return;
  }
  if (kind === "house") {
    tree(-0.28, -0.28, 0.31);
    tower(0, 0, 0.6, 0.55, 0.357, cream, 1);
    box(
      0,
      0,
      0.39,
      0.75,
      0.69,
      0.254,
      roof,
      tone(roof, 1.15),
      pixel ? 0.75 : 0.18,
    );
    box(0.186, -0.12, 0.5, 0.1, 0.1, 0.214, "#b9634e");
    box(0.02, 0.36, 0.036, 0.2, 0.16, 0.01, "#fff2d7");
    tree(0.33, 0.307, 0.14);
  } else if (kind === "shop") {
    tower(-0.04, -0.04, 0.7, 0.62, 0.418, "#f49b47", 1);
    box(-0.04, -0.04, 0.46, 0.67, 0.61, 0.036, ink);
    for (let j = -3; j <= 3; j++) {
      const col = j % 2 ? coral : cream;
      box(-0.04 + j * 0.102, 0.316, 0.323, 0.101, 0.217, 0.082, col);
    }
    box(-0.04, 0.08, 0.484, 0.45, 0.078, 0.18, coral);
    box(-0.04, 0.128, 0.543, 0.32, 0.025, 0.059, sun);
    box(0.35, 0.3, 0.03, 0.109, 0.12, 0.14, mint);
  } else if (kind === "hall") {
    tower(0, 0, 0.773, 0.6, 0.44, cream, 1);
    box(0, 0, 0.49, 0.822, 0.7, 0.19, "#248e99", mint, 0.55);
    box(0, 0, 0.68, 0.288, 0.29, 0.26, cream);
    box(0, 0.15, 0.75, 0.124, 0.018, 0.12, ink);
    box(0, 0, 0.934, 0.399, 0.395, 0.161, "#2998a3", sun, 0.18);
    flag(1.09);
    for (const x of [-0.275, -0.111, 0.111, 0.275])
      box(x, 0.349, 0.033, 0.044, 0.044, 0.308, "#fffef3");
    box(0, 0.349, 0.342, 0.655, 0.128, 0.06, cream);
    box(0, 0.38, 0.026, 0.48, 0.184, 0.05, stone);
  } else if (kind === "works") {
    for (const x of [-0.25, 0.08]) {
      box(x, -0.24, 0, 0.161, 0.16, 0.828, "#bd5842", ink, 0.72);
      box(x, -0.24, 0.675, 0.145, 0.145, 0.08, cream);
    }
    tower(0.03, 0.084, 0.68, 0.51, 0.43, "#d97850", 1);
    for (let i = -1; i <= 1; i++)
      box(
        0.03 + i * 0.23,
        0.084,
        0.48,
        0.22,
        0.52,
        0.137,
        "#598394",
        stone,
        0.47,
      );
  } else {
    const flat = kind === "flat",
      hotel = kind === "hotel",
      h = flat ? 0.886 : hotel ? 1.09 : 1.38;
    tower(
      -0.063,
      -0.037,
      0.59,
      0.58,
      h,
      flat ? "#edb470" : hotel ? "#f1837d" : "#58acc4",
      flat ? 3 : hotel ? 4 : 5,
    );
    box(-0.063, -0.037, h + 0.05, 0.36, 0.35, 0.094, stone);
    if (!flat) flag(h + 0.13);
    tower(0.225, 0.19, 0.326, 0.36, 0.476, flat ? cream : "#86d4da", 2);
    tree(-0.294, 0.32, 0.19);
  }
}

function paint(ctx, faces, x, y, unit, sin, cos, outline) {
  ctx.lineJoin = "round";
  for (const [points, color, hidden] of faces) {
    if (hidden) continue;
    ctx.beginPath();
    for (const [a, b, h] of points)
      ctx.lineTo(
        x + (unit * (a - b)) / root2,
        y + unit * (((a + b) * sin) / root2 - h * cos),
      );
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = outline ? "#13282e55" : color;
    ctx.lineWidth = outline ? 1 : 0.45;
    ctx.stroke();
  }
}
function faces(kind, look, seed) {
  const f = [];
  model(kind, look, seed, (...args) => f.push(args));
  return f;
}
export function icon(canvas, kind, look) {
  canvas.width = 104;
  canvas.height = 86;
  paint(
    canvas.getContext("2d"),
    faces(kind, look, 1),
    52,
    53,
    kind === "office" ? 38 : 48,
    0.57,
    0.822,
    false,
  );
}

export function cityMap({ look, c, dimension }, container, choose) {
  const three = dimension === "3D" ? stage({ look, c }) : null;
  const canvas = three?.canvas || document.createElement("canvas");
  if (!three) container.appendChild(canvas);
  const sin = three ? 0.725 : 0.565,
    cos = Math.sqrt(1 - sin * sin);
  let W,
    H,
    scale,
    n,
    plots,
    ox,
    oy,
    zoom = 1,
    panX = 0,
    panY = 0,
    drag,
    rotation = 0;
  const cache = new Map();
  function coord(x, y, inverse = false) {
    for (let i = 0; i < (inverse ? (4 - rotation) % 4 : rotation); i++)
      [x, y] = [n - 1 - y, x];
    return [x, y];
  }
  function geo(kind, seed) {
    const key = kind + "-" + (seed % 12);
    if (!cache.has(key)) cache.set(key, faces(kind, look, seed));
    return cache.get(key);
  }
  let mesh;
  if (three) {
    mesh = new Mesh("city", three.scene);
    const m = new StandardMaterial("architectural colors", three.scene);
    m.backFaceCulling = false;
    m.disableLighting = true;
    m.emissiveColor = Color3.White();
    mesh.material = m;
    three.cam.mode = 1;
    three.cam.position.set((cos * 20) / root2, sin * 20, (-cos * 20) / root2);
    three.cam.setTarget(Vector3.Zero());
  }
  function draw(rebuild = false) {
    if (!plots) return;
    W = container.clientWidth;
    H = container.clientHeight;
    if (!W || !H) return;
    scale =
      zoom * Math.min(W / (n * root2 + 0.25), H / (n * root2 * sin + 1.15));
    panX = Math.min(W * 0.44 * zoom, Math.max(-W * 0.44 * zoom, panX));
    panY = Math.min(H * 0.44 * zoom, Math.max(-H * 0.44 * zoom, panY));
    ox = W / 2 + panX;
    oy = H / 2 + scale * 0.354 + panY;
    let ctx,
      positions = [],
      colors = [],
      indices = [];
    if (three) {
      const { cam, engine } = three;
      engine.resize();
      cam.orthoLeft = -ox / scale;
      cam.orthoRight = (W - ox) / scale;
      cam.orthoTop = oy / scale;
      cam.orthoBottom = (oy - H) / scale;
      if (!rebuild) {
        three.scene.render();
        return;
      }
    } else {
      const dpr = look.pixel
        ? Math.min(1, 520 / W)
        : Math.min(2, devicePixelRatio || 1);
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx = canvas.getContext("2d");
      ctx.scale(dpr, dpr);
    }
    const mid = (n - 1) / 2;
    for (let diag = 0; diag < n * 2 - 1; diag++)
      for (let i = Math.max(0, diag - n + 1); i <= Math.min(n - 1, diag); i++) {
        const j = diag - i,
          [a, b] = coord(i, j, true),
          key = a + "," + b;
        const f = geo(
          plots[key] || "",
          ((c.seed || 0) % 120) + a * 31 + b * 13,
        );
        if (three) {
          for (const [points, color] of f) {
            const k = positions.length / 3,
              rgb = Color3.FromHexString(color);
            for (const [x, y, z] of points) {
              positions.push(i - mid + x, z, mid - j - y);
              colors.push(rgb.r, rgb.g, rgb.b, 1);
            }
            indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
          }
        } else
          paint(
            ctx,
            f,
            ox + (scale * (i - j)) / root2,
            oy + (scale * (diag - 2 * mid) * sin) / root2,
            scale,
            sin,
            cos,
            look.toon || look.poster,
          );
      }
    if (three) {
      const data = new VertexData();
      data.indices = indices;
      data.positions = positions;
      data.colors = colors;
      data.applyToMesh(mesh);
      three.scene.render();
    }
  }
  function point(e) {
    const rect = canvas.getBoundingClientRect();
    const a = (e.clientX - rect.left - ox) / scale / root2,
      b = (e.clientY - rect.top - oy) / scale / root2 / sin;
    const x = Math.floor(n / 2 + a + b),
      y = Math.floor(n / 2 - a + b);
    if (x >= 0 && x < n && y >= 0 && y < n) return coord(x, y, true).join(",");
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, a: panX, b: panY };
  };
  canvas.onpointermove = (e) => {
    if (drag && e.pointerId === drag.id) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 7)
        drag.moved = true;
      if (drag.moved) {
        panX = drag.a + e.clientX - drag.x;
        panY = drag.b + e.clientY - drag.y;
        draw();
      }
    }
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onpointerup = (e) => {
    if (drag && drag.id === e.pointerId && !drag.moved) {
      const key = point(e);
      if (key) choose(key);
    }
    drag = null;
  };
  function view(op) {
    if (op === "rotate") rotation = (rotation + 1) % 4;
    if (op === "fit") {
      panX = panY = 0;
      zoom = 1;
    }
    if (op === "in" || op === "out")
      zoom = Math.max(0.75, Math.min(4, zoom * (op === "in" ? 1.25 : 0.8)));
    draw(op === "rotate");
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    view(e.deltaY < 0 ? "in" : "out");
  };
  new ResizeObserver(() => draw()).observe(container);
  return {
    view,
    refresh(size, board) {
      n = size;
      plots = board;
      draw(true);
    },
  };
}
