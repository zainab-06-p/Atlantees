import {
  Vector3 as V,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  StandardMaterial,
} from "@babylonjs/core";
import { stage } from "./stage";

// World coordinates are shared with the 2D simulation. An orthographic camera
// keeps grid cells square in projection and controls aligned with the board.
export default function board(api) {
  const s = stage(api),
    {
      cam,
      scene,
      mat,
      box,
      ball,
      shape,
      trim,
      base,
      stone,
      shadow,
      node,
      red,
      gold,
    } = s;
  const { l, c, p } = api;
  const leap = p.mode === "leap",
    vault = p.mode === "vault";
  const accent = mat(api.color, 0.55),
    ink = mat("#122038"),
    cloth = mat(
      { fox: "#e9843b", bot: "#c1edff", mage: "#8b69dd", scout: "#226ea2" }[
        p.avatar
      ],
    );
  const player = node("traveler");
  const feet = [-1, 1].map((side) => {
    const foot = ball(player, ink, side * 0.13, 0.095, 0, 0.2, 0.2, 0.24);
    if (p.avatar === "fox")
      shape("cone", player, cloth, side * 0.23, 0.94, 0, 0.21, 0.33, 0.21);
    ball(player, accent, side * 0.094, 0.76, -0.305, 0.071, 0.115, 0.065);
    return foot;
  });
  shape("pole", player, cloth, 0, 0.32, 0, 0.46, 0.37, 0.4);
  ball(player, cloth, 0, 0.73, 0, 0.7, 0.71, 0.64);
  ball(player, ink, 0, 0.73, -0.13, 0.55, 0.51, 0.42);
  if (p.avatar === "mage")
    shape("cone", player, cloth, 0, 1.17, 0, 0.86, 0.76, 0.86);
  box(player, red, 0, 0.48, 0, 0.57, 0.08, 0.57);
  shadow(player, 0.77, 0.46);
  let W, H;
  const scale = 100,
    tilt = leap ? 0.19 : 0.91;
  function resize(w, h) {
    W = w;
    H = h;
    cam.mode = 1;
    cam.orthoLeft = -W / 200;
    cam.orthoRight = W / 200;
    cam.orthoTop = H / 200;
    cam.orthoBottom = -H / 200;
    cam.position.set(0, Math.sin(tilt) * 18, -Math.cos(tilt) * 18);
    cam.setTarget(V.Zero());
  }
  function position(obj, x, y, elev = 0) {
    const a = (x - W / 2) / scale,
      b = (H / 2 - y) / scale;
    obj.position.set(a, leap ? b + elev : elev, leap ? 0 : b / Math.sin(tilt));
  }
  const tiles = [],
    hazards = [],
    jewels = [],
    bolts = [],
    markers = [];
  const portal = shape("ring", null, accent, 0, 0, 0, 0.54, 1, 0.54);
  if (leap) portal.rotation.x = Math.PI / 2;
  portal.setEnabled(false);
  function newOrb() {
    const o = node("hazard");
    ball(o, ink, 0, 0.15, 0, 0.33, 0.33, 0.33);
    shape("ring", o, red, 0, 0.15, 0, 0.42, 2.5, 0.42);
    ball(o, red, 0, 0.17, -0.134, 0.14, 0.14, 0.12);
    return o;
  }
  function hazard(i, x, y, active = true) {
    const a = hazards[i] ?? (hazards[i] = newOrb());
    a.setEnabled(true);
    position(a, x, y, 0.015);
    a.scaling.setAll(active ? 1 : 0.49);
    a.rotation.y = api.time * 2;
  }
  function jewel(i, x, y, bright = true, number = false) {
    const m =
      jewels[i] ??
      (jewels[i] = shape("gem", null, gold, 0, 0, 0, 0.31, 0.42, 0.31));
    m.material = bright ? gold : stone;
    m.setEnabled(true);
    position(m, x, y, 0.105);
    m.rotation.y = api.time * 2;
    if (!number) return;
    let label = markers[i];
    if (!label) {
      const texture = new DynamicTexture("number", 128, scene, false);
      texture.hasAlpha = true;
      const ctx = texture.getContext();
      ctx.font = "bold 94px Arial";
      ctx.textAlign = "center";
      ctx.lineWidth = 14;
      ctx.strokeStyle = "#20152f";
      ctx.strokeText(String(i + 1), 64, 99);
      ctx.fillStyle = "#ffffff";
      ctx.fillText(String(i + 1), 64, 99);
      texture.update();
      const material = new StandardMaterial("number", scene);
      material.diffuseTexture = texture;
      material.useAlphaFromDiffuseTexture = true;
      material.disableLighting = true;
      material.emissiveColor = mat("#ffffff", 1).emissiveColor;
      label = markers[i] = MeshBuilder.CreatePlane(
        "number",
        { size: 0.32 },
        scene,
      );
      label.material = material;
      label.billboardMode = Mesh.BILLBOARDMODE_ALL;
      label.renderingGroupId = 1;
    }
    label.setEnabled(true);
    position(label, x, y, 0.11);
  }
  function move(x, y, dir, size) {
    position(player, x, y);
    player.scaling.setAll(size);
    player.rotation.y = dir ? -0.54 * Math.sign(dir) : 0;
    player.rotation.x = leap ? 0 : 0.36;
    feet[0].position.z = dir ? Math.sin(api.time * 15) * 0.13 : 0;
    feet[1].position.z = -feet[0].position.z;
    player.position.y += Math.sin(api.time * 7) * 0.013;
  }
  function gate(x, y) {
    portal.setEnabled(true);
    position(portal, x, y, 0.03);
    portal.material = api.count >= l.goal ? accent : ink;
  }
  function clear() {
    for (const a of [jewels, markers, hazards, bolts])
      for (const b of a) if (b) b.setEnabled(false);
  }
  function maze(pos, size, x, y, dir, cell, collected) {
    clear();
    for (let i = 0; i < 81; i++) {
      const open = l.cells.includes(i),
        a = tiles[i] ?? (tiles[i] = box(null, base, 0, 0, 0, 1, 1, 1));
      const height = open ? 0.16 : 0.38;
      a.scaling.set(
        (size * 0.95) / scale,
        height,
        (size * 0.95) / scale / Math.sin(tilt),
      );
      a.material = i === cell ? accent : !open ? stone : base;
      position(a, ...pos(i), height / 2 - 0.18);
    }
    l.traps.forEach((a, i) =>
      hazard(i, ...pos(a), Math.sin(api.time * l.speed * 2.2 + a) > 0.2),
    );
    l.gems.forEach((a, i) => {
      if (!collected.has(i))
        jewel(i, ...pos(a), c.variation || i === api.count, !c.variation);
    });
    if (c.secret) {
      const a = tiles[l.cells[1]];
      a.material = trim;
    }
    gate(...pos(80));
    move(x, y, dir, (size / 100) * 0.73);
    scene.render();
  }
  function jump(x, y, dir, scroll, got) {
    clear();
    l.platforms.forEach(([a, b, width, enemy], i) => {
      let t = tiles[i];
      if (!t) {
        t = tiles[i] = node("island");
        box(t, base, 0, -0.12, 0, width / 100, 0.23, 0.63);
        box(t, trim, 0, 0, 0, width / 100, 0.045, 0.66);
        const baseRock = shape(
          "cone",
          t,
          stone,
          0,
          -0.34,
          0,
          width / 100,
          0.61,
          0.72,
        );
        baseRock.rotation.z = Math.PI;
        if (i % 3 === 0) s.decorate(-0.33, 0, 0.48, 0.26).parent = t;
      }
      const u = a - scroll;
      position(t, u + width * 0.5, b);
      if (i > 0 && i < l.platforms.length - 1 && !got.has(i))
        jewel(i, u + width * 0.5, b - 54);
      if (enemy)
        hazard(
          i,
          u + width * 0.5 + Math.sin(api.time * 2 * l.speed + i) * width * 0.35,
          b - 2,
        );
      if (i === l.platforms.length - 1) gate(u + width * 0.55, b - 26);
    });
    move(x, y, dir, 0.46);
    scene.render();
  }
  const deck =
    !vault && !leap ? shape("pole", null, base, 0, -0.11, 0, 1, 0.2, 1) : null;
  if (deck) {
    deck.material = mat(api.look.floor, 0.025);
    deck.material.alpha = 0.48;
  }
  function waves(x, y, dir, mobs, shots) {
    clear();
    deck.scaling.set(W * 0.01, 0.2, H * 0.011);
    mobs.forEach((e, i) => hazard(i, e.x, e.y));
    shots.forEach((b, i) => {
      const bolt =
        bolts[i] ?? (bolts[i] = ball(null, accent, 0, 0, 0, 0.14, 0.14, 0.14));
      bolt.setEnabled(true);
      position(bolt, b.x, b.y, 0.14);
    });
    move(x, y, dir, 0.5);
    scene.render();
  }
  return { resize, maze, jump, waves };
}
